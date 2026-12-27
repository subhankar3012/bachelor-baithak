import { Moon } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function getFormattedTime(date: Date): string {
  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const hoursStr = hours.toString().padStart(2, '0');
  return `${hoursStr}:${minutes} ${ampm}`;
}

function getFormattedDate(date: Date): string {
  const day = date.getDate().toString().padStart(2, '0');
  const month = MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export const AmbientClock: React.FC = () => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    // Update every second for precise minute transition
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const timeStr = getFormattedTime(now);
  const dateStr = getFormattedDate(now);

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: 0.15, ease: 'easeOut' }}
      className="inline-flex flex-col items-center justify-center text-center select-none pointer-events-none tabular-nums"
      aria-label={`Current time: ${timeStr}, ${dateStr}`}
      role="timer"
    >
      <Moon size={21} />
      {/* Time: Top line, slightly more prominent, warm ivory */}
      <span className="font-mono text-xs sm:text-[13px] font-medium tracking-[0.08em] text-[#eae1da]/90 leading-tight -mr-[0.08em]">
        {timeStr}
      </span>

      {/* Date: Bottom line, smaller and quieter, visually matched width */}
      <span className="font-mono text-[9px] sm:text-[9.5px] font-normal tracking-[0.06em] text-[#d8c3ad]/65 uppercase leading-tight mt-0.5 -mr-[0.06em]">
        {dateStr}
      </span>
    </motion.div>
  );
};
