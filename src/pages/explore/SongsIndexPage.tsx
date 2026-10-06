import React, { useState, useMemo, useEffect } from 'react';
import { Music, Search, Filter, Play } from 'lucide-react';
import { Link } from '../../router/Router';
import { getAllSongs } from '../../utils/musicData';
import { SongTable } from '../../components/explore/SongTable';
import { updateSeo } from '../../utils/seo';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { AdBanner } from '../../components/ads';

export const SongsIndexPage: React.FC = () => {
  const { playCustomQueue } = useAudio();
  const allSongs = useMemo(() => getAllSongs(), []);

  const [search, setSearch] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedCollection, setSelectedCollection] = useState<string>('all');

  useEffect(() => {
    updateSeo({
      title: 'Indian Songs & MP3 Songs | Bachelor Baithak',
      description: 'Browse Indian songs from the Bachelor Baithak music library. Find Hindi, Tamil, Telugu, Odia, Malayalam, Kannada and other songs by song name, artist, movie, language and year.',
      path: '/explore/songs',
      type: 'website',
    });
  }, [allSongs.length]);

  const languages = useMemo(() => {
    return Array.from(new Set(allSongs.map((t) => t.language).filter(Boolean)));
  }, [allSongs]);

  const years = useMemo(() => {
    return Array.from(new Set(allSongs.map((t) => t.year).filter(Boolean))).sort(
      (a, b) => parseInt(b, 10) - parseInt(a, 10)
    );
  }, [allSongs]);

  const filteredSongs = useMemo(() => {
    return allSongs.filter((track) => {
      // 1. Search Query
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchTitle = track.title.toLowerCase().includes(q);
        const matchArtist = track.artist?.toLowerCase().includes(q);
        const matchMovie = track.movie?.toLowerCase().includes(q) || track.album?.toLowerCase().includes(q);
        const matchOrder = String(track.order).includes(q) || `#${track.order}`.includes(q);
        if (!matchTitle && !matchArtist && !matchMovie && !matchOrder) {
          return false;
        }
      }

      // 2. Language Filter
      if (selectedLanguage !== 'all' && track.language !== selectedLanguage) {
        return false;
      }

      // 3. Year Filter
      if (selectedYear !== 'all' && track.year !== selectedYear) {
        return false;
      }

      // 4. Collection Filter
      if (selectedCollection === 'normal' && track.isGaneshPuja) {
        return false;
      }
      if (selectedCollection === 'ganesh' && !track.isGaneshPuja) {
        return false;
      }

      return true;
    });
  }, [allSongs, search, selectedLanguage, selectedYear, selectedCollection]);

  const handlePlayAll = () => {
    if (filteredSongs.length === 0) return;
    const indices = filteredSongs.map((t) => t.order - 1);
    playCustomQueue(indices, indices[0], 'Songs Filter', selectedCollection === 'ganesh');
  };

  return (
    <div className="space-y-6">
      {/* ─── Breadcrumbs ─── */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-amber-300 transition-colors">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="hover:text-amber-300 transition-colors">Explore</Link>
        <span className="text-stone-600">/</span>
        <span className="text-amber-400">Songs</span>
      </nav>

      {/* ─── Header ─── */}
      <div className="border-b border-stone-800 pb-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-sans font-medium uppercase tracking-wider text-amber-400 mb-1">
              Songs Library
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-stone-100">
              Indian Songs & MP3 Songs
            </h1>
            <p className="text-xs font-sans text-stone-400 mt-1">
              Showing <strong className="text-amber-400 font-mono">{filteredSongs.length}</strong> of <span className="font-mono">{allSongs.length}</span> songs
            </p>
          </div>

          {filteredSongs.length > 0 && (
            <button
              type="button"
              onClick={handlePlayAll}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#f59e0b] bg-[#f59e0b] hover:bg-amber-400 active:scale-98 text-stone-950 text-xs font-sans font-semibold transition-all cursor-pointer w-full sm:w-auto shrink-0 shadow-sm"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Songs ({filteredSongs.length})</span>
            </button>
          )}
        </div>

        <p className="text-xs text-stone-400 font-sans leading-relaxed max-w-3xl">
          Browse Indian songs from the Bachelor Baithak music library. Find Hindi, Tamil, Telugu, Odia, Malayalam, Kannada and other songs by song name, artist, movie, language and year.
        </p>
      </div>

      {/* ─── Filter Controls (Rectangular / Boxed) ─── */}
      <div className="border border-stone-800 bg-[#14100c] p-3.5 xs:p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5 sm:gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by song, artist, movie, or track number..."
              className="w-full pl-9 pr-3 py-2 border border-stone-700 bg-stone-900/90 text-stone-100 text-xs font-sans placeholder:text-stone-500 focus:outline-none focus:border-[#f59e0b]"
            />
          </div>

          {/* Selectors (Responsive Grid on Mobile) */}
          <div className="grid grid-cols-1 xs:grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 text-xs font-sans">
            {/* Language */}
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              aria-label="Filter by language"
              className="w-full sm:w-auto px-2.5 py-2 border border-stone-700 bg-stone-900 text-stone-300 focus:outline-none focus:border-[#f59e0b]"
            >
              <option value="all">All Languages</option>
              {languages.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>

            {/* Year */}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              aria-label="Filter by year"
              className="w-full sm:w-auto px-2.5 py-2 border border-stone-700 bg-stone-900 text-stone-300 focus:outline-none focus:border-[#f59e0b]"
            >
              <option value="all">All Years</option>
              {years.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            {/* Collection */}
            <select
              value={selectedCollection}
              onChange={(e) => setSelectedCollection(e.target.value)}
              aria-label="Filter by collection"
              className="w-full sm:w-auto px-2.5 py-2 border border-stone-700 bg-stone-900 text-stone-300 focus:outline-none focus:border-[#f59e0b]"
            >
              <option value="all">All Songs</option>
              <option value="normal">Baithak Songs (204)</option>
              <option value="ganesh">Ganesh Puja Songs (69)</option>
            </select>
          </div>
        </div>
      </div>

      {/* ─── In-Between Ad: Above Songs Table ─── */}
      <div className="flex justify-center items-center w-full py-1 overflow-hidden">
        <div className="hidden md:flex justify-center w-full">
          <AdBanner format="728x90" showLabel={true} />
        </div>
        <div className="flex md:hidden justify-center w-full">
          <AdBanner format="300x250" showLabel={true} />
        </div>
      </div>

      {/* ─── Songs Table ─── */}
      <SongTable tracks={filteredSongs} contextName="Indian Songs" />
    </div>
  );
};
