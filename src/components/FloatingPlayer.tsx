import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useAudio } from '../contexts/AudioPlayerContext';
import { PlayPauseMorph } from './ui/PlayPauseMorph';
import { VolumeLottie } from './ui/VolumeLottie';
import { ArrowLottie } from './ui/ArrowLottie';

// ─── Format Time (mm:ss) ───
function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// ─── Marquee Title on Overflow ───
const MarqueeTitle: React.FC<{ title: string; className?: string }> = ({ title, className }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [shouldMarquee, setShouldMarquee] = useState(false);

  useEffect(() => {
    const checkOverflow = () => {
      if (containerRef.current && textRef.current) {
        setShouldMarquee(textRef.current.offsetWidth > containerRef.current.offsetWidth);
      }
    };
    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [title]);

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden whitespace-nowrap relative marquee-wrapper ${shouldMarquee ? 'mask-marquee' : ''}`}
    >
      <span
        ref={textRef}
        className={`${className} ${shouldMarquee ? 'animate-marquee' : ''}`}
        title={title}
      >
        {title}
        {shouldMarquee && <span className="inline-block pl-8">{title}</span>}
      </span>
    </div>
  );
};

export const FloatingPlayer: React.FC = () => {
  const {
    currentTrack,
    currentTrackIndex,
    queuePosition,
    queueTotal,
    totalTracks,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
    nextTrack,
    prevTrack,
    isFloating,
    floatingMode,
    pipWindow,
    closeFloatingPlayer,
  } = useAudio();

  const [showVolumePopover, setShowVolumePopover] = useState(false);
  const [prevTrigger, setPrevTrigger] = useState(0);
  const [nextTrigger, setNextTrigger] = useState(0);
  const [isDraggingProgress, setIsDraggingProgress] = useState(false);
  const isDraggingRef = useRef(false);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const volumeContainerRef = useRef<HTMLDivElement>(null);

  // Permanent canonical library number (e.g. 42 -> "042")
  const permanentNumber = currentTrack?.order != null
    ? String(currentTrack.order).padStart(3, '0')
    : String((currentTrackIndex ?? 0) + 1).padStart(3, '0');
  const currentQueuePos = queuePosition || (currentTrackIndex + 1);
  const currentQueueTotal = queueTotal || totalTracks;

  // Floating Player is strictly desktop/tablet only (breakpoint 768px)
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const effectiveVolume = isMuted ? 0 : volume;
  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  // Track progress interaction
  const handleProgressInteraction = useCallback(
    (clientX: number, isDragging = false) => {
      if (!progressBarRef.current || duration <= 0) return;
      const rect = progressBarRef.current.getBoundingClientRect();
      const clickRatio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      seek(clickRatio * duration, isDragging);
    },
    [duration, seek]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    isDraggingRef.current = true;
    setIsDraggingProgress(true);
    handleProgressInteraction(e.clientX, true);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingRef.current) {
      e.stopPropagation();
      e.preventDefault();
      handleProgressInteraction(e.clientX, true);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingRef.current) {
      e.stopPropagation();
      e.preventDefault();
      isDraggingRef.current = false;
      setIsDraggingProgress(false);
      handleProgressInteraction(e.clientX, false);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // Safe fallback
      }
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingRef.current) {
      e.stopPropagation();
      isDraggingRef.current = false;
      setIsDraggingProgress(false);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // Safe fallback
      }
    }
  };

  const handlePrevClick = () => {
    prevTrack();
    setPrevTrigger((c) => c + 1);
  };

  const handleNextClick = () => {
    nextTrack();
    setNextTrigger((c) => c + 1);
  };

  // Close volume popover on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        volumeContainerRef.current &&
        !volumeContainerRef.current.contains(e.target as Node)
      ) {
        setShowVolumePopover(false);
      }
    };
    if (showVolumePopover) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showVolumePopover]);

  if (!isFloating || !isDesktop || !currentTrack) return null;

  const playerContent = (
    <div
      className={`group relative select-none font-sans transition-all duration-300 bg-[#110e0a]/92 backdrop-blur-2xl border border-[#f59e0b]/25 hover:border-[#f59e0b]/40 shadow-[0_20px_50px_rgba(0,0,0,0.85)] rounded-2xl sm:rounded-3xl p-2.5 sm:p-3 overflow-hidden
        ${
          floatingMode === 'native'
            ? 'w-full h-full min-h-[100px]'
            : 'dock-player-container max-w-[calc(100vw-2rem)] md:max-w-[calc(100vw-3rem)]'
        }
        dock-player-grid`}
      style={{
        color: '#eae1da',
      }}
    >
      {/* ── 0. AMBIENT BACKGROUND GLOW: Subtle cover blur ── */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none rounded-2xl sm:rounded-3xl">
        <img
          src={currentTrack.cover || currentTrack.artwork || '/assets/room-desktop.webp'}
          alt=""
          className="w-full h-full object-cover scale-125 filter blur-xl opacity-20"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#110e0a]/95 via-[#16120e]/95 to-[#110e0a]/95" />
      </div>

      {/* ── 1. ALBUM COVER ARTWORK (Col 1 in both two-row and single-row) ── */}
      <div
        onClick={togglePlay}
        role="button"
        tabIndex={0}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className="col-start-1 row-start-1 xl:col-start-1 xl:row-start-1 relative w-10 h-10 lg:w-11 lg:h-11 2xl:w-12 2xl:h-12 rounded-xl overflow-hidden border border-[#534434]/50 bg-[#241f1b] shadow-inner shrink-0 group/art cursor-pointer focus:outline-none z-10"
      >
        <img
          src={currentTrack.cover || currentTrack.artwork || '/assets/room-desktop.webp'}
          alt={`${currentTrack.title} cover`}
          className="w-full h-full object-cover group-hover/art:scale-105 transition-transform duration-300"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
          }}
        />
        <div className="absolute inset-0 bg-black/25 flex items-center justify-center pointer-events-none">
          <span
            className={`w-2.5 h-2.5 rounded-full bg-[#f59e0b] ring-2 ring-[#f59e0b]/40 ${
              isPlaying ? 'animate-pulse' : ''
            }`}
          />
        </div>
      </div>

      {/* ── 2. SONG METADATA: Title & Movie/Artist (Col 2 in both) ── */}
      <div className="col-start-2 row-start-1 xl:col-start-2 xl:row-start-1 min-w-0 overflow-hidden flex flex-col justify-center shrink pr-1 z-10 dock-player-meta">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentTrack.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="min-w-0 overflow-hidden"
          >
            <MarqueeTitle
              title={currentTrack.title}
              className="text-xs lg:text-sm font-semibold text-[#eae1da] tracking-tight leading-tight block truncate"
            />
          </motion.div>
        </AnimatePresence>
        {currentTrack.movie ? (
          <span className="text-[9.5px] lg:text-[10.5px] text-[#f59e0b]/90 truncate font-medium leading-tight block mt-0.5">
            {currentTrack.movie}{currentTrack.year ? ` • ${currentTrack.year}` : ''}
          </span>
        ) : (
          <span className="text-[9px] lg:text-[10px] text-[#d8c3ad]/70 truncate leading-tight block mt-0.5">
            {currentTrack.artist}
          </span>
        )}
      </div>

      {/* ── 3. CONTROLS: Prev, Play, Next, Volume, Dock (Col 3 on two-row, Col 4 on single-row) ── */}
      <div className="dock-player-controls shrink-0 flex items-center gap-0.5 sm:gap-1 lg:gap-1.5 xl:gap-1.5 2xl:gap-2 z-10">
        {/* Previous Track */}
        <button
          onClick={handlePrevClick}
          aria-label="Previous track"
          className="w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer flex-shrink-0"
        >
          <span className="w-[14px] h-[14px] lg:w-[16px] lg:h-[16px] flex items-center justify-center pointer-events-none flex-shrink-0">
            <ArrowLottie direction="prev" triggerKey={prevTrigger} size={15} />
          </span>
        </button>

        {/* Play / Pause Centerpiece Halo */}
        <button
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="w-8 h-8 lg:w-9 lg:h-9 2xl:w-10 2xl:h-10 rounded-full bg-[#f59e0b]/20 hover:bg-[#f59e0b]/35 border border-[#f59e0b]/45 flex items-center justify-center text-[#ffc174] active:scale-90 transition-all shadow-[0_0_12px_rgba(245,158,11,0.28)] focus:outline-none cursor-pointer flex-shrink-0"
        >
          <span className="w-[15px] h-[15px] lg:w-[17px] lg:h-[17px] flex items-center justify-center pointer-events-none flex-shrink-0">
            <PlayPauseMorph isPlaying={isPlaying} size={16} />
          </span>
        </button>

        {/* Next Track */}
        <button
          onClick={handleNextClick}
          aria-label="Next track"
          className="w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer flex-shrink-0"
        >
          <span className="w-[14px] h-[14px] lg:w-[16px] lg:h-[16px] flex items-center justify-center pointer-events-none flex-shrink-0">
            <ArrowLottie direction="next" triggerKey={nextTrigger} size={15} />
          </span>
        </button>

        {/* Volume Button + Popover */}
        <div
          ref={volumeContainerRef}
          className="relative flex items-center flex-shrink-0"
          onMouseEnter={() => setShowVolumePopover(true)}
          onMouseLeave={() => setShowVolumePopover(false)}
        >
          <button
            onClick={toggleMute}
            aria-label={isMuted || effectiveVolume === 0 ? 'Unmute' : 'Mute'}
            className="w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer flex-shrink-0"
          >
            <span className="w-[14px] h-[14px] lg:w-[16px] lg:h-[16px] flex items-center justify-center pointer-events-none flex-shrink-0">
              <VolumeLottie isMuted={isMuted || effectiveVolume === 0} size={16} />
            </span>
          </button>

          {/* Vertical Popover Volume Slider */}
          <AnimatePresence>
            {showVolumePopover && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.95 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 p-2 rounded-xl flex flex-col items-center select-none shadow-[0_12px_32px_rgba(0,0,0,0.85)] z-50 bg-[#17130f]/95 border border-[#534434]/60 backdrop-blur-xl"
              >
                <span className="text-[8.5px] font-mono text-[#a08e7a] mb-1.5 tabular-nums">
                  {Math.round(effectiveVolume * 100)}%
                </span>
                <div className="relative h-16 w-5 flex items-center justify-center">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={effectiveVolume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    aria-label="Volume slider"
                    className="w-16 h-1 appearance-none cursor-pointer rounded-full -rotate-90 origin-center"
                    style={{
                      background: `linear-gradient(to right, #F59E0B 0%, #F59E0B ${effectiveVolume * 100}%, rgba(255,255,255,0.15) ${effectiveVolume * 100}%, rgba(255,255,255,0.15) 100%)`,
                    }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Dock Back / Return to Normal Player Button */}
        <button
          onClick={closeFloatingPlayer}
          aria-label="Dock back to main player"
          title="Dock back to main player"
          className="w-7 h-7 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#f59e0b] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer flex-shrink-0"
        >
          <svg
            className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#f59e0b]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 3v3a2 2 0 0 1-2 2H3" />
            <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
            <path d="M3 16h3a2 2 0 0 1 2 2v3" />
            <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
          </svg>
        </button>
      </div>

      {/* ── 4. TIMELINE & SCRUBBER & BADGES (Row 2 on two-row, Col 3 on single-row) ── */}
      <div className="dock-player-timeline flex flex-col justify-center gap-1 select-none z-10 min-w-0">
        {/* Scrubber Track */}
        <div
          ref={progressBarRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          className="relative h-3 w-full flex items-center cursor-pointer group/bar touch-none select-none"
          role="slider"
          aria-label="Track progress"
          aria-valuemin={0}
          aria-valuemax={duration || 100}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              seek(currentTime + 5);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              seek(Math.max(0, currentTime - 5));
            }
          }}
        >
          <div className="w-full h-1 group-hover/bar:h-1.5 rounded-full bg-[#39342f]/80 overflow-hidden relative transition-all duration-150">
            <div
              className="h-full rounded-full transition-[width] duration-150 shadow-[0_0_8px_rgba(245,158,11,0.6)]"
              style={{
                width: `${progressPercent}%`,
                background: 'linear-gradient(to right, #D97706 0%, #F59E0B 100%)',
              }}
            />
          </div>
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full pointer-events-none transition-transform duration-100 ease-out"
            style={{
              left: `${progressPercent}%`,
              width: isDraggingProgress ? '7px' : '5.5px',
              height: isDraggingProgress ? '7px' : '5.5px',
              backgroundColor: '#FAF7F2',
              boxShadow: '0 0 4px rgba(0, 0, 0, 0.6), 0 0 4px rgba(245, 158, 11, 0.5)',
              transform: 'translate(-50%, -50%)',
            }}
          />
        </div>

        {/* Timestamps & Permanent Badge */}
        <div className="flex items-center justify-between font-mono text-[9px] lg:text-[9.5px] 2xl:text-[10px] text-[#a08e7a] tabular-nums whitespace-nowrap gap-1">
          {/* On compact single-row tier (xl), show elapsed / duration grouped */}
          <span className="hidden xl:inline 2xl:hidden">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
          <span className="xl:hidden 2xl:inline">
            {formatTime(currentTime)}
          </span>

          <span className="inline-flex items-center gap-1 font-mono tracking-wider">
            <span className="text-[#ffc174] font-semibold">#{permanentNumber}</span>
            <span className="text-[#534434] select-none">·</span>
            <span className="text-[#a08e7a]">{currentQueuePos}/{currentQueueTotal}</span>
          </span>

          <span className="xl:hidden 2xl:inline">
            {formatTime(duration)}
          </span>
        </div>
      </div>
    </div>
  );

  // If native PiP window is open, portal directly to the native OS window's document body
  if (floatingMode === 'native' && pipWindow) {
    return createPortal(playerContent, pipWindow.document.body);
  }

  // Fallback: In-browser floating overlay widget pinned to viewport corner
  return (
    <motion.aside
      initial={{ opacity: 0, scale: 0.95, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 16 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      aria-label="Bachelor Baithak Dock Player"
      className="hidden md:block fixed bottom-6 right-6 z-[9999] pointer-events-auto max-w-[calc(100vw-3rem)] select-none"
    >
      {playerContent}
    </motion.aside>
  );
};
