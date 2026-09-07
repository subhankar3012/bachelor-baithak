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

  // Floating Player is strictly desktop only (breakpoint 768px)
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

  if (!isFloating || !isDesktop) return null;

  const playerContent = (
    <div
      className={`relative w-full h-full flex flex-col justify-between overflow-hidden select-none font-sans ${
        floatingMode === 'native' ? 'p-4 min-h-[380px]' : 'p-4 rounded-3xl w-[320px] max-w-[92vw] shadow-[0_24px_60px_rgba(0,0,0,0.92)] border border-[#f59e0b]/35 bg-[#110e0a]'
      }`}
      style={{
        color: '#eae1da',
      }}
    >
      {/* ── 1. BACKGROUND: Full cover art with deep smoked vignette ── */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src={currentTrack.cover || currentTrack.artwork || '/assets/room-desktop.webp'}
          alt=""
          className="w-full h-full object-cover scale-110 filter blur-xl opacity-35"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#110e0a]/90 via-[#16120e]/95 to-[#0d0a08]/98" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#f59e0b]/10 via-transparent to-transparent" />
      </div>

      {/* ── 2. TOP BAR: Baithak FM Live Badge & Return Button ── */}
      <div className="relative z-10 flex items-center justify-between pb-2 border-b border-[#534434]/30">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full bg-[#f59e0b] opacity-75 ${isPlaying ? 'block' : 'hidden'}`} />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#f59e0b]" />
          </span>
          <span className="text-[10px] font-mono tracking-wider uppercase text-[#f59e0b]/90 font-medium">
            Baithak FM
          </span>
        </div>

        {/* Return to Normal Player Button */}
        <button
          onClick={closeFloatingPlayer}
          aria-label="Return to normal player"
          title="Return to normal player"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2e2925]/80 hover:bg-[#3d3630] text-[#eae1da] hover:text-[#ffc174] border border-[#534434]/50 transition-all active:scale-95 text-[10.5px] cursor-pointer"
        >
          <svg
            className="w-3.5 h-3.5 text-[#f59e0b]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Dock / Minimize Window Icon */}
            <path d="M8 3v3a2 2 0 0 1-2 2H3" />
            <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
            <path d="M3 16h3a2 2 0 0 1 2 2v3" />
            <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
          </svg>
          <span className="font-medium">Dock Player</span>
        </button>
      </div>

      {/* ── 3. MIDDLE: Focal Album Cover Artwork ── */}
      <div className="relative z-10 flex flex-col items-center my-auto py-2">
        <div
          onClick={togglePlay}
          role="button"
          tabIndex={0}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="relative w-28 h-28 xs:w-32 xs:h-32 rounded-2xl overflow-hidden shadow-[0_12px_28px_rgba(0,0,0,0.75)] border border-[#534434]/60 bg-[#241f1b] group/art cursor-pointer focus:outline-none"
        >
          <img
            src={currentTrack.cover || currentTrack.artwork || '/assets/room-desktop.webp'}
            alt={`${currentTrack.title} artwork`}
            className="w-full h-full object-cover group-hover/art:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
            }}
          />
          <div className="absolute inset-0 bg-black/25 flex items-center justify-center pointer-events-none">
            <span
              className={`w-3 h-3 rounded-full bg-[#f59e0b] ring-4 ring-[#f59e0b]/40 ${
                isPlaying ? 'animate-pulse' : ''
              }`}
            />
          </div>
        </div>

        {/* ── 4. SONG METADATA: Title, Movie • Year, Artist ── */}
        <div className="w-full text-center mt-3 px-2">
          <h3 className="text-sm xs:text-base font-semibold text-[#eae1da] truncate tracking-tight">
            {currentTrack.title}
          </h3>
          {currentTrack.movie && (
            <p className="text-xs text-[#f59e0b]/90 font-medium truncate mt-0.5">
              {currentTrack.movie}
              {currentTrack.year ? ` • ${currentTrack.year}` : ''}
            </p>
          )}
          <p className="text-[11px] text-[#d8c3ad]/65 truncate mt-0.5">
            {currentTrack.artist}
          </p>
        </div>
      </div>

      {/* ── 5. LOWER REGION: Timeline Scrubber + Controls ── */}
      <div className="relative z-10 flex flex-col gap-2 pt-1 border-t border-[#534434]/30">
        {/* Scrubber Track */}
        <div className="flex flex-col gap-1 select-none">
          <div
            ref={progressBarRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            className="relative h-3 w-full flex items-center cursor-pointer group/bar touch-none select-none"
            role="slider"
            aria-label="Track progress"
            aria-valuemin={0}
            aria-valuemax={duration || 100}
            aria-valuenow={Math.round(currentTime)}
            tabIndex={0}
          >
            <div className="w-full h-1.5 rounded-full bg-[#39342f]/80 overflow-hidden relative transition-all duration-150">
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
                width: isDraggingProgress ? '8px' : '6px',
                height: isDraggingProgress ? '8px' : '6px',
                backgroundColor: '#FAF7F2',
                boxShadow: '0 0 4px rgba(0, 0, 0, 0.6), 0 0 4px rgba(245, 158, 11, 0.5)',
                transform: 'translate(-50%, -50%)',
              }}
            />
          </div>

          <div className="flex justify-between items-center px-0.5 text-[9.5px] font-mono text-[#a08e7a] tabular-nums">
            <span>{formatTime(currentTime)}</span>
            <span className="inline-flex items-center gap-1 font-medium">
              <span className="text-[#ffc174] font-semibold">#{permanentNumber}</span>
              <span className="text-[#534434] select-none">·</span>
              <span className="text-[#a08e7a]">{currentQueuePos}/{currentQueueTotal}</span>
            </span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Playback Controls Row */}
        <div className="flex items-center justify-between pt-1 px-1">
          {/* Volume Button + Popover */}
          <div
            ref={volumeContainerRef}
            className="relative flex items-center"
            onMouseEnter={() => setShowVolumePopover(true)}
            onMouseLeave={() => setShowVolumePopover(false)}
          >
            <button
              onClick={toggleMute}
              aria-label={isMuted || effectiveVolume === 0 ? 'Unmute' : 'Mute'}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer"
            >
              <span className="w-[18px] h-[18px] flex items-center justify-center pointer-events-none">
                <VolumeLottie isMuted={isMuted || effectiveVolume === 0} size={18} />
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
                  className="absolute bottom-full mb-2 left-0 p-2 rounded-xl flex flex-col items-center select-none shadow-[0_12px_32px_rgba(0,0,0,0.85)] z-50 bg-[#17130f]/95 border border-[#534434]/60 backdrop-blur-xl"
                >
                  <span className="text-[8px] font-mono text-[#a08e7a] mb-1.5 tabular-nums">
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

          {/* Previous Track */}
          <button
            onClick={handlePrevClick}
            aria-label="Previous track"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer"
          >
            <span className="w-[18px] h-[18px] flex items-center justify-center pointer-events-none">
              <ArrowLottie direction="prev" triggerKey={prevTrigger} size={18} />
            </span>
          </button>

          {/* Play / Pause Centerpiece Halo */}
          <button
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-11 h-11 rounded-full bg-[#f59e0b]/20 hover:bg-[#f59e0b]/35 border border-[#f59e0b]/45 flex items-center justify-center text-[#ffc174] active:scale-90 transition-all duration-150 shadow-[0_0_16px_rgba(245,158,11,0.35)] focus:outline-none cursor-pointer"
          >
            <span className="w-[20px] h-[20px] flex items-center justify-center pointer-events-none">
              <PlayPauseMorph isPlaying={isPlaying} size={20} />
            </span>
          </button>

          {/* Next Track */}
          <button
            onClick={handleNextClick}
            aria-label="Next track"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer"
          >
            <span className="w-[18px] h-[18px] flex items-center justify-center pointer-events-none">
              <ArrowLottie direction="next" triggerKey={nextTrigger} size={18} />
            </span>
          </button>

          {/* Return to Normal Player Action */}
          <button
            onClick={closeFloatingPlayer}
            aria-label="Dock back to main player"
            title="Dock back to main player"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#f59e0b] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="4 14 10 14 10 20" />
              <polyline points="20 10 14 10 14 4" />
              <line x1="14" y1="10" x2="21" y2="3" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
          </button>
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
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      aria-label="Floating Music Player"
      className="hidden md:block fixed bottom-6 right-6 z-[9999] pointer-events-auto"
    >
      {playerContent}
    </motion.aside>
  );
};
