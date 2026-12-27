import { useState, useEffect, useRef, useCallback } from 'react';
import type { LocalChatMessage } from './useLiveRoom';

// Anonymous non-PII presence ID generator
function getOrCreatePresenceId(): string {
  try {
    const existing = localStorage.getItem('bb_presence_id');
    if (existing && existing.startsWith('bb-vis-')) {
      return existing;
    }
    const newId = `bb-vis-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
    localStorage.setItem('bb_presence_id', newId);
    return newId;
  } catch {
    // Fallback if storage access is restricted
    return `bb-vis-${Math.random().toString(36).slice(2, 10)}`;
  }
}

// Generate unique ID per browser tab
function getTabId(): string {
  try {
    let tabId = sessionStorage.getItem('bb_tab_id');
    if (!tabId) {
      tabId = `tab-${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem('bb_tab_id', tabId);
    }
    return tabId;
  } catch {
    return `tab-${Math.random().toString(36).slice(2, 8)}`;
  }
}

// Resolve WebSocket URL
function getPresenceUrl(presenceId: string, tabId: string): string {
  const customUrl = import.meta.env.VITE_PRESENCE_WS_URL;
  if (customUrl) {
    const url = new URL(customUrl);
    url.searchParams.set('presenceId', presenceId);
    url.searchParams.set('tabId', tabId);
    return url.toString();
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.host;
  return `${protocol}//${host}/presence?presenceId=${encodeURIComponent(presenceId)}&tabId=${encodeURIComponent(tabId)}`;
}

export function useRealtimePresence() {
  const [onlineCount, setOnlineCount] = useState<number>(0);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  const [messages,setMessages] = useState<LocalChatMessage[]>([]);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const heartbeatIntervalRef = useRef<number | null>(null);
  const retryAttemptsRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);

  // Cross-tab broadcast channel for immediate client-side count synchronization
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  const clearTimers = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
  };

  const connect = useCallback(() => {
    if (!isMountedRef.current) return;

    // Clean up existing socket if any
    if (socketRef.current) {
      try {
        socketRef.current.onopen = null;
        socketRef.current.onmessage = null;
        socketRef.current.onerror = null;
        socketRef.current.onclose = null;
        socketRef.current.close();
      } catch {
        // ignore
      }
      socketRef.current = null;
    }

    clearTimers();

    const presenceId = getOrCreatePresenceId();
    const tabId = getTabId();
    const wsUrl = getPresenceUrl(presenceId, tabId);

    try {
      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        if (!isMountedRef.current) return;

        retryAttemptsRef.current = 0;

        // Send registration frame
        try {
          ws.send(JSON.stringify({ type: 'register', presenceId, tabId }));
        } catch {
          // ignore
        }

        // Lightweight 30-second heartbeat ping
        heartbeatIntervalRef.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            try {
              ws.send(JSON.stringify({ type: 'ping' }));
            } catch {
              // ignore
            }
          }
        }, 30000);
      };

      ws.onmessage = (event) => {
        if (!isMountedRef.current) return;
        try {
          const data = JSON.parse(event.data);
          if(data?.type==='chat' && typeof data.content==='string' && typeof data.author==='string'){
            setMessages(prev=>[...prev.slice(-99),data]);
          }
          if (data && data.type === 'presence' && typeof data.count === 'number') {
            setOnlineCount(data.count);
            setIsConnected(true);

            // Sync to other open tabs
            if (broadcastChannelRef.current) {
              try {
                broadcastChannelRef.current.postMessage({ type: 'presence', count: data.count });
              } catch {
                // ignore
              }
            }
          }
        } catch {
          // Ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (!isMountedRef.current) return;
        setIsConnected(false);
        clearTimers();

        // Exponential backoff with jitter: 1s, 2s, 4s, 8s, max 15s
        const attempt = retryAttemptsRef.current;
        const delay = Math.min(15000, 1000 * Math.pow(1.8, attempt)) + Math.random() * 500;
        retryAttemptsRef.current += 1;

        reconnectTimeoutRef.current = window.setTimeout(() => {
          if (isMountedRef.current) {
            connect();
          }
        }, delay);
      };

      ws.onerror = () => {
        // Error will trigger onclose which handles reconnection
      };
    } catch (err) {
      console.warn('Realtime presence connection error, will retry:', err);
      // Schedule reconnect
      const delay = Math.min(10000, 1500 * Math.pow(1.5, retryAttemptsRef.current));
      retryAttemptsRef.current += 1;
      reconnectTimeoutRef.current = window.setTimeout(() => {
        if (isMountedRef.current) connect();
      }, delay);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    // Initialize cross-tab synchronization channel
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const bc = new BroadcastChannel('bb_presence_sync');
        bc.onmessage = (event) => {
          if (event.data?.type === 'presence' && typeof event.data.count === 'number') {
            setOnlineCount(event.data.count);
          }
        };
        broadcastChannelRef.current = bc;
      } catch {
        // Safe fallback
      }
    }

    connect();

    // Re-verify connection when tab becomes visible (wake from sleep/background)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const ws = socketRef.current;
        if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
          connect();
        } else if (ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(JSON.stringify({ type: 'ping' }));
          } catch {
            connect();
          }
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMountedRef.current = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearTimers();
      if (broadcastChannelRef.current) {
        broadcastChannelRef.current.close();
        broadcastChannelRef.current = null;
      }
      if (socketRef.current) {
        try {
          socketRef.current.onopen = null;
          socketRef.current.onmessage = null;
          socketRef.current.onerror = null;
          socketRef.current.onclose = null;
          socketRef.current.close();
        } catch {
          // ignore
        }
        socketRef.current = null;
      }
    };
  }, [connect]);

  const sendChat=useCallback((author:string,content:string)=>{
    const ws=socketRef.current;
    if(ws?.readyState!==WebSocket.OPEN)return false;
    ws.send(JSON.stringify({type:'chat',author,content}));
    return true;
  },[]);
  return {
    messages,sendChat,
    onlineCount,
    isConnected,
  };
}
