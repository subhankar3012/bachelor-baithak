import React from 'react';
import { motion } from 'motion/react';

export const AtmosphericOverlay: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.6, ease: 'easeOut' }}
      className="absolute inset-0 pointer-events-none select-none z-10"
      aria-hidden="true"
    >
      {/* Cinematic Smoked Dark Vignette & Lamplight Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/60 pointer-events-none" />

      {/* Warm amber bedside/desk lamp glow at lower left with subtle flicker */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_65%,rgba(245,158,11,0.14)_0%,transparent_50%)] pointer-events-none ambient-glow" />

      {/* Cool cyan window moonlight at upper center */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(6,182,212,0.06)_0%,transparent_60%)] pointer-events-none" />
    </motion.div>
  );
};
