import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useAudio } from '../contexts/AudioPlayerContext';

export const BackgroundScene: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
  const { isGaneshPujaMode } = useAudio();

  const mobileSrc = isGaneshPujaMode
    ? '/backgrounds/ganesh-puja-mobile.webp'
    : '/assets/room-mobile.webp';
  const desktopSrc = isGaneshPujaMode
    ? '/backgrounds/ganesh-puja-desktop.webp'
    : '/assets/room-desktop.webp';
  const altText = isGaneshPujaMode
    ? 'Bachelor Baithak — Ganesh Puja Devotional Baithak'
    : 'Bachelor Baithak — Late night bachelor room in India';

  return (
    <div
      className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none bg-stone-950"
      aria-hidden="true"
    >
      {/*
        Subtle, almost imperceptible camera breathing motion.
        Intentionally slow to prevent the room from feeling static
        without creating an obvious animation effect.
      */}
      <motion.div
        className="relative w-full h-full"
        initial={{ opacity: 0, scale: 1.01 }}
        animate={{
          opacity: 1,
          scale: shouldReduceMotion ? 1 : [1.01, 1.025, 1.01],
          x: shouldReduceMotion ? 0 : [0, -2, 0],
          y: shouldReduceMotion ? 0 : [0, -1.5, 0],
        }}
        transition={{
          opacity: { duration: 1.2, ease: 'easeOut' },
          scale: { duration: 36, ease: 'easeInOut', repeat: Infinity },
          x: { duration: 40, ease: 'easeInOut', repeat: Infinity },
          y: { duration: 30, ease: 'easeInOut', repeat: Infinity },
        }}
      >
        {/* Responsive <picture>: desktop landscape (16:9) vs mobile portrait (9:16) */}
        <picture key={isGaneshPujaMode ? 'ganesh' : 'normal'} className="block w-full h-full transition-opacity duration-700">
          {/* Mobile / Portrait: dedicated 9:16 vertical artwork */}
          <source
            media="(max-aspect-ratio: 3/4), (max-width: 767px) and (orientation: portrait)"
            srcSet={mobileSrc}
            type="image/webp"
          />
          {!isGaneshPujaMode && (
            <source
              media="(max-aspect-ratio: 3/4), (max-width: 767px) and (orientation: portrait)"
              srcSet="/assets/room-mobile.jpg"
              type="image/jpeg"
            />
          )}

          {/* Desktop / Landscape: 16:9 cinematic horizontal artwork */}
          <source
            media="(min-aspect-ratio: 3/4), (min-width: 768px)"
            srcSet={desktopSrc}
            type="image/webp"
          />
          {!isGaneshPujaMode && (
            <source
              media="(min-aspect-ratio: 3/4), (min-width: 768px)"
              srcSet="/assets/room-desktop.jpg"
              type="image/jpeg"
            />
          )}

          {/* Fallback */}
          <img
            src={desktopSrc}
            alt={altText}
            className="w-full h-full object-cover transition-opacity duration-700"
            style={{ objectPosition: 'center center' }}
            loading="eager"
            decoding="async"
          />
        </picture>
      </motion.div>
    </div>
  );
};
