import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import { X, Search, ListMusic, Play, Volume2, Globe, TrendingUp, Calendar, Sparkles, Music, Flame, ChevronDown, ChevronUp, Shuffle } from 'lucide-react';
import { TRACKS, Track } from '../data/tracks';
import { useAudio } from '../contexts/AudioPlayerContext';
import { searchTracks, createSearchIndex } from '../utils/searchEngine';
import { SongSuggestionModal } from './SongSuggestionModal';

interface PlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export type CategoryGroup = 'discover' | 'language' | 'popularity' | 'year' | 'ganesh';

export interface CategoryDef {
  id: string;
  group: CategoryGroup;
  label: string;
  shortLabel?: string;
  filter: (track: Track) => boolean;
  isGanesh?: boolean;
}

const BASE_CATEGORIES: CategoryDef[] = [
  // Discover (Normal BB songs only)
  {
    id: 'all',
    group: 'discover',
    label: 'All Songs',
    shortLabel: 'All',
    filter: (t) => !t.isGaneshPuja,
  },
  // Language (Normal BB songs only)
  {
    id: 'lang-hindi',
    group: 'language',
    label: 'Hindi',
    filter: (t) => !t.isGaneshPuja && t.language === 'Hindi',
  },
  {
    id: 'lang-odia',
    group: 'language',
    label: 'Odia',
    filter: (t) => !t.isGaneshPuja && t.language === 'Odia',
  },
  {
    id: 'lang-telugu',
    group: 'language',
    label: 'Telugu',
    filter: (t) => !t.isGaneshPuja && t.language === 'Telugu',
  },
  {
    id: 'lang-tamil',
    group: 'language',
    label: 'Tamil',
    filter: (t) => !t.isGaneshPuja && t.language === 'Tamil',
  },
  {
    id: 'lang-malayalam',
    group: 'language',
    label: 'Malayalam',
    filter: (t) => !t.isGaneshPuja && t.language === 'Malayalam',
  },
  {
    id: 'lang-kannada',
    group: 'language',
    label: 'Kannada',
    filter: (t) => !t.isGaneshPuja && t.language === 'Kannada',
  },
  {
    id: 'lang-punjabi',
    group: 'language',
    label: 'Punjabi',
    filter: (t) => !t.isGaneshPuja && t.language === 'Punjabi',
  },
  // Popularity (Cumulative rankings - Normal BB songs only)
  {
    id: 'pop-top10',
    group: 'popularity',
    label: 'Top 10',
    filter: (t) => !t.isGaneshPuja && t.rank <= 10,
  },
  {
    id: 'pop-top20',
    group: 'popularity',
    label: 'Top 20',
    filter: (t) => !t.isGaneshPuja && t.rank <= 20,
  },
  {
    id: 'pop-top50',
    group: 'popularity',
    label: 'Top 50',
    filter: (t) => !t.isGaneshPuja && t.rank <= 50,
  },
  {
    id: 'pop-top75',
    group: 'popularity',
    label: 'Top 75',
    filter: (t) => !t.isGaneshPuja && t.rank <= 75,
  },
  {
    id: 'pop-all-ranked',
    group: 'popularity',
    label: 'All Ranked',
    filter: (t) => !t.isGaneshPuja && t.rank <= 204,
  },
];

