import React from 'react';
import { motion } from 'motion/react';

export const HeroTypography: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center text-center select-none pointer-events-none">
      {/* 
        ── 1. "Bachelor Baithak" Identity ──
        Editorial serif display treatment per Stitch: uppercase, tracking-[0.28em], warm amber-tinted.
        Positioned cleanly above BB with an intentional, balanced gap.
      */}
      <motion.h1
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        className="font-display uppercase text-[12px] xs:text-[13.5px] sm:text-[15px] md:text-[17px] lg:text-[19px] font-medium tracking-[0.28em] text-[#ffc174]/90 select-none mb-1 xs:mb-1.5 sm:mb-2"
        style={{
          textShadow: '0 2px 16px rgba(0, 0, 0, 0.9), 0 0 35px rgba(245, 158, 11, 0.25)',
        }}
      >
        Bachelor Baithak
      </motion.h1>

      {/* 
        ── 2. "BB" Visual Centerpiece ──
        Rendered with the authentic local "Storm Gust.otf" font.
        Preserves 1.5× scale and aspect ratio, styled with Stitch's warm ivory-to-gold-to-amber gradient.
        Generous padding ensures the artistic dry-brush flourishes are 100% visible with zero edge clipping.
      */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.1, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="flex justify-center select-none overflow-visible"
        style={{
          filter: 'drop-shadow(0 12px 32px rgba(0, 0, 0, 0.95)) drop-shadow(0 0 45px rgba(245, 158, 11, 0.2))',
        }}
      >
        <span
          className="bb-mark font-storm inline-block leading-[1.05] tracking-normal px-8 xs:px-10 sm:px-14 md:px-18 py-4 sm:py-6 -mx-8 xs:-mx-10 sm:-mx-14 md:-mx-18 -my-4 sm:-my-6 bg-gradient-to-b from-[#FFF5E6] via-[#FFD699] to-[#F59E0B] bg-clip-text text-transparent select-none overflow-visible"
          style={{
            fontFamily: '"Storm Gust", cursive, sans-serif',
            fontSize: 'clamp(6.5rem, min(35vw, 24vh), 20rem)',
          }}
          aria-label="BB - Bachelor Baithak"
        >
          BB
        </span>
      </motion.div>
    </div>
  );
};
