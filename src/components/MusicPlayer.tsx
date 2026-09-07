import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAudio } from '../contexts/AudioPlayerContext';
import { PlayPauseMorph } from './ui/PlayPauseMorph';
import { VolumeLottie } from './ui/VolumeLottie';
import { ArrowLottie } from './ui/ArrowLottie';
import { ListMusic } from 'lucide-react';

// ─── Format Time (mm:ss) ───
function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// ─── Marquee Title Component ───
const MarqueeTitle: React.FC<{ title: string; className?: string }> = ({ title, className }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflows, setOverflows] = useState(false);
  const [distance, setDistance] = useState(0);

  useEffect(() => {
    const checkOverflow = () => {
      if (containerRef.current && textRef.current) {
        const diff = textRef.current.scrollWidth - containerRef.current.clientWidth;
        if (diff > 2) {
          setOverflows(true);
          setDistance(diff);
        } else {
          setOverflows(false);
          setDistance(0);
        }
      }
    };

    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [title]);

  return (
    <div
      ref={containerRef}
      className="overflow-hidden whitespace-nowrap relative w-full"
      style={
        overflows
          ? {
              maskImage: 'linear-gradient(to right, black 0%, black 85%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to right, black 0%, black 85%, transparent 100%)',
            }
          : undefined
      }
    >
      {overflows ? (
        <motion.span
          ref={textRef}
          className={`inline-block ${className}`}
          animate={{
            x: [0, 0, -distance - 6, -distance - 6, 0],
          }}
          transition={{
            duration: Math.max(8, distance * 0.14),
            times: [0, 0.22, 0.68, 0.86, 1],
            ease: 'easeInOut',
            repeat: Infinity,
            repeatDelay: 1.8,
          }}
        >
          {title}
        </motion.span>
      ) : (
        <span ref={textRef} className={`inline-block truncate ${className}`}>
          {title}
        </span>
      )}
    </div>
  );
};

interface MusicPlayerProps {
  isPlaylistOpen?: boolean;
  onOpenPlaylist?: () => void;
}

