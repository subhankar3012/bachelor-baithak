import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Heart, X, Copy, Check, Download } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(SITE_CONFIG.upi.id);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
        return;
      }
    } catch {
      // Fall through to execCommand
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = SITE_CONFIG.upi.id;
      textarea.style.position = 'fixed';
      textarea.style.left = '-999999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Safe fallback
    }
  };

  const handleDownloadQr = async () => {
    setDownloading(true);
    try {
      const response = await fetch(SITE_CONFIG.upi.qrImage);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'bachelor-baithak-upi-qr.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      const a = document.createElement('a');
      a.href = SITE_CONFIG.upi.qrImage;
      a.download = 'bachelor-baithak-upi-qr.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setTimeout(() => setDownloading(false), 1200);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Support Bachelor Baithak"
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 xs:p-4 select-none"
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />

      {/* Modal Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md max-h-[92vh] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-3xl pointer-events-auto p-4 sm:p-6 bg-[#231f1b]/95 border border-[#f59e0b]/25 shadow-[0_25px_60px_rgba(0,0,0,0.95)] backdrop-blur-2xl"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-[#d8c3ad] hover:text-white transition-all active:scale-90 cursor-pointer z-10"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header per Stitch */}
        <div className="text-center mb-3 sm:mb-4">
          <div className="w-10 h-10 sm:w-11 sm:h-11 mx-auto mb-2 rounded-full bg-[#ffbbbe]/15 border border-[#ffbbbe]/25 flex items-center justify-center text-[#ffbbbe]">
            <Heart className="w-5 h-5 sm:w-5.5 sm:h-5.5 fill-[#ffbbbe]/30" />
          </div>
          <h3 className="font-display text-lg sm:text-2xl text-[#eae1da] tracking-tight mb-1 font-medium">
            Support Bachelor Baithak ❤️
          </h3>
          <p className="font-sans text-xs sm:text-[13px] text-[#d8c3ad]/80 leading-relaxed max-w-xs mx-auto">
            A small contribution to keep the late-night baithak alive, warm, and ad-free.
          </p>
        </div>

        {/* ── UPI QR Code Section ── */}
        <div className="bg-[#110e0a]/90 border border-[#534434]/40 rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-center">
          {/* Authentic Unaltered QR Card */}
          <div className="w-48 h-48 xs:w-52 xs:h-52 sm:w-56 sm:h-56 rounded-2xl overflow-hidden shadow-2xl bg-white flex items-center justify-center p-1.5 border border-white/20">
            <img
              src={SITE_CONFIG.upi.qrImage}
              alt={`Bachelor Baithak UPI QR Code - ${SITE_CONFIG.upi.id}`}
              className="w-full h-full object-contain rounded-xl select-none"
              loading="eager"
            />
          </div>

          {/* Download QR button directly underneath QR */}
          <button
            onClick={handleDownloadQr}
            aria-label="Download UPI QR Code"
            disabled={downloading}
            className="mt-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 hover:border-[#f59e0b]/40 text-[#eae1da] hover:text-[#ffc174] text-xs font-sans tracking-wide transition-all active:scale-95 shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#f59e0b]" />
            <span>{downloading ? 'Downloading...' : 'Download QR'}</span>
          </button>

          <span className="font-mono text-[10px] sm:text-[11px] text-[#a08e7a] mt-2 tracking-wide">
            Scan with Google Pay, PhonePe, or Paytm
          </span>
        </div>

        {/* ── UPI ID & Copy Section ── */}
        <div className="w-full mt-3 bg-[#110e0a]/80 border border-[#f59e0b]/25 rounded-2xl p-3 sm:p-3.5">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <span className="font-mono uppercase text-[10px] tracking-widest text-[#d8c3ad]/70 font-semibold">
              UPI ID
            </span>
            <span className="font-mono text-[10px] text-[#a08e7a]/70">
              Direct Bank Transfer
            </span>
          </div>
          <div className="flex items-center justify-between gap-1.5 xs:gap-2 bg-black/40 border border-white/5 rounded-xl px-2.5 xs:px-3 py-2">
            <span className="font-mono text-[11px] xs:text-xs sm:text-[13px] text-[#ffc174] font-medium tracking-tight xs:tracking-normal sm:tracking-wide select-all whitespace-nowrap min-w-0">
              {SITE_CONFIG.upi.id}
            </span>
            <button
              onClick={handleCopy}
              aria-label="Copy UPI ID"
              className="px-2.5 xs:px-3 py-1.5 rounded-lg bg-[#f59e0b] hover:bg-[#ffc174] text-[#17130f] font-mono text-[11px] xs:text-xs font-semibold tracking-wide transition-all active:scale-95 shadow-md flex items-center gap-1.5 cursor-pointer flex-shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#17130f]" />
                  <span>Copied ✓</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#17130f]" />
                  <span>Copy UPI ID</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer Note */}
        <p className="text-center font-mono text-[9.5px] sm:text-[10px] text-[#d8c3ad]/60 mt-2.5 leading-relaxed">
          Every rupee goes towards high-bitrate streaming servers & uncut late-night playlists.
        </p>
      </motion.div>
    </div>
  );
};
