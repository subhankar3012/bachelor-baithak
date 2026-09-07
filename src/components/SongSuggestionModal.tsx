import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Music, ExternalLink, Loader2 } from 'lucide-react';

const GOOGLE_FORM_EMBED_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSdw2QMj4MCapbabKhXJaQg3MAy7oT6YzrUN1wmKYJO-x-TEcg/viewform?embedded=true';
const GOOGLE_FORM_DIRECT_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSdw2QMj4MCapbabKhXJaQg3MAy7oT6YzrUN1wmKYJO-x-TEcg/viewform?usp=publish-editor';

interface SongSuggestionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SongSuggestionModal: React.FC<SongSuggestionModalProps> = ({ isOpen, onClose }) => {
  const [isLoading, setIsLoading] = useState(true);

  // Accessible Escape key listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Reset loading state when modal reopens
  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Suggest a Song"
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 select-none"
    >
      {/* Dimmed Room Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
      />

      {/* Modal Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl pointer-events-auto bg-[#231f1b]/95 border border-[#f59e0b]/25 shadow-[0_25px_60px_rgba(0,0,0,0.95)] backdrop-blur-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="relative px-5 pt-5 pb-3 border-b border-white/[0.08] flex-shrink-0">
          {/* Close Button */}
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-[#d8c3ad] hover:text-white transition-all active:scale-90 cursor-pointer z-10"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-start gap-3.5 pr-10">
            <div className="w-10 h-10 rounded-2xl bg-[#f59e0b]/15 border border-[#f59e0b]/30 flex items-center justify-center text-[#f59e0b] flex-shrink-0 shadow-[0_0_12px_rgba(245,158,11,0.2)]">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-serif font-medium text-[#f3ece2] tracking-wide">
                  Suggest a Song
                </h2>
                <a
                  href={GOOGLE_FORM_DIRECT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open Google Form in a new tab"
                  className="inline-flex items-center text-[#a08e7a] hover:text-[#f59e0b] transition-colors p-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="sr-only">Open Google Form in a new tab</span>
                </a>
              </div>
              <p className="text-xs text-[#d8c3ad]/80 font-sans mt-0.5 leading-relaxed">
                Tell us what you’d like to hear in the Baithak. If it fits the vibe, it might find its way into the playlist. ❤️
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <div className="relative flex-1 min-h-0 overflow-y-auto bg-[#1b1714]/60 p-2 sm:p-3 [scrollbar-width:thin] [scrollbar-color:rgba(245,158,11,0.25)_transparent]">
          {/* Loading Indicator */}
          {isLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#231f1b]/90 z-10 text-[#d8c3ad]">
              <Loader2 className="w-6 h-6 animate-spin text-[#f59e0b]" />
              <span className="text-xs font-mono text-[#d8c3ad]/70">Loading Google Form…</span>
            </div>
          )}

          {/* Embedded Google Form */}
          <iframe
            src={GOOGLE_FORM_EMBED_URL}
            title="Bachelor Baithak Song Suggestion Form"
            width="100%"
            height="520"
            frameBorder="0"
            marginHeight={0}
            marginWidth={0}
            onLoad={() => setIsLoading(false)}
            className="w-full h-[480px] xs:h-[520px] sm:h-[560px] rounded-2xl bg-white border border-white/[0.06] block transition-opacity duration-300"
            style={{ opacity: isLoading ? 0 : 1 }}
          >
            Loading form…
          </iframe>
        </div>

        {/* Footer info bar */}
        <div className="px-5 py-2.5 bg-[#1b1714]/80 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#a08e7a]/80 font-mono">
          <span>Official Google Form</span>
          <a
            href={GOOGLE_FORM_DIRECT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#f59e0b] underline transition-colors"
          >
            Direct link ↗
          </a>
        </div>
      </motion.div>
    </div>
  );
};
