import React from 'react';
import { motion } from 'motion/react';

interface OnlinePresenceProps {
  count?: number;
}

export const OnlinePresence: React.FC<OnlinePresenceProps> = ({ count = 1 }) => {
  const textLabel = `${count} online`;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: 0.1, ease: 'easeOut' }}
      className="flex items-center gap-2 select-none pointer-events-none"
      aria-label={`${textLabel} in Bachelor Baithak`}
    >
      {/* Live Baithak counter status with ping ring */}
      <span className="relative flex h-2.5 w-2.5 items-center justify-center flex-shrink-0">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-emerald-500" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_8px_#22c55e]" />
      </span>

      {/* Warm mono typography */}
      <span className="font-mono text-[11px] sm:text-[12px] font-medium tracking-wider text-[#d8c3ad] tabular-nums whitespace-nowrap">
        {textLabel}
      </span>
    </motion.div>
  );
};
