import type { Plugin, ViteDevServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';

interface DevConnectionMeta {
  presenceId: string;
  tabId: string;
  lastSeen: number;
  lastChat?: number;
}

export function devPresencePlugin(): Plugin {
  return {
    name: 'dev-presence-plugin',
    configureServer(server: ViteDevServer) {
      if (!server.httpServer) return;

      const connections = new Map<WebSocket, DevConnectionMeta>();

      const getUniqueVisitorCount = (): number => {
        const uniquePresenceIds = new Set<string>();
        for (const meta of connections.values()) {
          if (meta.presenceId) {
            uniquePresenceIds.add(meta.presenceId);
          }
        }
        return uniquePresenceIds.size;
      };

      const broadcastCount = () => {
        const count = getUniqueVisitorCount();
        const payload = JSON.stringify({ type: 'presence', count });

        for (const [ws] of connections.entries()) {
          if (ws.readyState === WebSocket.OPEN) {
            try {
              ws.send(payload);
            } catch {
              connections.delete(ws);
            }
          }
        }
      };

      // Create WebSocketServer using noServer mode to bind to specific upgrade path
      const wss = new WebSocketServer({ noServer: true });

      server.httpServer.on('upgrade', (request, socket, head) => {
        const url = new URL(request.url || '', `http://${request.headers.host}`);

        if (
          url.pathname === '/presence' ||
          url.pathname === '/api/presence' ||
          url.pathname === '/ws/presence'
        ) {
          wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit('connection', ws, request);
          });
        }
      });

      wss.on('connection', (ws: WebSocket, request) => {
        const url = new URL(request.url || '', `http://${request.headers.host}`);
        const presenceId = url.searchParams.get('presenceId') || `anon-${Math.random().toString(36).slice(2, 10)}`;
        const tabId = url.searchParams.get('tabId') || `tab-${Math.random().toString(36).slice(2, 8)}`;

        connections.set(ws, {
          presenceId,
          tabId,
          lastSeen: Date.now(),
        });

        // Send immediate initial count to this socket
        try {
          ws.send(JSON.stringify({ type: 'presence', count: getUniqueVisitorCount() }));
        } catch {
          // ignore
        }

        // Broadcast to all clients
        broadcastCount();

        ws.on('message', (data) => {
          const meta = connections.get(ws);
          if (meta) {
            meta.lastSeen = Date.now();
          }

          try {
            const parsed = JSON.parse(data.toString());
            if (meta && parsed?.type === 'chat') {
              const {author, content}=parsed;
              const now=Date.now();
              if (typeof author!=='string'||typeof content!=='string'||!content.trim()||
                  content.length>200||author.length>24||now-(meta.lastChat||0)<1200) return;
              meta.lastChat=now;
              const message=JSON.stringify({type:'chat',author,content,id:now+'-'+Math.random(),createdAt:new Date(now).toISOString()});
              for(const peer of connections.keys()){
                if(peer.readyState===WebSocket.OPEN)peer.send(message);
              }
              return;
            }
            if (parsed.type === 'ping') {
              ws.send(JSON.stringify({ type: 'pong' }));
              return;
            }
            if (parsed.type === 'register' && parsed.presenceId) {
              if (meta) {
                meta.presenceId = parsed.presenceId;
                meta.tabId = parsed.tabId || meta.tabId;
                broadcastCount();
              }
            }
          } catch {
            // ignore
          }
        });

        ws.on('close', () => {
          connections.delete(ws);
          broadcastCount();
        });

        ws.on('error', () => {
          connections.delete(ws);
          broadcastCount();
        });
      });

      // Cleanup stale connections every 30 seconds
      const interval = setInterval(() => {
        const now = Date.now();
        for (const [ws, meta] of connections.entries()) {
          if (now - meta.lastSeen > 75000) {
            try {
              ws.terminate();
            } catch {
              // ignore
            }
            connections.delete(ws);
          }
        }
      }, 30000);

      server.httpServer.on('close', () => {
        clearInterval(interval);
        wss.close();
      });

      // HTTP endpoint for health checks
      server.middlewares.use('/api/presence/health', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            service: 'bachelor-baithak-presence-dev',
            status: 'ok',
            activeConnections: connections.size,
            uniqueVisitors: getUniqueVisitorCount(),
            visitors: Array.from(connections.values()),
          })
        );
      });

      // HTTP endpoint to reset presence for test isolation
      server.middlewares.use('/api/presence/reset', (_req, res) => {
        for (const ws of connections.keys()) {
          try {
            ws.terminate();
          } catch {
            // ignore
          }
        }
        connections.clear();
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ status: 'reset', uniqueVisitors: 0 }));
      });
    },
  };
}
