import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const BackgroundScene: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();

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
        <picture className="block w-full h-full">
          {/* Mobile / Portrait: dedicated 9:16 vertical artwork */}
          <source
            media="(max-aspect-ratio: 3/4), (max-width: 767px) and (orientation: portrait)"
            srcSet="/assets/room-mobile.webp"
            type="image/webp"
          />
          <source
            media="(max-aspect-ratio: 3/4), (max-width: 767px) and (orientation: portrait)"
            srcSet="/assets/room-mobile.jpg"
            type="image/jpeg"
          />

          {/* Desktop / Landscape: 16:9 cinematic horizontal artwork */}
          <source
            media="(min-aspect-ratio: 3/4), (min-width: 768px)"
            srcSet="/assets/room-desktop.webp"
            type="image/webp"
          />
          <source
            media="(min-aspect-ratio: 3/4), (min-width: 768px)"
            srcSet="/assets/room-desktop.jpg"
            type="image/jpeg"
          />

          {/* Fallback */}
          <img
            src="/assets/room-desktop.webp"
            alt="Bachelor Baithak — Late night bachelor room in India"
            className="w-full h-full object-cover"
            style={{ objectPosition: 'center center' }}
            loading="eager"
            decoding="async"
          />
        </picture>
      </motion.div>
    </div>
  );
};
