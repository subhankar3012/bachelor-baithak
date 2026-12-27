import { useState, useCallback, useRef } from 'react';
import { SITE_CONFIG } from '../config/site';
import { useRealtimePresence } from './useRealtimePresence';

export interface LocalChatMessage {
  id: string;
  author: string;
  content: string;
  createdAt: string;
}

const NICKNAMES = [
  'sleepy_bachelor',
  'roommate_07',
  'chai_lover',
  'midnight_owl',
  'balcony_philosopher',
  'room_302',
  'maggi_chef',
  'indiranagar_guy',
  'lofi_listener',
  'late_night_coder',
];

function getRandomNickname(): string {
  const base = NICKNAMES[Math.floor(Math.random() * NICKNAMES.length)];
  const suffix = Math.floor(Math.random() * 90 + 10);
  return `${base}_${suffix}`;
}

export function useLiveRoom() {
  const { messages,sendChat,onlineCount, isConnected: isPresenceConnected } = useRealtimePresence();
  const [nickname, setNicknameState] = useState<string>(() => {
    try {
      const saved = sessionStorage.getItem('bb_nickname');
      if (saved) return saved;
      const gen = getRandomNickname();
      sessionStorage.setItem('bb_nickname', gen);
      return gen;
    } catch {
      return getRandomNickname();
    }
  });


  const [isSending, setIsSending] = useState<boolean>(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const lastSendTimeRef = useRef<number>(0);

  const setNickname = useCallback((newName: string) => {
    const clean = newName.trim().slice(0, 24);
    if (!clean) return;
    setNicknameState(clean);
    try {
      sessionStorage.setItem('bb_nickname', clean);
    } catch {
      // Safe fallback
    }
  }, []);

  const sendMessage = useCallback(
    async (rawContent: string): Promise<boolean> => {
      const content = rawContent.trim();
      if (!content) return false;

      if (content.length > 200) {
        setSendError('Message exceeds 200 characters limit.');
        return false;
      }

      // 1.5s rate limit
      const now = Date.now();
      if (now - lastSendTimeRef.current < 1500) {
        setSendError('Please wait a moment before sending another message.');
        return false;
      }

      setSendError(null);
      setIsSending(true);
      lastSendTimeRef.current = now;

      const sent=sendChat(nickname,content);
      if(!sent)setSendError('Chat disconnected. Please try again.');
      setIsSending(false);
      return sent;
    },
    [nickname,sendChat]
  );

  return {
    nickname,
    setNickname,
    onlineCount, isPresenceConnected,
    messages,
    sendMessage,
    isSending,
    sendError,
  };
}
