import React from 'react';
import { Pause, Play, SkipForward, Maximize2 } from 'lucide-react';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { Link } from '../../router/Router';

interface ClayMiniPlayerProps {
  visible: boolean;
  onExpand?: () => void;
}

/**
 * Puck-shaped matte butter-cream clay mini player for secondary pages
 * and when Mini Player mode is toggled from the 3D device Menu.
 */
export const ClayMiniPlayer: React.FC<ClayMiniPlayerProps> = ({ visible, onExpand }) => {
  const { currentTrack, isPlaying, togglePlay, nextTrack } = useAudio();

  if (!visible) return null;

  return (
    <aside
      aria-label="Clay Mini Player"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2.5 pl-2 pr-2.5 py-2 rounded-full bg-[#FFF9EE] text-[#0E2632] border border-[#DAE8EB] select-none transition-transform duration-200 hover:-translate-y-0.5"
      style={{
        fontFamily: '"Plus Jakarta Sans Variable", ui-rounded, system-ui, sans-serif',
        boxShadow:
          '0 14px 32px rgba(0,0,0,0.55), inset 0 3px 6px rgba(255,250,235,0.85), inset 0 -5px 10px rgba(162,124,68,0.35)',
      }}
    >
      {/* Album art puck */}
      <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-[#FF8439] bg-[#0E2632] shrink-0 shadow-sm">
        <img
          src={currentTrack.cover}
          alt={`${currentTrack.title} cover`}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Title & Artist */}
      <div className="min-w-0 max-w-[128px]">
        <p className="text-[12px] font-bold leading-tight truncate text-[#0E2632]">
          {currentTrack.title}
        </p>
        <p className="text-[10px] text-[#43636F] truncate leading-tight">
          {currentTrack.artist}
        </p>
      </div>

      {/* Play / Pause */}
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className="w-9 h-9 rounded-full bg-[#FF8439] hover:bg-[#F5B454] active:scale-95 text-[#0E2632] flex items-center justify-center transition-all cursor-pointer shadow-[0_3px_6px_rgba(0,0,0,0.22),inset_0_2px_3px_rgba(255,235,190,0.75)]"
      >
        {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
      </button>

      {/* Next */}
      <button
        type="button"
        onClick={nextTrack}
        aria-label="Next song"
        className="w-8 h-8 rounded-full hover:bg-[#DAE8EB] active:scale-95 text-[#0E2632] flex items-center justify-center transition-all cursor-pointer"
      >
        <SkipForward className="w-4 h-4 fill-current" />
      </button>

      {/* Expand back to 3D Player / Home */}
      {onExpand ? (
        <button
          type="button"
          onClick={onExpand}
          aria-label="Expand player"
          className="w-7 h-7 rounded-full hover:bg-[#DAE8EB] text-[#0E2632] flex items-center justify-center transition-colors cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      ) : (
        <Link
          href="/"
          aria-label="Open full 3D player"
          className="w-7 h-7 rounded-full hover:bg-[#DAE8EB] text-[#0E2632] flex items-center justify-center transition-colors"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </Link>
      )}
    </aside>
  );
};
