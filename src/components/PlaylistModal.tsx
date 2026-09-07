import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, ListMusic, Play, Volume2 } from 'lucide-react';
import { TRACKS, Track } from '../data/tracks';
import { useAudio } from '../contexts/AudioPlayerContext';

interface PlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CategoryKey =
  | 'all'
  | 'top15'
  | 'rank16_30'
  | 'rank31_50'
  | 'rank51_75'
  | 'rank76_100'
  | 'rank101_150'
  | 'rank151_204';

interface CategoryItem {
  key: CategoryKey;
  label: string;
  minOrder: number;
  maxOrder: number;
}

const CATEGORIES: CategoryItem[] = [
  { key: 'all', label: 'All Songs', minOrder: 1, maxOrder: 1000 },
  { key: 'top15', label: 'Top 15', minOrder: 1, maxOrder: 15 },
  { key: 'rank16_30', label: 'Rank 16–30', minOrder: 16, maxOrder: 30 },
  { key: 'rank31_50', label: 'Rank 31–50', minOrder: 31, maxOrder: 50 },
  { key: 'rank51_75', label: 'Rank 51–75', minOrder: 51, maxOrder: 75 },
  { key: 'rank76_100', label: 'Rank 76–100', minOrder: 76, maxOrder: 100 },
  { key: 'rank101_150', label: 'Rank 101–150', minOrder: 101, maxOrder: 150 },
  { key: 'rank151_204', label: 'Rank 151–204', minOrder: 151, maxOrder: 204 },
];

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({ isOpen, onClose }) => {
  const { currentTrack, currentTrackIndex, isPlaying, playTrack } = useAudio();
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const activeTrackRowRef = useRef<HTMLButtonElement | null>(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Focus search input when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  // Compute category count map
  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryKey, number> = {
      all: TRACKS.length,
      top15: 0,
      rank16_30: 0,
      rank31_50: 0,
      rank51_75: 0,
      rank76_100: 0,
      rank101_150: 0,
      rank151_204: 0,
    };

    TRACKS.forEach((track) => {
      const order = track.order;
      if (order >= 1 && order <= 15) counts.top15++;
      else if (order >= 16 && order <= 30) counts.rank16_30++;
      else if (order >= 31 && order <= 50) counts.rank31_50++;
      else if (order >= 51 && order <= 75) counts.rank51_75++;
      else if (order >= 76 && order <= 100) counts.rank76_100++;
      else if (order >= 101 && order <= 150) counts.rank101_150++;
      else if (order >= 151 && order <= 204) counts.rank151_204++;
    });

    return counts;
  }, []);

  // Filtered tracks based on selected category AND search query
  const filteredTracks = useMemo(() => {
    const activeCat = CATEGORIES.find((c) => c.key === selectedCategory) || CATEGORIES[0];
    const q = searchQuery.trim().toLowerCase();

    return TRACKS.filter((track) => {
      // 1. Category range check
      const inCategory = track.order >= activeCat.minOrder && track.order <= activeCat.maxOrder;
      if (!inCategory) return false;

      // 2. Search query check
      if (!q) return true;

      const titleMatch = track.title?.toLowerCase().includes(q);
      const artistMatch = track.artist?.toLowerCase().includes(q);
      const movieMatch = track.movie?.toLowerCase().includes(q);
      const albumMatch = track.album?.toLowerCase().includes(q);
      const yearMatch = track.year?.toLowerCase().includes(q);

      return titleMatch || artistMatch || movieMatch || albumMatch || yearMatch;
    });
  }, [selectedCategory, searchQuery]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Playlist Library"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 select-none"
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
      />

      {/* Modal Surface */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-3xl max-h-[88vh] flex flex-col rounded-3xl overflow-hidden pointer-events-auto bg-[#1c1815]/96 border border-[#f59e0b]/25 shadow-[0_25px_60px_rgba(0,0,0,0.95)] backdrop-blur-2xl text-[#eae1da]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/[0.08] bg-[#1c1815]/90 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#f59e0b]/15 border border-[#f59e0b]/30 flex items-center justify-center text-[#ffc174] shadow-[0_0_12px_rgba(245,158,11,0.2)]">
              <ListMusic className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-serif font-medium text-[#f3ece2] tracking-wide leading-none">
                Playlist
              </h2>
              <span className="text-[10px] sm:text-[11px] font-mono text-[#a08e7a] tracking-wider uppercase mt-0.5 inline-block">
                {TRACKS.length} Songs In Library
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Playing Status Pill */}
            {isPlaying && (
              <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f59e0b]/10 border border-[#f59e0b]/25 text-[10.5px] font-mono text-[#ffc174]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b] animate-pulse" />
                <span>Playing: #{currentTrack.order || (currentTrackIndex + 1)}</span>
              </div>
            )}

            {/* Close Button */}
            <button
              onClick={onClose}
              aria-label="Close playlist"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-white bg-white/[0.04] hover:bg-white/[0.1] transition-all active:scale-90 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Bar Row (Global for both Desktop and Mobile) */}
        <div className="px-5 sm:px-6 py-2.5 border-b border-white/[0.06] bg-[#17130f]/60 flex items-center gap-3 flex-shrink-0">
          <div className="relative flex-1 flex items-center">
            <Search className="w-3.5 h-3.5 text-[#a08e7a] absolute left-3 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search songs, artists, movies, albums..."
              aria-label="Search playlist"
              className="w-full bg-[#241e19]/70 border border-[#534434]/40 hover:border-[#534434]/70 focus:border-[#f59e0b]/50 rounded-xl pl-9 pr-8 py-1.5 text-xs text-[#eae1da] placeholder-[#a08e7a]/60 focus:outline-none transition-all font-sans"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-2.5 text-[#a08e7a] hover:text-[#eae1da] p-0.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="text-[11px] font-mono text-[#a08e7a] whitespace-nowrap hidden sm:block">
            {filteredTracks.length} of {TRACKS.length}
          </div>
        </div>

        {/* Mobile Horizontal Category Bar (Visible only on < sm screens) */}
        <div className="sm:hidden px-4 py-2 border-b border-white/[0.06] bg-[#17130f]/40 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-webkit-overflow-scrolling:touch] flex-shrink-0">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0 ${
                  isSelected
                    ? 'bg-[#f59e0b]/25 text-[#ffc174] border border-[#f59e0b]/40 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                    : 'text-[#d8c3ad]/70 hover:text-[#eae1da] bg-white/[0.03] border border-transparent'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[9.5px] font-mono px-1 rounded-full ${
                    isSelected ? 'bg-[#f59e0b]/30 text-[#ffc174]' : 'bg-black/30 text-[#a08e7a]'
                  }`}
                >
                  {categoryCounts[cat.key]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Body Container: Two columns on Desktop (Sidebar + List), Single column on Mobile */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Desktop Left Sidebar (Hidden on < sm screens) */}
          <nav
            aria-label="Playlist Categories"
            className="hidden sm:flex flex-col w-48 sm:w-52 border-r border-white/[0.08] p-3.5 gap-1 flex-shrink-0 bg-[#17130f]/40 overflow-y-auto"
          >
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#a08e7a]/70 px-2.5 mb-1.5 select-none">
              Rank Categories
            </span>
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all flex items-center justify-between cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60 ${
                    isSelected
                      ? 'bg-[#f59e0b]/18 text-[#ffc174] font-semibold border-l-2 border-[#f59e0b] shadow-[0_0_10px_rgba(245,158,11,0.15)]'
                      : 'text-[#d8c3ad]/75 hover:text-[#eae1da] hover:bg-white/[0.03]'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                      isSelected ? 'bg-[#f59e0b]/30 text-[#ffc174]' : 'bg-black/40 text-[#a08e7a]'
                    }`}
                  >
                    {categoryCounts[cat.key]}
                  </span>
                </button>
              );
            })}

            {/* Baithak vibe footer note in sidebar */}
            <div className="mt-auto pt-4 px-2.5 border-t border-white/[0.06] text-[10px] text-[#a08e7a]/60 leading-relaxed font-sans select-none">
              A curated 64-track loop. Click any song to listen directly.
            </div>
          </nav>

          {/* Right Main Area: Scrollable Song List */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 [scrollbar-width:thin] [scrollbar-color:#534434_transparent] space-y-1">
            {filteredTracks.length === 0 ? (
              <div className="py-16 text-center text-[#a08e7a] flex flex-col items-center justify-center">
                <Search className="w-8 h-8 opacity-40 mb-3" />
                <p className="text-sm text-[#d8c3ad] font-medium">No matching songs found</p>
                <p className="text-xs text-[#a08e7a]/80 mt-1 max-w-xs">
                  Try checking the spelling or clear your search to browse all {categoryCounts[selectedCategory]} songs in this category.
                </p>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="mt-3.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs text-[#ffc174] transition-colors cursor-pointer"
                  >
                    Clear Search Query
                  </button>
                )}
              </div>
            ) : (
              filteredTracks.map((track) => {
                const isCurrent = currentTrack?.id === track.id;
                // Formatted 3-digit order: 001, 010, 064
                const orderFormatted = String(track.order).padStart(3, '0');
                // Calculate original index in canonical TRACKS array
                const originalIndex = TRACKS.findIndex((t) => t.id === track.id);

                return (
                  <button
                    key={track.id}
                    ref={isCurrent ? activeTrackRowRef : undefined}
                    onClick={() => playTrack(originalIndex)}
                    aria-label={`Play ${track.title} by ${track.artist}`}
                    className={`w-full text-left p-2 sm:p-2.5 rounded-2xl transition-all duration-150 flex items-center gap-2.5 sm:gap-3.5 group cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60 ${
                      isCurrent
                        ? 'bg-[#f59e0b]/15 border border-[#f59e0b]/35 shadow-[0_0_14px_rgba(245,158,11,0.18)]'
                        : 'hover:bg-white/[0.04] border border-transparent'
                    }`}
                  >
                    {/* Rank / Order Number */}
                    <span
                      className={`font-mono text-[11px] sm:text-xs tracking-wider w-7 sm:w-8 flex-shrink-0 text-right tabular-nums ${
                        isCurrent ? 'text-[#ffc174] font-bold' : 'text-[#a08e7a]/75 group-hover:text-[#d8c3ad]'
                      }`}
                    >
                      {orderFormatted}
                    </span>

                    {/* Cover Thumbnail with Fallback */}
                    <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden flex-shrink-0 bg-[#2b2520] border border-[#534434]/50 shadow-sm">
                      <img
                        src={track.cover || track.artwork || '/favicon-512x512.png'}
                        alt={`${track.title} album artwork`}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        onError={(e) => {
                          // Fallback icon on broken image
                          (e.currentTarget as HTMLImageElement).src = '/favicon-512x512.png';
                        }}
                      />
                      {isCurrent && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center pointer-events-none">
                          <span className="w-2 h-2 rounded-full bg-[#f59e0b] shadow-[0_0_6px_#f59e0b] animate-pulse" />
                        </div>
                      )}
                    </div>

                    {/* Middle Info: Title + (Movie • Artist) */}
                    <div className="flex-1 min-w-0 pr-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-xs sm:text-[13.5px] font-sans font-semibold truncate leading-snug ${
                            isCurrent ? 'text-[#ffc174]' : 'text-[#eae1da] group-hover:text-white'
                          }`}
                        >
                          {track.title}
                        </span>
                        {isCurrent && (
                          <span className="inline-flex items-center px-1.5 py-0.2 rounded-full bg-[#f59e0b]/20 text-[9px] font-mono text-[#ffc174] border border-[#f59e0b]/30 shrink-0 font-medium">
                            Now
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-[#a08e7a] font-sans truncate mt-0.5">
                        {track.movie && (
                          <span className="text-[#d8c3ad]/90 truncate font-medium">
                            {track.movie}
                          </span>
                        )}
                        {track.movie && track.artist && <span>•</span>}
                        <span className="truncate text-[#a08e7a]">
                          {track.artist}
                        </span>
                      </div>
                    </div>

                    {/* Right Info: Duration & Status */}
                    <div className="flex items-center gap-2 flex-shrink-0 pr-1">
                      {isCurrent ? (
                        <span className="w-5 h-5 rounded-full bg-[#f59e0b]/20 border border-[#f59e0b]/40 flex items-center justify-center text-[#ffc174]">
                          {isPlaying ? (
                            <Volume2 className="w-3 h-3 animate-pulse" />
                          ) : (
                            <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                          )}
                        </span>
                      ) : (
                        <span className="w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-80 text-[#d8c3ad] transition-opacity">
                          <Play className="w-3 h-3 fill-current ml-0.5" />
                        </span>
                      )}

                      <span className="font-mono text-[10px] sm:text-xs text-[#a08e7a] tabular-nums tracking-wide">
                        {formatTime(track.duration)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Modal Bottom Bar */}
        <div className="px-5 sm:px-6 py-2.5 border-t border-white/[0.06] bg-[#17130f]/90 flex items-center justify-between text-[11px] text-[#a08e7a] flex-shrink-0">
          <div className="font-mono text-[10px] sm:text-[11px]">
            {filteredTracks.length} tracks shown
          </div>
          <div className="text-[10px] sm:text-[11px] font-sans">
            Press <kbd className="px-1.5 py-0.5 bg-white/[0.08] rounded text-[#d8c3ad] font-mono text-[9.5px]">ESC</kbd> to close
          </div>
        </div>
      </motion.div>
    </div>
  );
};
