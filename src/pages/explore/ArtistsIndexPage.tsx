import React, { useState, useMemo, useEffect } from 'react';
import { Users, Search, Music, ArrowRight } from 'lucide-react';
import { Link } from '../../router/Router';
import { getAllArtists } from '../../utils/musicData';
import { updateSeo } from '../../utils/seo';
import { AdBanner } from '../../components/ads';

export const ArtistsIndexPage: React.FC = () => {
  const allArtists = useMemo(() => getAllArtists(), []);
  const [search, setSearch] = useState('');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');

  useEffect(() => {
    updateSeo({
      title: 'Indian Singers & Artists | Bachelor Baithak',
      description: 'Browse singers and music artists in the Bachelor Baithak library. Open an artist to find their songs, movies and other music available on Bachelor Baithak.',
      path: '/explore/artists',
      type: 'website',
    });
  }, [allArtists.length]);

  const alphabet = useMemo(() => {
    const letters = new Set<string>();
    allArtists.forEach((a) => {
      const first = a.name.charAt(0).toUpperCase();
      if (/[A-Z]/.test(first)) {
        letters.add(first);
      } else {
        letters.add('#');
      }
    });
    return ['ALL', ...Array.from(letters).sort()];
  }, [allArtists]);

  const filteredArtists = useMemo(() => {
    const q = search.trim().toLowerCase();

    return allArtists.filter((a) => {
      if (q && !a.name.toLowerCase().includes(q)) {
        return false;
      }

      if (selectedLetter !== 'ALL') {
        const first = a.name.charAt(0).toUpperCase();
        if (selectedLetter === '#' && /[A-Z]/.test(first)) return false;
        if (selectedLetter !== '#' && first !== selectedLetter) return false;
      }

      return true;
    });
  }, [allArtists, search, selectedLetter]);

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-stone-300 transition-colors">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="hover:text-stone-300 transition-colors">Explore</Link>
        <span className="text-stone-600">/</span>
        <span className="text-stone-300 font-medium">Artists</span>
      </nav>

      {/* ─── Header ─── */}
      <div className="border-b border-stone-800 pb-4 space-y-2">
        <div className="text-[11px] font-sans font-medium uppercase tracking-wider text-amber-400">
          Singers & Artists
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-medium text-stone-100">
          Indian Singers & Artists
        </h1>
        <p className="text-xs sm:text-sm font-sans text-stone-400 leading-relaxed max-w-3xl">
          Browse singers and music artists in the Bachelor Baithak library. Open an artist to find their songs, movies and other music available on Bachelor Baithak.
        </p>
        <p className="text-xs font-sans text-stone-400 pt-1">
          Showing <strong className="text-stone-200 font-mono">{filteredArtists.length}</strong> of <span className="font-mono">{allArtists.length}</span> artists
        </p>
      </div>

      {/* ─── Search & Alphabetical Bar ─── */}
      <div className="border border-stone-800 bg-[#14100c] p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search artist or singer by name..."
            className="w-full pl-9 pr-4 py-2 border border-stone-700 bg-stone-900/90 text-stone-100 text-xs font-sans placeholder:text-stone-500 focus:outline-none focus:border-[#f59e0b]"
          />
        </div>

        {/* Alphabet Jump */}
        <div className="flex flex-wrap items-center gap-1 text-xs font-sans pt-1">
          {alphabet.map((letter) => (
            <button
              key={letter}
              type="button"
              onClick={() => setSelectedLetter(letter)}
              className={`px-2 py-1 border transition-colors cursor-pointer ${
                selectedLetter === letter
                  ? 'border-[#f59e0b] bg-[#f59e0b]/15 text-[#ffc174] font-semibold'
                  : 'border-stone-800 bg-stone-900/50 text-stone-400 hover:text-stone-200'
              }`}
            >
              {letter}
            </button>
          ))}
        </div>
      </div>

      {/* ─── In-Between Ad: Above Artists Grid ─── */}
      <div className="flex justify-center items-center w-full py-1 overflow-hidden">
        <div className="hidden md:flex justify-center w-full">
          <AdBanner format="728x90" showLabel={true} />
        </div>
        <div className="flex md:hidden justify-center w-full">
          <AdBanner format="300x250" showLabel={true} />
        </div>
      </div>

      {/* ─── Artists Grid (Boxed / Rectangular) ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {filteredArtists.map((artist, idx) => (
          <React.Fragment key={artist.slug}>
            {idx > 0 && idx % 16 === 0 && (
              <div className="col-span-full py-3 flex justify-center items-center overflow-hidden">
                <div className="hidden md:flex justify-center w-full">
                  <AdBanner format="728x90" showLabel={true} />
                </div>
                <div className="flex md:hidden justify-center w-full">
                  <AdBanner format="300x250" showLabel={true} />
                </div>
              </div>
            )}
            <Link
              href={`/explore/artists/${artist.slug}`}
              className="border border-stone-800 bg-[#14100c] hover:border-stone-700 hover:bg-stone-900/60 p-3.5 flex items-center gap-3.5 transition-all group"
            >
            <div className="w-12 h-12 border border-stone-800 bg-stone-900 overflow-hidden shrink-0">
              <img
                src={artist.representativeCover}
                alt={`${artist.name} songs on Bachelor Baithak`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                loading="lazy"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
                }}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="font-medium font-sans text-stone-200 text-sm truncate group-hover:text-[#ffc174] transition-colors">
                {artist.name}
              </div>
              <div className="text-xs font-sans text-stone-400 mt-0.5 flex items-center gap-1.5">
                <span><strong className="font-mono text-stone-400 font-normal">{artist.songCount}</strong> {artist.songCount === 1 ? 'song' : 'songs'}</span>
                {artist.languages.length > 0 && (
                  <>
                    <span className="text-stone-600">•</span>
                    <span className="truncate">{artist.languages[0]}</span>
                  </>
                )}
              </div>
            </div>

            <ArrowRight className="w-4 h-4 text-stone-600 group-hover:text-[#f59e0b] transition-colors shrink-0" />
          </Link>
        </React.Fragment>
      ))}
      </div>

      {filteredArtists.length === 0 && (
        <div className="p-8 text-center border border-stone-800 bg-stone-900/30 text-stone-400 font-mono text-xs">
          No artists found matching your search.
        </div>
      )}
    </div>
  );
};
