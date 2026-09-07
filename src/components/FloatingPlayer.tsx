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

export type DockLayoutTier = 1 | 2 | 3 | 4 | 5 | 6 | 0;

export function getDockLayoutTier(width: number): DockLayoutTier {
  if (width >= 1440) return 1; // Tier 1: Large Desktop (1440px+)
  if (width >= 1200) return 2; // Tier 2: Compact Desktop (1200px – 1439px)
  if (width >= 900) return 3;  // Tier 3: Small Desktop (900px – 1199px)
  if (width >= 700) return 4;  // Tier 4: Small / Tablet Dock (700px – 899px)
  if (width >= 500) return 5;  // Tier 5: Very Small Dock (500px – 699px)
  if (width >= 360) return 6;  // Tier 6: Extremely Small Supported Dock (360px – 499px)
  return 0;                    // Below 360px: Auto-dock back to mobile player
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

  // Measure window width for deterministic tier classification
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1920
  );

  useEffect(() => {
    const handleResize = () => {
      setViewportWidth(window.innerWidth);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Compute Layout Tier (1 to 6, or 0 if < 360px)
  const tier = getDockLayoutTier(viewportWidth);

  // Permanent canonical library number (e.g. 42 -> "042")
  const permanentNumber = currentTrack?.order != null
    ? String(currentTrack.order).padStart(3, '0')
    : String((currentTrackIndex ?? 0) + 1).padStart(3, '0');
  const currentQueuePos = queuePosition || (currentTrackIndex + 1);
  const currentQueueTotal = queueTotal || totalTracks;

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

  // Hide if not floating, no track, or viewport is below minimum supported width (< 360px)
  if (!isFloating || tier === 0 || !currentTrack) return null;

  // Subtitle text (Movie + Year, or Artist)
  const subtitle = currentTrack.movie
    ? `${currentTrack.movie}${currentTrack.year ? ` • ${currentTrack.year}` : ''}`
    : currentTrack.artist;

  // ── Sub-component: Cover Art ──
  const renderCover = (sizeClass: string, imgSizeClass: string = 'w-full h-full') => (
    <div
      onClick={togglePlay}
      role="button"
      tabIndex={0}
      aria-label={isPlaying ? 'Pause' : 'Play'}
      className={`relative ${sizeClass} rounded-xl overflow-hidden border border-[#534434]/50 bg-[#241f1b] shadow-inner shrink-0 group/art cursor-pointer focus:outline-none z-10`}
    >
      <img
        src={currentTrack.cover || currentTrack.artwork || '/assets/room-desktop.webp'}
        alt={`${currentTrack.title} cover`}
        className={`${imgSizeClass} object-cover group-hover/art:scale-105 transition-transform duration-300`}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
        }}
      />
      <div className="absolute inset-0 bg-black/25 flex items-center justify-center pointer-events-none">
        <span
          className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#f59e0b] ring-2 ring-[#f59e0b]/40 ${
            isPlaying ? 'animate-pulse' : ''
          }`}
        />
      </div>
    </div>
  );

  // ── Sub-component: Metadata (Title & Movie/Artist) ──
  const renderMeta = (maxWClass: string, titleSizeClass = 'text-xs', subSizeClass = 'text-[9.5px]') => (
    <div className={`min-w-0 overflow-hidden flex flex-col justify-center shrink pr-1 z-10 ${maxWClass}`}>
      <MarqueeTitle
        title={currentTrack.title}
        className={`${titleSizeClass} font-semibold text-[#eae1da] tracking-tight leading-tight block truncate`}
      />
      <span className={`${subSizeClass} text-[#f59e0b]/90 truncate font-medium leading-tight block mt-0.5`}>
        {subtitle}
      </span>
    </div>
  );

  // ── Sub-component: Library Badge ──
  const renderBadge = (compact = false) => (
    <span
      className={`inline-flex items-center gap-1 font-mono tracking-wider text-[#a08e7a] select-none ${
        compact ? 'text-[8.5px]' : 'text-[9.5px]'
      }`}
    >
      <span className="text-[#ffc174] font-semibold">#{permanentNumber}</span>
      <span className="text-[#534434]">·</span>
      <span>
        {currentQueuePos}/{currentQueueTotal}
      </span>
    </span>
  );

  // ── Sub-component: Progress Bar ──
  const renderProgressBar = () => (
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
  );

  // ── Sub-component: Individual Action Buttons ──
  const renderPrevBtn = (size = 28, iconSize = 15) => (
    <button
      key="prev-btn"
      onClick={handlePrevClick}
      aria-label="Previous track"
      style={{ width: `${size}px`, height: `${size}px` }}
      className="rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer shrink-0"
    >
      <ArrowLottie direction="prev" triggerKey={prevTrigger} size={iconSize} />
    </button>
  );

  const renderPlayBtn = (size = 36, iconSize = 16, halo = true) => (
    <button
      key="play-btn"
      onClick={togglePlay}
      aria-label={isPlaying ? 'Pause' : 'Play'}
      style={{ width: `${size}px`, height: `${size}px` }}
      className={`rounded-full ${
        halo
          ? 'bg-[#f59e0b]/20 hover:bg-[#f59e0b]/35 border border-[#f59e0b]/45 text-[#ffc174] shadow-[0_0_12px_rgba(245,158,11,0.28)]'
          : 'bg-[#f59e0b]/25 hover:bg-[#f59e0b]/40 border border-[#f59e0b]/50 text-[#ffc174]'
      } flex items-center justify-center active:scale-90 transition-all focus:outline-none cursor-pointer shrink-0`}
    >
      <PlayPauseMorph isPlaying={isPlaying} size={iconSize} />
    </button>
  );

  const renderNextBtn = (size = 28, iconSize = 15) => (
    <button
      key="next-btn"
      onClick={handleNextClick}
      aria-label="Next track"
      style={{ width: `${size}px`, height: `${size}px` }}
      className="rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer shrink-0"
    >
      <ArrowLottie direction="next" triggerKey={nextTrigger} size={iconSize} />
    </button>
  );

  const renderVolumeBtn = (size = 28, iconSize = 16) => (
    <div
      key="vol-container"
      ref={volumeContainerRef}
      className="relative flex items-center shrink-0"
      onMouseEnter={() => setShowVolumePopover(true)}
      onMouseLeave={() => setShowVolumePopover(false)}
    >
      <button
        onClick={toggleMute}
        aria-label={isMuted || effectiveVolume === 0 ? 'Unmute' : 'Mute'}
        style={{ width: `${size}px`, height: `${size}px` }}
        className="rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer shrink-0"
      >
        <VolumeLottie isMuted={isMuted || effectiveVolume === 0} size={iconSize} />
      </button>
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
  );

  const renderDockBtn = (size = 28, iconSize = 16) => (
    <button
      key="dock-btn"
      onClick={closeFloatingPlayer}
      aria-label="Dock back to main player"
      title="Dock back to main player"
      style={{ width: `${size}px`, height: `${size}px` }}
      className="rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#f59e0b] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none cursor-pointer shrink-0"
    >
      <svg
        style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
        className="text-[#f59e0b]"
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
  );

  // ── Render Tier Specific Layouts ──
  let tierContent: React.ReactNode = null;
  let containerDimensions = 'w-[720px] max-w-[calc(100vw-3rem)] h-[72px]';

  if (tier === 1) {
    // ══════════════════════════════════════════════════
    // LAYOUT 1 — LARGE DESKTOP (1440px+)
    // Structure: [Cover] [Info] [Scrubber] [Badge] | [Controls]
    // ══════════════════════════════════════════════════
    containerDimensions = 'w-[720px] max-w-[calc(100vw-3rem)] h-[72px]';
    tierContent = (
      <div className="flex items-center gap-3 w-full h-full">
        {renderCover('w-12 h-12')}
        {renderMeta('max-w-[190px]', 'text-sm font-semibold', 'text-[10px]')}
        <div className="flex-1 min-w-[180px] max-w-[280px] flex flex-col justify-center gap-1">
          {renderProgressBar()}
          <div className="flex items-center justify-between text-[9.5px] font-mono text-[#a08e7a]">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
        {renderBadge(false)}
        <div className="h-5 w-[1px] bg-[#534434]/40 mx-0.5 shrink-0" />
        <div className="flex items-center gap-1.5 shrink-0">
          {renderPrevBtn(32, 16)}
          {renderPlayBtn(38, 17, true)}
          {renderNextBtn(32, 16)}
          {renderVolumeBtn(32, 17)}
          {renderDockBtn(32, 17)}
        </div>
      </div>
    );
  } else if (tier === 2) {
    // ══════════════════════════════════════════════════
    // LAYOUT 2 — COMPACT DESKTOP (1200px – 1439px)
    // Structure: [Cover] [Info] [Scrubber + Grouped Time/Badge] | [Controls]
    // ══════════════════════════════════════════════════
    containerDimensions = 'w-[580px] max-w-[calc(100vw-3rem)] h-[70px]';
    tierContent = (
      <div className="flex items-center gap-2.5 w-full h-full">
        {renderCover('w-11 h-11')}
        {renderMeta('max-w-[140px]', 'text-xs font-semibold', 'text-[9.5px]')}
        <div className="w-36 flex-shrink flex flex-col justify-center gap-1">
          {renderProgressBar()}
          <div className="flex items-center justify-between text-[9px] font-mono text-[#a08e7a]">
            <span>
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
            {renderBadge(true)}
          </div>
        </div>
        <div className="h-5 w-[1px] bg-[#534434]/40 mx-0.5 shrink-0" />
        <div className="flex items-center gap-1 shrink-0">
          {renderPrevBtn(28, 14)}
          {renderPlayBtn(34, 15, true)}
          {renderNextBtn(28, 14)}
          {renderVolumeBtn(28, 15)}
          {renderDockBtn(28, 15)}
        </div>
      </div>
    );
  } else if (tier === 3) {
    // ══════════════════════════════════════════════════
    // LAYOUT 3 — SMALL DESKTOP (900px – 1199px)
    // Structure: Compact 2-row player
    // Row 1: Cover + Title/Artist + Controls
    // Row 2: Full-width Scrubber + Timestamps + Badge
    // ══════════════════════════════════════════════════
    containerDimensions = 'w-[460px] max-w-[calc(100vw-2.5rem)] h-[92px]';
    tierContent = (
      <div className="flex flex-col justify-between w-full h-full">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {renderCover('w-11 h-11')}
            {renderMeta('max-w-[180px]', 'text-xs font-semibold', 'text-[9.5px]')}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {renderPrevBtn(28, 14)}
            {renderPlayBtn(34, 15, true)}
            {renderNextBtn(28, 14)}
            {renderVolumeBtn(28, 15)}
            {renderDockBtn(28, 15)}
          </div>
        </div>
        <div className="w-full flex flex-col gap-1 pt-1 border-t border-[#534434]/35">
          {renderProgressBar()}
          <div className="flex items-center justify-between text-[9px] font-mono text-[#a08e7a]">
            <span>{formatTime(currentTime)}</span>
            {renderBadge(false)}
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>
    );
  } else if (tier === 4) {
    // ══════════════════════════════════════════════════
    // LAYOUT 4 — SMALL / TABLET-SIZED DOCK (700px – 899px)
    // Structure: High-density 2-row layout
    // Row 1: Cover + Title/Artist + Controls
    // Row 2: Scrubber + Timestamps + Badge
    // ══════════════════════════════════════════════════
    containerDimensions = 'w-[410px] max-w-[calc(100vw-2rem)] h-[96px]';
    tierContent = (
      <div className="flex flex-col justify-between w-full h-full">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {renderCover('w-10 h-10')}
            {renderMeta('max-w-[145px]', 'text-xs font-semibold', 'text-[9px]')}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {renderPrevBtn(27, 14)}
            {renderPlayBtn(32, 15, true)}
            {renderNextBtn(27, 14)}
            {renderVolumeBtn(27, 15)}
            {renderDockBtn(27, 15)}
          </div>
        </div>
        <div className="w-full flex flex-col gap-1 pt-1 border-t border-[#534434]/35">
          {renderProgressBar()}
          <div className="flex items-center justify-between text-[9px] font-mono text-[#a08e7a]">
            <span>{formatTime(currentTime)}</span>
            {renderBadge(true)}
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>
    );
  } else if (tier === 5) {
    // ══════════════════════════════════════════════════
    // LAYOUT 5 — VERY SMALL DOCK (500px – 699px)
    // CORE REQUIREMENT: COVER ON LEFT + CONTROLS BESIDE ON RIGHT
    // ══════════════════════════════════════════════════
    containerDimensions = 'w-[440px] max-w-[calc(100vw-2rem)] h-[118px]';
    tierContent = (
      <div className="flex flex-col justify-between w-full h-full">
        {/* Upper: Cover on Left, Meta & Controls beside it on the right */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {renderCover('w-16 h-16')}
          <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-0.5">
            <div className="flex items-center justify-between gap-2 min-w-0">
              {renderMeta('max-w-[160px]', 'text-xs font-bold', 'text-[10px]')}
              <div className="flex items-center gap-1 shrink-0">
                {renderPrevBtn(27, 14)}
                {renderPlayBtn(32, 15, true)}
                {renderNextBtn(27, 14)}
                {renderVolumeBtn(27, 15)}
                {renderDockBtn(27, 15)}
              </div>
            </div>
            <div className="flex items-center justify-start mt-0.5">
              {renderBadge(false)}
            </div>
          </div>
        </div>
        {/* Lower: Full-width Scrubber */}
        <div className="w-full flex flex-col gap-1 pt-1 border-t border-[#534434]/35">
          {renderProgressBar()}
          <div className="flex items-center justify-between text-[9px] font-mono text-[#a08e7a]">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>
    );
  } else if (tier === 6) {
    // ══════════════════════════════════════════════════
    // LAYOUT 6 — EXTREMELY SMALL SUPPORTED DOCK (360px – 499px)
    // CORE REQUIREMENT: COVER ON LEFT, COMPACT CONTROLS BESIDE COVER
    // Sub-row 1: Title + Prev/Play
    // Sub-row 2: Artist + Next/Vol/Dock
    // Sub-row 3: Badge #859 · 9/204
    // Lower: Full-width Scrubber with timestamps
    // ══════════════════════════════════════════════════
    containerDimensions = 'w-[360px] max-w-[calc(100vw-1.5rem)] h-[118px]';
    tierContent = (
      <div className="flex flex-col justify-between w-full h-full">
        {/* Upper: Cover on left, 2-row beside controls on right */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {renderCover('w-[54px] h-[54px]')}
          <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-0.5">
            {/* Sub-row 1: Title on left, Prev & Play on right */}
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <div className="min-w-0 max-w-[155px]">
                <MarqueeTitle
                  title={currentTrack.title}
                  className="text-[11.5px] font-semibold text-[#eae1da] tracking-tight truncate block"
                />
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {renderPrevBtn(25, 13)}
                {renderPlayBtn(29, 14, false)}
              </div>
            </div>

            {/* Sub-row 2: Artist on left, Next, Volume, Dock on right */}
            <div className="flex items-center justify-between gap-1.5 min-w-0 mt-0.5">
              <span className="text-[9.5px] text-[#f59e0b]/90 truncate font-medium max-w-[125px] block">
                {subtitle}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                {renderNextBtn(25, 13)}
                {renderVolumeBtn(25, 14)}
                {renderDockBtn(25, 14)}
              </div>
            </div>

            {/* Sub-row 3: Permanent Badge */}
            <div className="flex items-center justify-start mt-0.5">
              {renderBadge(true)}
            </div>
          </div>
        </div>

        {/* Lower: Full-width Scrubber */}
        <div className="w-full flex flex-col gap-0.5 pt-1 border-t border-[#534434]/35">
          {renderProgressBar()}
          <div className="flex items-center justify-between text-[8.5px] font-mono text-[#a08e7a]">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>
    );
  }

  const playerContent = (
    <div
      className={`group relative select-none font-sans bg-[#110e0a]/92 backdrop-blur-2xl border border-[#f59e0b]/25 hover:border-[#f59e0b]/40 shadow-[0_20px_50px_rgba(0,0,0,0.85)] rounded-2xl sm:rounded-3xl p-2.5 sm:p-3 overflow-hidden
        ${floatingMode === 'native' ? 'w-full h-full min-h-[100px]' : containerDimensions}
      `}
      style={{
        color: '#eae1da',
      }}
    >
      {/* Ambient background glow: subtle cover blur */}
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

      {/* Main Tier Layout */}
      <div className="relative z-10 w-full h-full">
        {tierContent}
      </div>
    </div>
  );

  // If native PiP window is open, portal directly to the native OS window's document body
  if (floatingMode === 'native' && pipWindow) {
    return createPortal(playerContent, pipWindow.document.body);
  }

  // Positioning classes based on tier
  const positionClass =
    tier === 6
      ? 'bottom-3 right-3'
      : tier <= 4
      ? 'bottom-4 right-4 sm:bottom-6 sm:right-6'
      : 'bottom-4 right-4 sm:bottom-6 sm:right-6';

  // In-browser floating overlay widget pinned to viewport corner
  return (
    <motion.aside
      initial={{ opacity: 0, scale: 0.95, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 16 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      aria-label="Bachelor Baithak Dock Player"
      className={`fixed ${positionClass} z-[9999] pointer-events-auto select-none`}
    >
      {playerContent}
    </motion.aside>
  );
};