const GANESH_BASE_CATEGORIES: CategoryDef[] = [
  {
    id: 'ganesh-all',
    group: 'ganesh',
    label: 'All Ganesh Puja Songs',
    shortLabel: 'All Puja',
    filter: (t) => !!t.isGaneshPuja,
    isGanesh: true,
  },
  {
    id: 'ganesh-aarti',
    group: 'ganesh',
    label: 'Aarti & Mantra',
    shortLabel: 'Aarti',
    filter: (t) => !!t.isGaneshPuja && t.ganeshCategory === 'Aarti & Mantra',
    isGanesh: true,
  },
  {
    id: 'ganesh-bollywood',
    group: 'ganesh',
    label: 'Bollywood Ganpati',
    shortLabel: 'Bollywood',
    filter: (t) => !!t.isGaneshPuja && t.ganeshCategory === 'Bollywood',
    isGanesh: true,
  },
  {
    id: 'ganesh-marathi',
    group: 'ganesh',
    label: 'Marathi Utsav',
    shortLabel: 'Marathi Utsav',
    filter: (t) => !!t.isGaneshPuja && t.ganeshCategory === 'Marathi Utsav',
    isGanesh: true,
  },
  {
    id: 'ganesh-telugu',
    group: 'ganesh',
    label: 'Telugu Devotional',
    shortLabel: 'Telugu Devotional',
    filter: (t) => !!t.isGaneshPuja && t.ganeshCategory === 'Telugu',
    isGanesh: true,
  },
  {
    id: 'ganesh-south',
    group: 'ganesh',
    label: 'South & Other',
    shortLabel: 'South & Other',
    filter: (t) => !!t.isGaneshPuja && t.ganeshCategory === 'South & Other',
    isGanesh: true,
  },
  {
    id: 'ganesh-2026',
    group: 'ganesh',
    label: '2026 Current',
    shortLabel: '2026 Current',
    filter: (t) => !!t.isGaneshPuja && t.ganeshCategory === '2026 Current',
    isGanesh: true,
  },
  // Language-specific Ganesh filters
  {
    id: 'ganesh-lang-hindi',
    group: 'ganesh',
    label: 'Hindi Ganesh',
    shortLabel: 'Hindi',
    filter: (t) => !!t.isGaneshPuja && t.language === 'Hindi',
    isGanesh: true,
  },
  {
    id: 'ganesh-lang-marathi',
    group: 'ganesh',
    label: 'Marathi Ganesh',
    shortLabel: 'Marathi',
    filter: (t) => !!t.isGaneshPuja && t.language === 'Marathi',
    isGanesh: true,
  },
  {
    id: 'ganesh-lang-telugu',
    group: 'ganesh',
    label: 'Telugu Ganesh',
    shortLabel: 'Telugu',
    filter: (t) => !!t.isGaneshPuja && t.language === 'Telugu',
    isGanesh: true,
  },
  {
    id: 'ganesh-lang-sanskrit',
    group: 'ganesh',
    label: 'Sanskrit Ganesh',
    shortLabel: 'Sanskrit',
    filter: (t) => !!t.isGaneshPuja && t.language === 'Sanskrit',
    isGanesh: true,
  },
  {
    id: 'ganesh-lang-tamil',
    group: 'ganesh',
    label: 'Tamil Ganesh',
    shortLabel: 'Tamil',
    filter: (t) => !!t.isGaneshPuja && t.language === 'Tamil',
    isGanesh: true,
  },
  {
    id: 'ganesh-lang-odia',
    group: 'ganesh',
    label: 'Odia Ganesh',
    shortLabel: 'Odia',
    filter: (t) => !!t.isGaneshPuja && t.language === 'Odia',
    isGanesh: true,
  },
  {
    id: 'ganesh-lang-kannada',
    group: 'ganesh',
    label: 'Kannada Ganesh',
    shortLabel: 'Kannada',
    filter: (t) => !!t.isGaneshPuja && t.language === 'Kannada',
    isGanesh: true,
  },
];

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({ isOpen, onClose }) => {
  const {
    currentTrack,
    currentTrackIndex,
    isPlaying,
    playCustomQueue,
    queueContext,
    queueTotal,
    isRandom,
    toggleRandom,
  } = useAudio();

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [mobileActiveGroup, setMobileActiveGroup] = useState<CategoryGroup>('discover');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSuggestModalOpen, setIsSuggestModalOpen] = useState(false);
  const [isGaneshExpanded, setIsGaneshExpanded] = useState(false);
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

  // Dynamically extract year categories from normal TRACKS sorted descending
  const allCategories: CategoryDef[] = useMemo(() => {
    const years = Array.from(new Set(TRACKS.filter((t) => !t.isGaneshPuja).map((t) => t.year).filter(Boolean)))
      .sort((a, b) => parseInt(b, 10) - parseInt(a, 10));

    const yearCats: CategoryDef[] = years.map((yr) => ({
      id: `year-${yr}`,
      group: 'year',
      label: yr,
      filter: (t) => !t.isGaneshPuja && t.year === yr,
    }));

    const populatedGanesh = GANESH_BASE_CATEGORIES.filter((cat) => {
      return TRACKS.some(cat.filter);
    });

    return [...BASE_CATEGORIES, ...yearCats, ...populatedGanesh];
  }, []);

  const normalSongsCount = useMemo(() => TRACKS.filter((t) => !t.isGaneshPuja).length, []);
  const ganeshSongsCount = useMemo(() => TRACKS.filter((t) => t.isGaneshPuja).length, []);

  // Compute category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    allCategories.forEach((cat) => {
      counts[cat.id] = TRACKS.filter(cat.filter).length;
    });
    return counts;
  }, [allCategories]);

  // Active category object
  const activeCategory = useMemo(() => {
    return allCategories.find((c) => c.id === selectedCategoryId) || allCategories[0];
  }, [allCategories, selectedCategoryId]);

  // Precomputed search index for instant, intent-driven, typo-tolerant search
  const searchIndex = useMemo(() => createSearchIndex(TRACKS), []);

  // Global search matches across entire library (used for fallback helper)
  const globalSearchMatches = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return [];
    return searchTracks(searchIndex, trimmed);
  }, [searchIndex, searchQuery]);

  // Filtered tracks for the current view (category filtered + tolerant search ranked)
  const filteredTracks = useMemo(() => {
    return searchTracks(searchIndex, searchQuery, activeCategory.filter);
  }, [searchIndex, searchQuery, activeCategory]);

  // Play category directly (shuffled queue of all category tracks)
  const handlePlayCategory = (cat: CategoryDef, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const matchingIndices: number[] = [];
    TRACKS.forEach((t, idx) => {
      if (cat.filter(t)) {
        matchingIndices.push(idx);
      }
    });

    if (matchingIndices.length > 0) {
      setSelectedCategoryId(cat.id);
      playCustomQueue(matchingIndices, undefined, cat.label, cat.isGanesh);
    }
  };

  // Play current view: filtered tracks or full active category
  const handlePlayActiveCategoryOrResults = () => {
    if (filteredTracks.length === 0) return;
    const matchingIndices = filteredTracks.map((t) => TRACKS.findIndex((x) => x.id === t.id));
    const contextName = searchQuery.trim() ? `Search: "${searchQuery.trim()}"` : activeCategory.label;
    playCustomQueue(matchingIndices, undefined, contextName, searchQuery.trim() ? undefined : activeCategory.isGanesh);
  };

  // Play a specific clicked track within the category/search context
  const handleTrackClick = (track: Track) => {
    const matchingIndices = filteredTracks.map((t) => TRACKS.findIndex((x) => x.id === t.id));
    const trackGlobalIndex = TRACKS.findIndex((t) => t.id === track.id);
    const contextName = searchQuery.trim() ? `Search: "${searchQuery.trim()}"` : activeCategory.label;
    const enableGanesh = searchQuery.trim() ? undefined : activeCategory.isGanesh;
    playCustomQueue(matchingIndices, trackGlobalIndex, contextName, enableGanesh);
  };

  // Categorized definitions for groups
  const discoverCategories = useMemo(() => allCategories.filter((c) => c.group === 'discover'), [allCategories]);
  const languageCategories = useMemo(() => allCategories.filter((c) => c.group === 'language'), [allCategories]);
  const popularityCategories = useMemo(() => allCategories.filter((c) => c.group === 'popularity'), [allCategories]);
  const yearCategories = useMemo(() => allCategories.filter((c) => c.group === 'year'), [allCategories]);
  const ganeshCategories = useMemo(() => allCategories.filter((c) => c.group === 'ganesh'), [allCategories]);

  // Mobile categories for the active group tab
  const mobileGroupItems = useMemo(() => {
    switch (mobileActiveGroup) {
      case 'language':
        return languageCategories;
      case 'popularity':
        return popularityCategories;
      case 'year':
        return yearCategories;
      case 'ganesh':
        return ganeshCategories;
      case 'discover':
      default:
        return discoverCategories;
    }
  }, [mobileActiveGroup, languageCategories, popularityCategories, yearCategories, ganeshCategories, discoverCategories]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Playlist Library"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 select-none"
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
        className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl overflow-hidden pointer-events-auto bg-[#1c1815]/96 border border-[#f59e0b]/25 shadow-[0_25px_60px_rgba(0,0,0,0.95)] backdrop-blur-2xl text-[#eae1da]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-white/[0.08] bg-[#1c1815]/95 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#f59e0b]/15 border border-[#f59e0b]/30 flex items-center justify-center text-[#ffc174] shadow-[0_0_12px_rgba(245,158,11,0.2)]">
              <ListMusic className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-serif font-medium text-[#f3ece2] tracking-wide leading-none">
                Playlist Library
              </h2>
              <span className="text-[10.5px] sm:text-[11px] font-mono text-[#a08e7a] tracking-wider uppercase mt-0.5 inline-block">
                {normalSongsCount} Songs • Multi-Lingual Library • {ganeshSongsCount} Ganesh Puja
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Active Queue Status Pill */}
            {queueContext && (
              <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f59e0b]/10 border border-[#f59e0b]/25 text-[10.5px] font-mono text-[#ffc174]">
                <span className={`w-1.5 h-1.5 rounded-full bg-[#f59e0b] ${isPlaying ? 'animate-pulse' : ''}`} />
                <span>Queue: {queueContext} ({queueTotal || normalSongsCount})</span>
              </div>
            )}

            {/* Random / Shuffle Toggle Button */}
            <button
              type="button"
              onClick={toggleRandom}
              aria-label={isRandom ? "Random playback is ON. Click to switch to normal sequential playback." : "Random playback is OFF (Sequential). Click to switch to random playback."}
              title={isRandom ? "🔀 Random ON (Shuffled Queue) — Click to switch to sequential order" : "🔀 Random OFF (Sequential Order) — Click to switch to shuffled queue"}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-mono transition-all border cursor-pointer select-none active:scale-95 shrink-0 ${
                isRandom
                  ? 'bg-[#f59e0b]/20 hover:bg-[#f59e0b]/30 text-[#ffc174] border-[#f59e0b]/45 shadow-[0_0_12px_rgba(245,158,11,0.25)] font-semibold'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] text-[#a08e7a] hover:text-[#d8c3ad] border-white/[0.08]'
              }`}
            >
              <Shuffle className={`w-3.5 h-3.5 ${isRandom ? 'text-[#ffc174]' : 'text-[#a08e7a]/70'}`} />
              <span>{isRandom ? 'Random ON' : 'Random OFF'}</span>
            </button>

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

        {/* Search Bar Row (Global) */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-white/[0.06] bg-[#17130f]/70 flex items-center gap-3 flex-shrink-0">
          <div className="relative flex-1 flex items-center">
            <Search className="w-3.5 h-3.5 text-[#a08e7a] absolute left-3 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by song # (e.g. 42, 042, 205), title, artist, movie, year..."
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
            {filteredTracks.length} of {categoryCounts[activeCategory.id] || (activeCategory.isGanesh ? ganeshSongsCount : normalSongsCount)}
          </div>
        </div>

        {/* Mobile Category Controls (Visible on < sm screens) */}
        <div className="sm:hidden border-b border-white/[0.06] bg-[#17130f]/60 flex flex-col flex-shrink-0">
          {/* Row 1: Group Tabs */}
          <div className="px-3 pt-2 pb-1.5 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {(
              [
                { group: 'discover', label: 'All', icon: Sparkles },
                { group: 'language', label: 'Language', icon: Globe },
                { group: 'popularity', label: 'Popularity', icon: TrendingUp },
                { group: 'year', label: 'Year', icon: Calendar },
                { group: 'ganesh', label: '🪔 Ganesh', icon: Flame },
              ] as const
            ).map((tab) => {
              const isActiveGroup = mobileActiveGroup === tab.group;
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.group}
                  onClick={() => {
                    setMobileActiveGroup(tab.group);
                    if (tab.group === 'discover') {
                      setSelectedCategoryId('all');
                    } else if (tab.group === 'ganesh') {
                      setSelectedCategoryId('ganesh-all');
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                    isActiveGroup
                      ? 'bg-[#f59e0b]/20 text-[#ffc174] border border-[#f59e0b]/35 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                      : 'text-[#d8c3ad]/70 hover:text-[#eae1da] bg-white/[0.02]'
                  }`}
                >
                  <TabIcon className="w-3 h-3" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Row 2: Sub-chips for active group */}
          {mobileActiveGroup !== 'discover' && (
            <div className="px-3 py-1.5 border-t border-white/[0.04] flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] bg-black/20">
              {mobileGroupItems.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                const count = categoryCounts[cat.id] || 0;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-medium whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0 ${
                      isSelected
                        ? 'bg-[#f59e0b]/25 text-[#ffc174] border border-[#f59e0b]/40 font-semibold'
                        : 'text-[#d8c3ad]/75 hover:text-[#eae1da] bg-white/[0.03] border border-transparent'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`text-[9px] font-mono px-1 rounded-full ${
                        isSelected ? 'bg-[#f59e0b]/30 text-[#ffc174]' : 'bg-black/35 text-[#a08e7a]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Body Container */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Desktop Left Sidebar */}
          <nav
            aria-label="Playlist Categories"
            className="hidden sm:flex flex-col w-56 sm:w-60 border-r border-white/[0.08] p-3 gap-0.5 flex-shrink-0 bg-[#17130f]/50 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#534434_transparent]"
          >
            {/* 1. Discover */}
            <span className="text-[9.5px] font-mono uppercase tracking-widest text-[#a08e7a]/70 px-2.5 pt-1.5 pb-1 select-none flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[#f59e0b]" />
              <span>Discover</span>
            </span>
            {discoverCategories.map((cat) => renderSidebarCategory(cat))}

            {/* 2. Language */}
            <span className="text-[9.5px] font-mono uppercase tracking-widest text-[#a08e7a]/70 px-2.5 pt-3 pb-1 select-none flex items-center gap-1.5">
              <Globe className="w-3 h-3 text-[#f59e0b]" />
              <span>Language</span>
            </span>
            {languageCategories.map((cat) => renderSidebarCategory(cat))}

            {/* 3. Popularity */}
            <span className="text-[9.5px] font-mono uppercase tracking-widest text-[#a08e7a]/70 px-2.5 pt-3 pb-1 select-none flex items-center gap-1.5">
              <TrendingUp className="w-3 h-3 text-[#f59e0b]" />
              <span>Popularity</span>
            </span>
            {popularityCategories.map((cat) => renderSidebarCategory(cat))}

            {/* 4. Release Year */}
            <span className="text-[9.5px] font-mono uppercase tracking-widest text-[#a08e7a]/70 px-2.5 pt-3 pb-1 select-none flex items-center gap-1.5">
              <Calendar className="w-3 h-3 text-[#f59e0b]" />
              <span>Release Year</span>
            </span>
            {yearCategories.map((cat) => renderSidebarCategory(cat))}

            {/* 5. 🪔 Ganesh Puja Special Collection — Collapsible Dropdown */}
            <div className="my-2 border-t border-[#f59e0b]/20" />
            {/* Main Ganesh Puja Row: Icon + Label + Count + Play + Dropdown */}
            <div className="flex items-center justify-between px-2.5 py-2 rounded-xl group/ganesh transition-all hover:bg-white/[0.03]">
              {/* Left: Icon + Label */}
              <button
                type="button"
                onClick={() => setIsGaneshExpanded((prev) => !prev)}
                className="flex items-center gap-1.5 min-w-0 cursor-pointer focus:outline-none"
                aria-expanded={isGaneshExpanded}
                aria-label={isGaneshExpanded ? 'Collapse Ganesh Puja subcategories' : 'Expand Ganesh Puja subcategories'}
              >
                <span className="text-[9.5px] font-mono uppercase tracking-widest text-[#ffc174] font-bold select-none flex items-center gap-1.5">
                  <span>🪔</span>
                  <span>Ganesh Puja</span>
                </span>
              </button>

              {/* Right: Count + Play + Chevron */}
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-[#f59e0b]/20 text-[#ffc174] border border-[#f59e0b]/30">
                  {ganeshSongsCount}
                </span>
                {/* Play All Ganesh Puja button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const allGaneshCat: CategoryDef = {
                      id: 'ganesh-all',
                      group: 'ganesh',
                      label: 'All Ganesh Puja Songs',
                      filter: (t) => !!t.isGaneshPuja,
                      isGanesh: true,
                    };
                    handlePlayCategory(allGaneshCat, e);
                  }}
                  title={isRandom ? "Play all Ganesh Puja songs shuffled" : "Play all Ganesh Puja songs in order"}
                  aria-label="Play all Ganesh Puja songs"
                  className={`w-5 h-5 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    queueContext === 'All Ganesh Puja Songs'
                      ? 'bg-[#f59e0b] text-black shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                      : 'hover:bg-[#f59e0b]/30 text-[#ffc174] bg-white/[0.06]'
                  }`}
                >
                  {queueContext === 'All Ganesh Puja Songs' && isPlaying ? (
                    <Volume2 className="w-2.5 h-2.5 animate-pulse" />
                  ) : (
                    <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                  )}
                </button>
                {/* Expand / Collapse chevron */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsGaneshExpanded((prev) => !prev);
                  }}
                  title={isGaneshExpanded ? 'Collapse Ganesh Puja subcategories' : 'Expand Ganesh Puja subcategories'}
                  aria-label={isGaneshExpanded ? 'Collapse Ganesh Puja subcategories' : 'Expand Ganesh Puja subcategories'}
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[#a08e7a] hover:text-[#ffc174] hover:bg-white/[0.06] transition-all cursor-pointer"
                >
                  {isGaneshExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Collapsible Ganesh Puja Subcategories */}
            {isGaneshExpanded && (
              <div className="pl-2 pt-0.5 pb-1 space-y-0.5">
                {ganeshCategories.map((cat) => renderSidebarCategory(cat))}
              </div>
            )}

            {/* Sidebar Bottom note */}
            <div className="mt-auto pt-3 px-2 border-t border-white/[0.06] text-[10px] text-[#a08e7a]/60 leading-relaxed font-sans select-none">
              Click any category or song to listen. Mode: <span className="text-[#ffc174] font-mono">{isRandom ? '🔀 Random' : '▶ In Order'}</span>.
            </div>
          </nav>

          {/* Right Main Area */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#1c1815]/50">
            {/* Category Header Bar with Play Action */}
            <div className="px-3.5 sm:px-5 py-2.5 bg-[#17130f]/60 border-b border-white/[0.06] flex items-center justify-between gap-3 flex-shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs sm:text-sm font-serif font-medium text-[#f3ece2] truncate">
                  {searchQuery ? `Search: "${searchQuery}"` : activeCategory.label}
                </span>
                <span className="text-[10px] font-mono text-[#a08e7a] bg-black/40 px-2 py-0.5 rounded-full shrink-0 border border-white/[0.04]">
                  {filteredTracks.length} {filteredTracks.length === 1 ? 'song' : 'songs'}
                </span>
                {queueContext === activeCategory.label && !searchQuery && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f59e0b]/15 border border-[#f59e0b]/30 text-[9.5px] font-mono text-[#ffc174]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b] animate-pulse" />
                    <span>Active Queue</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Secondary In-Header Mode Quick Toggle */}
                <button
                  type="button"
                  onClick={toggleRandom}
                  aria-label={isRandom ? "Random ON. Click to play in sequential order." : "Random OFF. Click to play in random shuffled order."}
                  title={isRandom ? "Random playback is ON — click to play in normal sequential order" : "Random playback is OFF — click to play in random shuffled order"}
                  className={`hidden xs:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-mono transition-all border cursor-pointer select-none active:scale-95 ${
                    isRandom
                      ? 'bg-[#f59e0b]/15 hover:bg-[#f59e0b]/25 text-[#ffc174] border-[#f59e0b]/35'
                      : 'bg-white/[0.03] hover:bg-white/[0.07] text-[#a08e7a] hover:text-[#d8c3ad] border-white/[0.06]'
                  }`}
                >
                  <Shuffle className={`w-3 h-3 ${isRandom ? 'text-[#ffc174]' : 'text-[#a08e7a]/70'}`} />
                  <span>{isRandom ? 'Random' : 'In Order'}</span>
                </button>

                {filteredTracks.length > 0 && (
                  <button
                    type="button"
                    onClick={handlePlayActiveCategoryOrResults}
                    title={isRandom ? "Play in random shuffled order" : "Play in normal sequential order"}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f59e0b] hover:bg-[#d97706] text-black text-[11px] font-semibold tracking-wide transition-all shadow-[0_0_12px_rgba(245,158,11,0.25)] active:scale-95 cursor-pointer shrink-0"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>{searchQuery ? 'Play Results' : `Play ${activeCategory.label}`}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Song List */}
            <div className="flex-1 overflow-y-auto p-2.5 sm:p-3.5 [scrollbar-width:thin] [scrollbar-color:#534434_transparent] space-y-1">
              {filteredTracks.length === 0 ? (
                <div className="py-14 sm:py-16 text-center text-[#a08e7a] flex flex-col items-center justify-center px-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mb-3 text-[#ffc174]/70 shadow-inner">
                    <Search className="w-6 h-6" />
                  </div>
                  <p className="text-sm sm:text-base text-[#eae1da] font-medium font-sans">
                    {searchQuery ? (
                      <>
                        No songs found for <span className="text-[#ffc174] font-semibold">&ldquo;{searchQuery}&rdquo;</span>
                      </>
                    ) : (
                      `No songs found in ${activeCategory.label}`
                    )}
                  </p>
                  <p className="text-xs text-[#a08e7a] mt-1.5 max-w-sm font-sans leading-relaxed">
                    Can&apos;t find what you&apos;re looking for? Suggest it for the Baithak.
                  </p>

                  {/* Suggest a Song Button */}
                  <button
                    type="button"
                    onClick={() => setIsSuggestModalOpen(true)}
                    className="mt-4 px-4 py-2 rounded-xl bg-gradient-to-r from-[#d97706] to-[#b45309] hover:from-[#f59e0b] hover:to-[#d97706] text-black font-semibold text-xs transition-all shadow-[0_0_16px_rgba(245,158,11,0.3)] hover:shadow-[0_0_20px_rgba(245,158,11,0.5)] active:scale-95 cursor-pointer inline-flex items-center gap-2"
                  >
                    <Music className="w-3.5 h-3.5 fill-current" />
                    <span>Suggest a Song</span>
                  </button>

                  {/* If query has matches across other categories, offer 1-click switch */}
                  {searchQuery && globalSearchMatches.length > 0 && activeCategory.id !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryId('all')}
                      className="mt-3 px-3.5 py-1.5 rounded-xl bg-[#f59e0b]/15 hover:bg-[#f59e0b]/25 border border-[#f59e0b]/30 text-xs text-[#ffc174] transition-all cursor-pointer font-medium"
                    >
                      Search All Songs ({globalSearchMatches.length} matches)
                    </button>
                  )}

                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="mt-2.5 px-3 py-1 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs text-[#d8c3ad] transition-colors cursor-pointer"
                    >
                      Clear Search Query
                    </button>
                  )}
                </div>
              ) : (
                filteredTracks.map((track) => {
                  const isCurrent = currentTrack?.id === track.id;
                  const orderFormatted = String(track.order).padStart(3, '0');

                  return (
                    <button
                      key={track.id}
                      ref={isCurrent ? activeTrackRowRef : undefined}
                      onClick={() => handleTrackClick(track)}
                      aria-label={`Play ${track.title} by ${track.artist}`}
                      className={`w-full text-left p-2 sm:p-2.5 rounded-2xl transition-all duration-150 flex items-center gap-2.5 sm:gap-3 group cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60 ${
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
                      <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden flex-shrink-0 bg-[#2b2520] border border-[#534434]/50 shadow-sm">
                        <img
                          src={track.cover || track.artwork || '/assets/room-desktop.webp'}
                          alt={`${track.title} album artwork`}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
                          }}
                        />
                        {isCurrent && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center pointer-events-none">
                            <span className="w-2 h-2 rounded-full bg-[#f59e0b] shadow-[0_0_6px_#f59e0b] animate-pulse" />
                          </div>
                        )}
                      </div>

                      {/* Middle Info */}
                      <div className="flex-1 min-w-0 pr-1">
                        <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                          <span
                            className={`text-xs sm:text-[13.5px] font-sans font-semibold truncate leading-snug ${
                              isCurrent ? 'text-[#ffc174]' : 'text-[#eae1da] group-hover:text-white'
                            }`}
                          >
                            {track.title}
                          </span>
                          {track.version && track.version !== 'Original' && (
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[9.5px] font-mono font-medium bg-[#f59e0b]/15 text-[#ffc174] border border-[#f59e0b]/25 shrink-0">
                              {track.version}
                            </span>
                          )}
                          {isCurrent && (
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded-full bg-[#f59e0b]/20 text-[9px] font-mono text-[#ffc174] border border-[#f59e0b]/30 shrink-0 font-medium">
                              Now
                            </span>
                          )}
                        </div>

                        {/* Artist & Movie */}
                        <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-[#a08e7a] font-sans truncate mt-0.5">
                          <span className="truncate text-[#d8c3ad]/90 font-medium">
                            {track.artist}
                          </span>
                          {track.movie && <span>•</span>}
                          {track.movie && (
                            <span className="text-[#a08e7a] truncate">
                              {track.movie}
                            </span>
                          )}
                        </div>

                        {/* Rich Metadata Badges: #042 • 2025 • Hindi */}
                        <div className="flex items-center gap-1.5 text-[9.5px] font-mono text-[#a08e7a]/70 mt-0.5">
                          <span>#{orderFormatted}</span>
                          <span>•</span>
                          <span>{track.year}</span>
                          <span>•</span>
                          <span className="text-[#d8c3ad]/80">{track.language}</span>
                          {track.isGaneshPuja && (
                            <>
                              <span>•</span>
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-[#f97316]/20 text-[9px] font-sans text-[#fdba74] border border-[#f97316]/35 shrink-0 font-medium shadow-[0_0_8px_rgba(249,115,22,0.2)]">
                                🪔 Ganesh Puja
                              </span>
                            </>
                          )}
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
        </div>

        {/* Modal Bottom Bar */}
        <div className="px-5 sm:px-6 py-2 border-t border-white/[0.06] bg-[#17130f]/95 flex items-center justify-between text-[10.5px] text-[#a08e7a] flex-shrink-0">
          <div className="font-mono">
            {filteredTracks.length} of {TRACKS.length} tracks shown
          </div>
          <div className="font-sans">
            Press <kbd className="px-1.5 py-0.5 bg-white/[0.08] rounded text-[#d8c3ad] font-mono text-[9.5px]">ESC</kbd> to close
          </div>
        </div>
      </motion.div>

      {/* Song Suggestion Modal (Opens seamlessly on top of Playlist) */}
      <SongSuggestionModal
        isOpen={isSuggestModalOpen}
        onClose={() => setIsSuggestModalOpen(false)}
      />
    </div>
  );

  // Helper renderer for desktop sidebar items
  function renderSidebarCategory(cat: CategoryDef) {
    const isSelected = selectedCategoryId === cat.id;
    const isCurrentlyPlayingCat = queueContext === cat.label;
    const count = categoryCounts[cat.id] || 0;

    return (
      <div
        key={cat.id}
        onClick={() => setSelectedCategoryId(cat.id)}
        className={`group w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center justify-between cursor-pointer ${
          isSelected
            ? 'bg-[#f59e0b]/18 text-[#ffc174] font-semibold border-l-2 border-[#f59e0b] shadow-[0_0_10px_rgba(245,158,11,0.12)]'
            : 'text-[#d8c3ad]/75 hover:text-[#eae1da] hover:bg-white/[0.03]'
        }`}
      >
        <span className="truncate pr-1">{cat.label}</span>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
              isSelected ? 'bg-[#f59e0b]/30 text-[#ffc174]' : 'bg-black/40 text-[#a08e7a]'
            }`}
          >
            {count}
          </span>
          <button
            type="button"
            onClick={(e) => handlePlayCategory(cat, e)}
            title={isRandom ? `Play ${cat.label} shuffled` : `Play ${cat.label} in order`}
            aria-label={`Play ${cat.label} category`}
            className={`w-5 h-5 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              isCurrentlyPlayingCat
                ? 'bg-[#f59e0b] text-black shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                : 'opacity-0 group-hover:opacity-100 hover:bg-[#f59e0b]/30 text-[#ffc174] bg-white/[0.06]'
            }`}
          >
            {isCurrentlyPlayingCat && isPlaying ? (
              <Volume2 className="w-2.5 h-2.5 animate-pulse" />
            ) : (
              <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
            )}
          </button>
        </div>
      </div>
    );
  }
};
