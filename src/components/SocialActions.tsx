import React, { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Check } from 'lucide-react';

import { getPublicSiteUrl } from '../config/site';

interface SocialActionsProps {
  onOpenChat: () => void;
  isChatOpen: boolean;
  unreadCount?: number;
}

/**
 * Returns the friendly, playful Instagram share message with emojis.
 */
export function getInstagramShareMessage(url: string): string {
  return `🫶 Oyyy! Ek chhoti si internet wali baithak mili hai 😂🎧\n\n☕ Thoda music, thodi bakchodi, thoda late-night vibe...\nBachelor Baithak mein aa na! 👀✨\n\n🔗 ${url}`;
}

/**
 * Robustly copies text to the user's clipboard using the modern Clipboard API,
 * with a fallback to document.execCommand('copy') for legacy/webview environments.
 */
async function copyToClipboard(text: string): Promise<boolean> {
  // 1. Try modern navigator.clipboard
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy fallback
    }
  }

  // 2. Legacy fallback using hidden textarea
  if (typeof document !== 'undefined' && document.execCommand) {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-999999px';
      textarea.style.top = '-999999px';
      textarea.style.opacity = '0';
      textarea.setAttribute('readonly', '');
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textarea);
      return successful;
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Robustly opens a URL in a new window/tab without navigating the current page away,
 * even if strict popup blockers are active.
 */
function safeOpenNewTab(url: string) {
  try {
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win || win.closed || typeof win.closed === 'undefined') {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  } catch {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

export const SocialActions: React.FC<SocialActionsProps> = ({
  onOpenChat,
  isChatOpen,
  unreadCount = 0,
}) => {
  const [toastText, setToastText] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);

  const handleWhatsApp = useCallback(() => {
    const siteUrl = getPublicSiteUrl();
    const text = `Listening to late-night music in Bachelor Baithak 🎧 Join the room: ${siteUrl}`;
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    safeOpenNewTab(url);
  }, []);

  const handleInstagram = useCallback(async () => {
    const siteUrl = getPublicSiteUrl();
    const shareMessage = getInstagramShareMessage(siteUrl);

    // ── 1. Copy playful share message to clipboard immediately on user interaction ──
    let copied = false;
    try {
      copied = await copyToClipboard(shareMessage);
    } catch {
      copied = false;
    }

    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }

    if (copied) {
      setIsCopied(true);
      setToastText('Message copied! 📋');
      copyTimerRef.current = window.setTimeout(() => {
        setIsCopied(false);
        setToastText(null);
      }, 2200);
    } else {
      setToastText('Message copy nahi hua — link manually copy kar lena.');
      copyTimerRef.current = window.setTimeout(() => {
        setToastText(null);
      }, 3500);
    }

    // ── 2. Simultaneously open Instagram in new tab / app ──
    safeOpenNewTab('https://www.instagram.com/');
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex items-center justify-center gap-2.5 xs:gap-3.5 sm:gap-4 select-none pointer-events-auto flex-nowrap"
      aria-label="Room Social & Chat Actions"
    >
      {/* ── 1. WhatsApp Pill (Preserved SVG icon with Stitch styling) ── */}
      <button
        onClick={handleWhatsApp}
        aria-label="Share Bachelor Baithak on WhatsApp"
        className="px-3.5 xs:px-4 py-1.5 sm:py-2 rounded-full bg-[#110e0a]/60 hover:bg-[#110e0a]/90 border border-[#534434]/50 hover:border-[#f59e0b]/40 text-[#eae1da] hover:text-[#ffc174] text-xs sm:text-[13px] font-sans backdrop-blur-md transition-all duration-200 flex items-center gap-2 shadow-lg active:scale-95 cursor-pointer whitespace-nowrap group"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-[#f59e0b] group-hover:scale-110 transition-transform flex-shrink-0"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
        <span className="tracking-wide">WhatsApp</span>
      </button>

      {/* ── 2. Live Chat Pill (Preserved Lucide icon with Stitch secondary cyan highlight) ── */}
      <button
        onClick={onOpenChat}
        aria-label="Open Live Room Chat"
        className={`px-3.5 xs:px-4 py-1.5 sm:py-2 rounded-full border text-xs sm:text-[13px] font-sans backdrop-blur-md transition-all duration-200 flex items-center gap-2 shadow-lg active:scale-95 cursor-pointer whitespace-nowrap group ${
          isChatOpen
            ? 'bg-[#f59e0b]/25 border-[#f59e0b]/70 text-[#FAF7F2] shadow-[0_0_16px_rgba(245,158,11,0.3)]'
            : 'bg-[#110e0a]/60 hover:bg-[#110e0a]/90 border-[#534434]/50 hover:border-[#f59e0b]/40 text-[#eae1da] hover:text-[#ffc174]'
        }`}
      >
        <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4cd7f6] fill-[#4cd7f6]/15 group-hover:scale-110 transition-transform flex-shrink-0" />
        <span className="tracking-wide">Live Chat</span>
      </button>

      {/* ── 3. Instagram Pill (Preserved SVG icon with Stitch tertiary coral highlight) ── */}
      <button
        onClick={handleInstagram}
        aria-label="Share Bachelor Baithak on Instagram"
        className={`px-3.5 xs:px-4 py-1.5 sm:py-2 rounded-full border text-xs sm:text-[13px] font-sans backdrop-blur-md transition-all duration-200 flex items-center gap-2 shadow-lg active:scale-95 cursor-pointer whitespace-nowrap group ${
          isCopied
            ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
            : 'bg-[#110e0a]/60 hover:bg-[#110e0a]/90 border-[#534434]/50 hover:border-[#f59e0b]/40 text-[#eae1da] hover:text-[#ffc174]'
        }`}
      >
        {isCopied ? (
          <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 animate-in fade-in zoom-in duration-200" />
        ) : (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-[#ffbbbe] group-hover:scale-110 transition-transform flex-shrink-0"
          >
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
          </svg>
        )}
        <span className="tracking-wide">{isCopied ? 'Copied ✓' : 'Instagram'}</span>
      </button>

      {/* Copied Link Toast */}
      <AnimatePresence>
        {toastText && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-md bg-stone-900/95 border border-white/10 text-stone-200 text-[10px] font-sans flex items-center gap-1.5 whitespace-nowrap shadow-lg backdrop-blur-md z-30"
          >
            <Check className="w-3 h-3 text-emerald-400" />
            <span>{toastText}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
