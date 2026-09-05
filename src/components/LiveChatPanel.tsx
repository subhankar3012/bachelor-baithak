import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Send, MessageSquare } from 'lucide-react';
import { LocalChatMessage } from '../hooks/useLiveRoom';

interface LiveChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  messages?: LocalChatMessage[];
  onlineCount: number;
  nickname?: string;
  onSetNickname?: (newName: string) => void;
  onSendMessage?: (text: string) => Promise<boolean>;
  isSending?: boolean;
  sendError?: string | null;
}

interface ScriptedMessage {
  id: string;
  sender: 'Developer' | 'Me';
  content: string;
  isMe: boolean;
}

const SCRIPTED_CONVERSATION: ScriptedMessage[] = [
  {
    id: 'msg-dev-1',
    sender: 'Developer',
    content: 'Hey 👋 Welcome to the baithak.',
    isMe: false,
  },
  {
    id: 'msg-dev-2',
    sender: 'Developer',
    content: 'Live Chat abhi under construction hai 😅',
    isMe: false,
  },
  {
    id: 'msg-dev-3',
    sender: 'Developer',
    content: 'Thoda sabr rakho…',
    isMe: false,
  },
  {
    id: 'msg-me-4',
    sender: 'Me',
    content: 'Live Chat is coming soon ❤️',
    isMe: true,
  },
];

// Natural delays between messages in milliseconds
const MESSAGE_DELAYS = [350, 1500, 2750, 4050];

export const LiveChatPanel: React.FC<LiveChatPanelProps> = ({
  isOpen,
  onClose,
  onlineCount,
  nickname,
}) => {
  const [visibleCount, setVisibleCount] = useState<number>(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Detect user preference for reduced motion
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReducedMotion(mq.matches);
      const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, []);

  // Sequence messages one-by-one with natural delays when opened; reset on close
  useEffect(() => {
    if (!isOpen) {
      setVisibleCount(0);
      return;
    }

    setVisibleCount(0);
    const timers = MESSAGE_DELAYS.map((delay, index) =>
      setTimeout(() => {
        setVisibleCount((prev) => Math.max(prev, index + 1));
      }, delay)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [isOpen]);

  // Smoothly scroll down as new messages appear
  useEffect(() => {
    if (visibleCount > 0) {
      messagesEndRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  }, [visibleCount, prefersReducedMotion]);

  // Escape key closes live chat
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    /* Live Chat Overlay & Backdrop Wrapper per Stitch (screen cc7403491d0747c19eb2549ba8701502) */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center md:justify-end md:pr-10 lg:pr-16 p-4 bg-black/35 backdrop-blur-[2px] transition-all duration-200 pointer-events-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[375px] h-[520px] max-h-[82vh] bg-[#1a1512]/95 border border-[#f59e0b]/25 rounded-2xl shadow-[0_25px_60px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden backdrop-blur-xl select-none"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Live Chat"
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#534434]/30 bg-[#110e0a]/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageSquare className="w-5 h-5 text-[#f59e0b] fill-[#f59e0b]/15 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-sans font-semibold text-[#eae1da] leading-tight">Live Chat</h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#22c55e]" />
                <span className="text-[11px] font-mono text-[#d8c3ad]/80 tracking-wide">{onlineCount} in baithak</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Identity Badge */}
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2e2925]/80 border border-[#534434]/40"
              title="Your room handle"
            >
              <span className="text-[10px] font-mono text-[#d8c3ad]/70">You:</span>
              <span className="text-[11px] font-mono text-[#ffc174] font-medium tracking-tight">
                {nickname || 'roommate'}
              </span>
            </div>

            {/* Close Button */}
            <button
              onClick={onClose}
              aria-label="Close live chat"
              className="w-7 h-7 rounded-full bg-[#2e2925]/80 hover:bg-[#39342f] flex items-center justify-center text-[#d8c3ad] hover:text-white transition-all active:scale-90 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ── Messages Stream (Scripted Coming Soon Conversation) ── */}
        <div
          className="flex-1 overflow-y-auto p-4 space-y-3.5 scroll-smooth select-text [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          id="chat-messages-container"
        >
          {SCRIPTED_CONVERSATION.slice(0, visibleCount).map((msg) => {
            return (
              <motion.div
                key={msg.id}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: prefersReducedMotion ? 0.12 : 0.24,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`chat-message-item flex flex-col gap-1 max-w-[85%] ${
                  msg.isMe ? 'items-end ml-auto' : 'items-start'
                }`}
              >
                {/* Sender Name Label */}
                <div className="flex items-center gap-1.5 px-1">
                  {!msg.isMe ? (
                    <>
                      <span className="text-[11px] font-medium text-[#eae1da]/85 tracking-wide">
                        Developer
                      </span>
                      <span className="text-[9.5px] font-mono px-1.5 py-0.2 rounded bg-[#f59e0b]/12 text-[#ffc174] border border-[#f59e0b]/25">
                        Host
                      </span>
                    </>
                  ) : (
                    <span className="text-[11px] font-medium text-[#ffc174] tracking-wide">
                      Me
                    </span>
                  )}
                </div>

                {/* Message Bubble */}
                <div
                  className={`px-3.5 py-2 text-xs leading-relaxed break-words ${
                    msg.isMe
                      ? 'bg-[#f59e0b]/20 border border-[#f59e0b]/45 shadow-[0_0_16px_rgba(245,158,11,0.18)] rounded-2xl rounded-tr-sm text-[#fffdfa] font-medium'
                      : 'bg-stone-900/80 border border-stone-800/80 rounded-2xl rounded-tl-sm text-[#f5ede3] shadow-sm'
                  }`}
                >
                  {msg.content}
                </div>
              </motion.div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* ── Message Composer (Coming Soon / Disabled State) ── */}
        <div className="p-3 border-t border-[#534434]/30 bg-[#110e0a]/70 shrink-0 select-none">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                disabled
                placeholder="Live Chat is coming soon..."
                aria-label="Live chat message input (disabled - coming soon)"
                className="w-full bg-[#231e1a]/50 border border-[#534434]/30 rounded-xl px-3.5 py-2 text-xs text-[#d8c3ad]/50 placeholder:text-[#d8c3ad]/40 focus:outline-none cursor-not-allowed select-none"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#ffc174]/70 bg-[#f59e0b]/10 border border-[#f59e0b]/20 px-1.5 py-0.5 rounded pointer-events-none">
                Soon
              </span>
            </div>

            <button
              type="button"
              disabled
              aria-label="Send message (disabled)"
              title="Live Chat is coming soon"
              className="w-8 h-8 rounded-xl bg-[#f59e0b]/30 text-[#17130f]/60 cursor-not-allowed flex items-center justify-center transition-all shrink-0 shadow-none pointer-events-none"
            >
              <Send className="w-3.5 h-3.5 ml-0.5 opacity-60" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
