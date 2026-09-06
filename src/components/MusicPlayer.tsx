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
        className="group relative w-full max-w-4xl bg-[#110e0a]/80 backdrop-blur-2xl border border-[#f59e0b]/20 hover:border-[#f59e0b]/35 shadow-[0_20px_45px_rgba(0,0,0,0.85)] rounded-3xl px-3.5 xs:px-4 sm:px-6 md:px-7 py-2.5 sm:py-3.5 flex items-center justify-between gap-2.5 xs:gap-3.5 sm:gap-6 md:gap-8 transition-all duration-300"
      >
        {/* ── 1. LEFT REGION: MINI VINYL ART + TRACK INFORMATION & TIMELINE ── */}
        <div className="min-w-0 flex-1 flex items-center gap-2.5 sm:gap-3.5 select-none">
          {/* Mini Vinyl / Cassette Art with glowing amber hub per Stitch */}
          <div
            onClick={handlePlayToggle}
            role="button"
            tabIndex={0}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="relative w-9 h-9 xs:w-10 xs:h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-lg overflow-hidden shrink-0 border border-[#534434]/40 shadow-inner bg-[#2e2925] group/art cursor-pointer focus:outline-none"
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

          {/* Metadata & Timeline directly below it ONLY */}
          <div className="flex flex-col min-w-0 flex-1">
            {/* Row A: Song Title (Primary), Movie • Year (Secondary), Artist (Tertiary) */}
            <div className="flex items-baseline gap-1.5 sm:gap-2 min-w-0 max-w-full overflow-hidden">
              {/* 1. Title (Strongest) */}
              <div className="max-w-[110px] xs:max-w-[140px] sm:max-w-[180px] md:max-w-[240px] flex-shrink-0">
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
                <span className="inline-flex items-center text-[9.5px] sm:text-[11.5px] text-[#f59e0b]/85 truncate font-sans font-medium leading-tight shrink-0 max-w-[110px] sm:max-w-[170px] md:max-w-[220px]">
                  {currentTrack.movie}{currentTrack.year ? ` • ${currentTrack.year}` : ''}
                </span>
              )}

              {/* Dot Separator */}
              {currentTrack.movie && currentTrack.artist && (
                <span className="hidden sm:inline text-[9px] text-[#534434] select-none shrink-0">•</span>
              )}

              {/* 3. Artist (Tertiary) */}
              <span className="hidden sm:inline-block text-[9px] sm:text-[11px] text-[#d8c3ad]/60 truncate font-sans leading-tight">
                {currentTrack.artist}
              </span>

              {/* Floating Player Active Badge */}
              {isFloating && (
                <span className="hidden md:inline-flex items-center gap-1 text-[8.5px] text-[#f59e0b] bg-[#f59e0b]/15 px-1.5 py-0.5 rounded-full border border-[#f59e0b]/30 font-medium select-none ml-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b] animate-pulse" />
                  Floating Mini-Player
                </span>
              )}
            </div>

            {/* Row B: Scrubber Track underneath song info ONLY */}
            <div className="flex items-center gap-2 sm:gap-2.5 mt-1 sm:mt-1.5 select-none">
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
                className="relative h-2 sm:h-3 w-28 xs:w-36 sm:w-44 md:w-56 flex items-center cursor-pointer group/bar touch-none select-none"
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

              <span className="font-mono text-[9px] sm:text-[10px] text-[#a08e7a] tracking-wider whitespace-nowrap tabular-nums flex-shrink-0" id="time-display">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>

              {/* Dynamic Track Position Counter (e.g. 10 / 64) */}
              <button
                onClick={onOpenPlaylist}
                type="button"
                title={`Track ${currentTrack.order || (currentTrackIndex + 1)} of ${totalTracks} — click to browse playlist library`}
                aria-label={`Track ${currentTrack.order || (currentTrackIndex + 1)} of ${totalTracks}`}
                className="inline-flex items-center font-mono text-[9px] sm:text-[10px] text-[#f59e0b]/90 hover:text-[#ffc174] pl-1.5 border-l border-[#534434]/60 tracking-wider whitespace-nowrap tabular-nums flex-shrink-0 font-medium transition-colors cursor-pointer"
              >
                {currentTrack.order || (currentTrackIndex + 1)} / {totalTracks}
              </button>
            </div>
          </div>
        </div>

        {/* ── 2. RIGHT REGION: CLICK-ONLY CONTROLS (Deterministic Frame Lottie Controllers) ── */}
        <div className="flex items-center gap-1.5 xs:gap-2 sm:gap-3 flex-shrink-0">
          {/* 1. Previous Track (left arrow.json, click only, no hover animation) */}
          <button
            onClick={handlePrevClick}
            aria-label="Previous track"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none flex-shrink-0 cursor-pointer"
          >
            <span className="icon-box w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] flex items-center justify-center flex-shrink-0 pointer-events-none">
              <ArrowLottie direction="prev" triggerKey={prevTrigger} size={18} />
            </span>
          </button>

          {/* 2. Play / Pause Centerpiece Halo (system-outline-3096-pause-morph-play.json) */}
          <button
            onClick={handlePlayToggle}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-10 h-10 rounded-full bg-[#f59e0b]/20 hover:bg-[#f59e0b]/35 border border-[#f59e0b]/40 flex items-center justify-center text-[#ffc174] active:scale-90 transition-all duration-150 shadow-[0_0_14px_rgba(245,158,11,0.3)] focus:outline-none flex-shrink-0 cursor-pointer"
          >
            <span className="icon-box w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] flex items-center justify-center flex-shrink-0 pointer-events-none">
              <PlayPauseMorph isPlaying={isPlaying} size={18} />
            </span>
          </button>

          {/* 3. Next Track (left arrow.json reused + rotated 180deg via CSS) */}
          <button
            onClick={handleNextClick}
            aria-label="Next track"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 active:scale-90 transition-all focus:outline-none flex-shrink-0 cursor-pointer"
          >
            <span className="icon-box w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] flex items-center justify-center flex-shrink-0 pointer-events-none">
              <ArrowLottie direction="next" triggerKey={nextTrigger} size={18} />
            </span>
          </button>

          {/* Divider between navigation and volume per Stitch */}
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
              className={`w-8 h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70 transition-all active:scale-90 focus:outline-none flex-shrink-0 cursor-pointer ${
                effectiveVolume === 0 || isMuted
                  ? 'opacity-50 hover:opacity-80'
                  : 'opacity-90 hover:opacity-100'
              }`}
            >
              <span className="icon-box w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] flex items-center justify-center flex-shrink-0 pointer-events-none">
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
                  className="absolute bottom-full mb-2.5 right-0 p-2.5 rounded-xl flex flex-col items-center select-none shadow-[0_12px_32px_rgba(0,0,0,0.8)] z-50 bg-[#17130f]/95 border border-[#534434]/50 backdrop-blur-xl"
                >
                  <span className="text-[8.5px] font-mono text-[#a08e7a] mb-2 tabular-nums">
                    {Math.round(effectiveVolume * 100)}%
                  </span>
                  <div className="relative h-20 w-5 flex items-center justify-center">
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
            className={`w-8 h-8 rounded-full hidden md:flex items-center justify-center transition-all active:scale-90 focus:outline-none flex-shrink-0 cursor-pointer ${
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

          {/* Divider before Playlist button */}
          <div className="h-4 w-[1px] bg-[#534434]/40 mx-0.5 sm:mx-1" />

          {/* 6. Playlist Library Button */}
          <button
            onClick={onOpenPlaylist}
            aria-label={isPlaylistOpen ? 'Close playlist library' : 'Open playlist library'}
            title={`Playlist Library (${totalTracks} songs)`}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all active:scale-90 focus:outline-none flex-shrink-0 cursor-pointer ${
              isPlaylistOpen
                ? 'bg-[#f59e0b]/25 text-[#ffc174] border border-[#f59e0b]/50 shadow-[0_0_10px_rgba(245,158,11,0.35)]'
                : 'text-[#d8c3ad] hover:text-[#ffc174] hover:bg-[#2e2925]/70'
            }`}
          >
            <ListMusic className="w-4 h-4 pointer-events-none" />
          </button>
        </div>
      </div>
    </div>
  );
};
