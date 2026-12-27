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

export const LiveChatPanel: React.FC<LiveChatPanelProps> = ({
  isOpen,
  onClose,
  onlineCount,
  nickname, messages=[], onSendMessage, isSending, sendError,
}) => {
  const [draft,setDraft]=useState('');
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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({block:'nearest'});
  }, [messages]);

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
        className="w-full max-w-[375px] h-[520px] max-h-[82vh] bg-[#102c39]/95 border border-[#f59e0b]/25 rounded-2xl shadow-[0_25px_60px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden backdrop-blur-xl select-none"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Live Chat"
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#534434]/30 bg-[#102c39]/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageSquare className="w-5 h-5 text-[#f59e0b] fill-[#f59e0b]/15 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-sans font-semibold text-[#eae1da] leading-tight">Live Chat</h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#22c55e]" />
                <span className="text-[11px] font-mono text-[#d8c3ad]/80 tracking-wide">{onlineCount ? onlineCount+' in baithak':'Connecting…'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Identity Badge */}
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#102c39]/80 border border-[#534434]/40"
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
              className="w-7 h-7 rounded-full bg-[#102c39]/80 hover:bg-[#102c39] flex items-center justify-center text-[#d8c3ad] hover:text-white transition-all active:scale-90 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div role="log" className="flex-1 overflow-y-auto p-4 space-y-4 select-text">
          {!messages.length && <p className="text-sm text-center mt-10 text-slate-300">Be the first to say hello. Messages are visible to everyone in the room.</p>}
          {messages.map(msg => (
            <div key={msg.id} className={msg.author===nickname?'text-right':''}>
              <div className="text-xs text-orange-300">{msg.author}</div>
              <p className="inline-block text-left rounded-xl bg-white/10 p-3 text-sm max-w-full break-words">{msg.content}</p>
            </div>
          ))}
          <div ref={messagesEndRef}/>
        </div>
        {sendError && <div role="alert" className="text-sm px-4 text-orange-300">{sendError}</div>}
        <form className="flex gap-2 p-3" onSubmit={async e=>{
          e.preventDefault();
          if(await onSendMessage?.(draft)) setDraft('');
        }}>
          <input aria-label="Live chat message" placeholder="Message the room" maxLength={200}
            className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 text-sm" value={draft} onChange={e=>setDraft(e.target.value)}/>
          <button aria-label="Send message" disabled={isSending||!onlineCount||!draft.trim()}
            className="rounded-xl w-11 h-11 grid place-items-center bg-orange-400 text-slate-900 disabled:opacity-40"><Send size={18}/></button>
        </form>
      </motion.div>
    </div>
  );
};
