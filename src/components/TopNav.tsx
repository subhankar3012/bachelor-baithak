import React from 'react';
import { motion } from 'motion/react';
import { Heart } from 'lucide-react';
import { Link } from '../router/Router';

interface TopNavProps {
  onOpenAbout: () => void;
  onOpenFaq: () => void;
  onOpenSupport: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  onOpenAbout,
  onOpenFaq,
  onOpenSupport,
}) => {
  return (
    <motion.nav
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: 0.1, ease: 'easeOut' }}
      className="flex items-center gap-2 xs:gap-3 sm:gap-6 md:gap-8 select-none pointer-events-auto"
      aria-label="Room Information and Support"
    >
      {/* 0. Explore (Subtle mono text link to music discovery) */}
      <Link
        href="/explore"
        className="font-mono text-[10.5px] sm:text-[12px] font-medium text-[#d8c3ad] hover:text-[#f59e0b] transition-all duration-200 tracking-wide sm:tracking-wider focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60 active:scale-95 px-0.5 sm:px-1 py-0.5"
      >
        Explore
      </Link>

      {/* 1. About (Subtle mono text link) */}
      <button
        onClick={onOpenAbout}
        className="font-mono text-[10.5px] sm:text-[12px] font-medium text-[#d8c3ad] hover:text-[#f59e0b] transition-all duration-200 tracking-wide sm:tracking-wider focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60 active:scale-95 px-0.5 sm:px-1 py-0.5"
      >
        About
      </button>

      {/* 2. FAQ (Subtle mono text link) */}
      <button
        onClick={onOpenFaq}
        className="font-mono text-[10.5px] sm:text-[12px] font-medium text-[#d8c3ad] hover:text-[#f59e0b] transition-all duration-200 tracking-wide sm:tracking-wider focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60 active:scale-95 px-0.5 sm:px-1 py-0.5"
      >
        FAQ
      </button>

      {/* 3. Support (Trailing action with warm amber halo and coral heart per Stitch) */}
      <button
        onClick={onOpenSupport}
        aria-label="Support Bachelor Baithak"
        className="group relative flex items-center gap-1 sm:gap-2 px-2.5 sm:px-5 py-1 sm:py-2 rounded-full bg-[#f59e0b]/20 hover:bg-[#f59e0b]/35 border border-[#f59e0b]/40 hover:border-[#f59e0b]/60 shadow-[0_0_16px_rgba(245,158,11,0.3)] text-[#ffc174] hover:text-white text-[10.5px] sm:text-sm font-medium tracking-wide transition-all duration-200 ease-out active:scale-95 hover:scale-[1.03] backdrop-blur-md focus:outline-none cursor-pointer shrink-0"
      >
        <Heart className="w-3 h-3 sm:w-4 sm:h-4 text-[#ffbbbe] fill-[#ffbbbe] group-hover:scale-110 transition-transform flex-shrink-0" />
        <span className="text-[#ffc174] group-hover:text-white transition-colors">Support</span>
      </button>
    </motion.nav>
  );
};