// ─── MusicPlayer ───
export const MusicPlayer: React.FC<MusicPlayerProps> = ({
  isPlaylistOpen = false,
  onOpenPlaylist,
}) => {
  const {
    currentTrack,
    currentTrackIndex,
    totalTracks,
    queuePosition,
    queueTotal,
    queueContext,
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
    toggleFloatingPlayer,
  } = useAudio();

  const [showVolumePopover, setShowVolumePopover] = useState(false);
  const volumeContainerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const [isDraggingProgress, setIsDraggingProgress] = useState(false);

  // Trigger counters for one-shot click animations
  const [prevTrigger, setPrevTrigger] = useState(0);
  const [nextTrigger, setNextTrigger] = useState(0);

  const effectiveVolume = isMuted ? 0 : volume;
  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  // Permanent canonical library number (e.g. 42 -> "042")
  const permanentNumber = currentTrack?.order != null
    ? String(currentTrack.order).padStart(3, '0')
    : String((currentTrackIndex ?? 0) + 1).padStart(3, '0');
  const currentQueuePos = queuePosition || (currentTrackIndex + 1);
  const currentQueueTotal = queueTotal || totalTracks;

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

  // ─── 1. Previous Click (Play pulse once on click, no hover animation) ───
  const handlePrevClick = () => {
    prevTrack();
    setPrevTrigger((c) => c + 1);
  };

  // ─── 2. Next Click (Play rotated pulse once on click, no hover animation) ───
  const handleNextClick = () => {
    nextTrack();
    setNextTrigger((c) => c + 1);
  };

  // ─── 3. Play / Pause Transition ───
  const handlePlayToggle = () => {
    togglePlay();
  };

  // ─── 4. Volume / Mute Transition ───
  const handleVolumeClick = () => {
    toggleMute();
  };

  return (
    <div className="w-full flex justify-center items-center pointer-events-auto">
      {/* 
        ── THE BACHELOR BAITHAK ULTRA-WIDE CINEMATIC MUSIC STRIP ──
        Refined per Stitch design: rounded-3xl, max-w-4xl, deep smoked glass surface,
        mini vinyl/album thumbnail, Baithak FM badge, timeline below track info only,
        and click-only deterministic frame Lottie micro-interactions.
      */}
      <div
        className="group relative w-full max-w-[min(94vw,1260px)] bg-[#110e0a]/80 backdrop-blur-2xl border border-[#f59e0b]/20 hover:border-[#f59e0b]/35 shadow-[0_20px_45px_rgba(0,0,0,0.85)] rounded-2xl sm:rounded-3xl px-3 xs:px-3.5 sm:px-4 md:px-5 lg:px-6 py-2 sm:py-3.5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 xs:gap-x-2.5 sm:gap-x-3.5 md:gap-x-4 lg:gap-x-5 gap-y-1 sm:gap-y-0.5 transition-all duration-300 select-none"
      >
        {/* ── 1. MINI VINYL ART (Row 1 Col 1 on mobile, spans 2 rows on desktop) ── */}
        <div
          onClick={handlePlayToggle}
          role="button"
          tabIndex={0}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="col-start-1 row-start-1 sm:row-span-2 sm:self-center relative w-9 h-9 xs:w-10 xs:h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-lg overflow-hidden shrink-0 border border-[#534434]/40 shadow-inner bg-[#2e2925] group/art cursor-pointer focus:outline-none"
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
            <span className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#f59e0b] ring-2 ring-[#f59e0b]/40 ${isPlaying ? 'animate-pulse' : ''}`} />
          </div>
        </div>

        {/* ── 2. TRACK INFORMATION (Row 1 Col 2 on mobile & desktop) ── */}
        <div className="col-start-2 row-start-1 min-w-0 overflow-hidden sm:self-end pr-1 sm:pr-0">
          {/* Mobile Metadata: Title on top, Artist / Movie below */}
          <div className="flex sm:hidden flex-col min-w-0 justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentTrack.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="min-w-0 overflow-hidden"
              >
                <MarqueeTitle
                  title={currentTrack.title}
                  className="text-xs font-sans font-semibold text-[#eae1da] tracking-tight leading-tight block truncate"
                />
              </motion.div>
            </AnimatePresence>
            <span className="text-[9.5px] text-[#a08e7a] truncate block font-sans leading-tight mt-0.5">
              {currentTrack.artist || currentTrack.movie || ''}
            </span>
          </div>

          {/* Desktop Metadata: Title, Movie • Year, Artist, Floating Player Badge inline */}
          <div className="hidden sm:flex items-baseline gap-1.5 sm:gap-2 min-w-0 max-w-full overflow-hidden">
            {/* 1. Title (Strongest) */}
            <div className="min-w-0 max-w-[140px] sm:max-w-[180px] md:max-w-[220px] lg:max-w-[300px] xl:max-w-[340px] shrink">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentTrack.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <MarqueeTitle
                    title={currentTrack.title}
                    className="text-xs sm:text-sm md:text-[15px] font-sans font-semibold text-[#eae1da] tracking-tight leading-tight block"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* 2. Movie/Album • Year (Secondary) */}
            {currentTrack.movie && (
              <span className="inline-flex items-center text-[9.5px] sm:text-[11.5px] text-[#f59e0b]/85 truncate font-sans font-medium leading-tight shrink min-w-0 max-w-[100px] sm:max-w-[130px] md:max-w-[180px] lg:max-w-[260px] xl:max-w-[300px]">
                {currentTrack.movie}{currentTrack.year ? ` • ${currentTrack.year}` : ''}
              </span>
            )}

            {/* Dot Separator */}
            {currentTrack.movie && currentTrack.artist && (
              <span className="hidden sm:inline text-[9px] text-[#534434] select-none shrink-0">•</span>
            )}

            {/* 3. Artist (Tertiary) */}
            <span className="hidden sm:inline-block text-[9px] sm:text-[11px] text-[#d8c3ad]/60 truncate font-sans leading-tight shrink">
              {currentTrack.artist}
            </span>

            {/* Ganesh Puja Devotional Badge */}
            {currentTrack.isGaneshPuja && (
              <span className="inline-flex items-center gap-1 text-[8.5px] text-[#fdba74] bg-[#f97316]/20 px-1.5 py-0.5 rounded-full border border-[#f97316]/35 font-medium select-none shrink-0 shadow-[0_0_8px_rgba(249,115,22,0.2)]">
                🪔 Ganesh Puja
              </span>
            )}

            {/* Floating Player Active Badge */}
            {isFloating && (
              <span className="hidden md:inline-flex items-center gap-1 text-[8.5px] text-[#f59e0b] bg-[#f59e0b]/15 px-1.5 py-0.5 rounded-full border border-[#f59e0b]/30 font-medium select-none ml-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b] animate-pulse" />
                Floating Mini-Player
              </span>
            )}
          </div>
        </div>

        {/* ── 3. RIGHT REGION: CLICK-ONLY CONTROLS (Row 1 Col 3 on mobile, spans 2 rows on desktop) ── */}
        <div className="col-start-3 row-start-1 sm:row-span-2 sm:self-center justify-self-end flex items-center gap-1 xs:gap-1.5 sm:gap-2 md:gap-2.5 lg:gap-3 flex-shrink-0">
          {/* 1. Previous Track (left arrow.json, click only, no hover animation) */}
          <button
            onClick={handlePrevClick}
            aria-label="Previous track"
            className="w-7 h-7 xs:w-8 xs:h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none flex-shrink-0 cursor-pointer"
          >
            <span className="icon-box w-[15px] h-[15px] sm:w-[18px] sm:h-[18px] flex items-center justify-center flex-shrink-0 pointer-events-none">
              <ArrowLottie direction="prev" triggerKey={prevTrigger} size={16} />
            </span>
          </button>

          {/* 2. Play / Pause Centerpiece Halo (system-outline-3096-pause-morph-play.json) */}
          <button
            onClick={handlePlayToggle}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-8 h-8 xs:w-9 xs:h-9 sm:w-10 sm:h-10 rounded-full bg-[#f59e0b]/20 hover:bg-[#f59e0b]/35 border border-[#f59e0b]/40 flex items-center justify-center text-[#ffc174] active:scale-90 transition-all duration-150 shadow-[0_0_12px_rgba(245,158,11,0.25)] sm:shadow-[0_0_14px_rgba(245,158,11,0.3)] focus:outline-none flex-shrink-0 cursor-pointer"
          >
            <span className="icon-box w-[15px] h-[15px] sm:w-[18px] sm:h-[18px] flex items-center justify-center flex-shrink-0 pointer-events-none">
              <PlayPauseMorph isPlaying={isPlaying} size={16} />
            </span>
          </button>

          {/* 3. Next Track (left arrow.json reused + rotated 180deg via CSS) */}
          <button
            onClick={handleNextClick}
            aria-label="Next track"
            className="w-7 h-7 xs:w-8 xs:h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none flex-shrink-0 cursor-pointer"
          >
            <span className="icon-box w-[15px] h-[15px] sm:w-[18px] sm:h-[18px] flex items-center justify-center flex-shrink-0 pointer-events-none">
              <ArrowLottie direction="next" triggerKey={nextTrigger} size={16} />
            </span>
          </button>

          {/* Divider between navigation and volume per Stitch (Desktop only) */}
          <div className="h-4 w-[1px] bg-[#534434]/40 mx-0.5 sm:mx-1 hidden sm:block" />

          {/* 4. Volume Control (Volume OnOff.json + vertical popover) */}
          <div
            ref={volumeContainerRef}
            className="relative flex items-center"
            onMouseEnter={() => setShowVolumePopover(true)}
            onMouseLeave={() => setShowVolumePopover(false)}
          >
            <button
              onClick={handleVolumeClick}
              aria-label={isMuted || effectiveVolume === 0 ? 'Unmute' : 'Mute'}
              className={`w-7 h-7 xs:w-8 xs:h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 transition-all active:scale-90 focus:outline-none flex-shrink-0 cursor-pointer ${
                effectiveVolume === 0 || isMuted
                  ? 'opacity-50 hover:opacity-80'
                  : 'opacity-90 hover:opacity-100'
              }`}
            >
              <span className="icon-box w-[15px] h-[15px] sm:w-[18px] sm:h-[18px] flex items-center justify-center flex-shrink-0 pointer-events-none">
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
                  className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 bg-[#1a1614]/95 backdrop-blur-xl border border-[#534434]/50 rounded-2xl py-3 px-2 shadow-2xl flex flex-col items-center gap-2 z-50 pointer-events-auto"
                >
                  <span className="text-[10px] font-mono text-[#a08e7a] tabular-nums select-none">
                    {Math.round(effectiveVolume * 100)}%
                  </span>
                  <div className="h-24 flex items-center justify-center">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={effectiveVolume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      aria-label="Volume slider"
                      className="w-20 h-1 appearance-none cursor-pointer rounded-full -rotate-90 origin-center"
                      style={{
                        background: `linear-gradient(to right, #F59E0B 0%, #F59E0B ${effectiveVolume * 100}%, rgba(255,255,255,0.15) ${effectiveVolume * 100}%, rgba(255,255,255,0.15) 100%)`,
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Divider between volume and floating player (Desktop only) */}
          <div className="h-4 w-[1px] bg-[#534434]/40 mx-0.5 sm:mx-1 hidden md:block" />

          {/* 5. Floating Player Detach / Dock Button (Desktop only) */}
          <button
            onClick={toggleFloatingPlayer}
            aria-label={isFloating ? "Dock Player" : "Floating Player"}
            title={isFloating ? "Dock back to main player" : "Floating Player (Detach mini window)"}
            className={`w-7 h-7 xs:w-8 xs:h-8 rounded-full hidden md:flex items-center justify-center transition-all active:scale-90 focus:outline-none flex-shrink-0 cursor-pointer ${
              isFloating
                ? 'bg-[#f59e0b]/25 text-[#ffc174] border border-[#f59e0b]/50 shadow-[0_0_10px_rgba(245,158,11,0.35)]'
                : 'text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70'
            }`}
          >
            <svg
              className="w-4 h-4 pointer-events-none"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="4" width="20" height="16" rx="3" />
              <rect
                x="12"
                y="11"
                width="7"
                height="6"
                rx="1.5"
                fill="currentColor"
                fillOpacity={isFloating ? 0.6 : 0.2}
              />
            </svg>
          </button>

          {/* Divider before Playlist button (Desktop only) */}
          <div className="h-4 w-[1px] bg-[#534434]/40 mx-0.5 sm:mx-1 hidden sm:block" />

          {/* 6. Playlist Library Button */}
          <button
            onClick={onOpenPlaylist}
            aria-label={isPlaylistOpen ? 'Close playlist library' : 'Open playlist library'}
            title={`Playlist Library (${totalTracks} songs)`}
            className={`w-7 h-7 xs:w-8 xs:h-8 rounded-full flex items-center justify-center transition-all active:scale-90 focus:outline-none flex-shrink-0 cursor-pointer ${
              isPlaylistOpen
                ? 'bg-[#f59e0b]/25 text-[#ffc174] border border-[#f59e0b]/50 shadow-[0_0_10px_rgba(245,158,11,0.35)]'
                : 'text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5 sm:w-4 sm:h-4 pointer-events-none" />
          </button>
        </div>

        {/* ── 4. TIMELINE & SCRUBBER (Row 2 spanning Col 1-3 on mobile, Row 2 Col 2 on desktop) ── */}
        <div className="col-span-3 sm:col-span-1 col-start-1 sm:col-start-2 row-start-2 w-full sm:w-auto min-w-0 flex items-center gap-1.5 xs:gap-2 sm:gap-2.5 sm:mt-1 select-none sm:self-start overflow-hidden">
          {/* Elapsed Time */}
          <span
            className="font-mono text-[9px] sm:text-[10px] text-[#a08e7a] tracking-wider whitespace-nowrap tabular-nums flex-shrink-0 order-1 sm:order-2"
            id="time-display"
          >
            {formatTime(currentTime)}
          </span>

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
            className="relative h-4 sm:h-3 flex-1 min-w-0 sm:flex-initial sm:w-36 md:w-40 lg:w-64 xl:w-72 flex items-center cursor-pointer group/bar touch-none select-none order-2 sm:order-1"
            role="slider"
            aria-label="Track progress"
            aria-valuemin={0}
            aria-valuemax={duration || 100}
            aria-valuenow={Math.round(currentTime)}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                e.stopPropagation();
                seek(currentTime + 5);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                e.stopPropagation();
                seek(Math.max(0, currentTime - 5));
              } else if (e.key === 'Home') {
                e.preventDefault();
                e.stopPropagation();
                seek(0);
              } else if (e.key === 'End') {
                e.preventDefault();
                e.stopPropagation();
                seek(Math.max(0, duration - 1));
              }
            }}
          >
            <div className="w-full h-1 group-hover/bar:h-1.5 rounded-full bg-[#39342f]/70 overflow-hidden relative transition-all duration-150">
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

          {/* Desktop separator slash */}
          <span className="hidden sm:inline font-mono text-[9px] sm:text-[10px] text-[#a08e7a] select-none order-2">
            /
          </span>

          {/* Duration Time */}
          <span
            className="font-mono text-[9px] sm:text-[10px] text-[#a08e7a] tracking-wider whitespace-nowrap tabular-nums flex-shrink-0 order-3 sm:order-2"
          >
            {formatTime(duration)}
          </span>

          {/* Desktop separator bullet */}
          <span className="hidden sm:inline text-[9px] text-[#534434] select-none mx-0.5 order-3 sm:order-3">
            •
          </span>

          {/* Dynamic Permanent Library # and Queue Position Counter (e.g. #042 · 5/20) */}
          <button
            onClick={onOpenPlaylist}
            type="button"
            title={`Song #${permanentNumber} in library • Position ${currentQueuePos} of ${currentQueueTotal} in [${queueContext || 'All Songs'}] queue — click to browse playlist library`}
            aria-label={`Permanent library song number #${permanentNumber}, queue position ${currentQueuePos} of ${currentQueueTotal}`}
            className="inline-flex items-center gap-1 sm:gap-1.5 font-mono text-[9px] sm:text-[10px] pl-1.5 sm:pl-2 border-l border-[#534434]/60 tracking-wider whitespace-nowrap tabular-nums flex-shrink-0 transition-colors cursor-pointer order-4 sm:order-4 group/pos"
          >
            <span className="text-[#ffc174] font-semibold tracking-normal group-hover/pos:text-[#f59e0b] transition-colors">
              #{permanentNumber}
            </span>
            <span className="text-[#534434] select-none">·</span>
            <span className="text-[#a08e7a] group-hover/pos:text-[#d8c3ad] font-medium transition-colors">
              {currentQueuePos}/{currentQueueTotal}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
