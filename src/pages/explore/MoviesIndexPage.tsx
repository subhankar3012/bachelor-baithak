import React, { useState, useMemo, useEffect } from 'react';
import { Film, Search, ArrowRight } from 'lucide-react';
import { Link } from '../../router/Router';
import { getAllMovies } from '../../utils/musicData';
import { updateSeo } from '../../utils/seo';
import { AdBanner } from '../../components/ads';

export const MoviesIndexPage: React.FC = () => {
  const allMovies = useMemo(() => getAllMovies(), []);
  const [search, setSearch] = useState('');

  useEffect(() => {
    updateSeo({
      title: 'Indian Movies & Soundtracks | Bachelor Baithak',
      description: 'Browse movies and their songs in the Bachelor Baithak music library. Find songs from Bollywood and regional Indian movies by movie name, artist and language.',
      path: '/explore/movies',
      type: 'website',
    });
  }, [allMovies.length]);

  const filteredMovies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allMovies;

    return allMovies.filter((m) => {
      const matchTitle = m.title.toLowerCase().includes(q);
      const matchArtist = m.artists.some((a) => a.toLowerCase().includes(q));
      const matchYear = m.year?.toLowerCase().includes(q);
      return matchTitle || matchArtist || matchYear;
    });
  }, [allMovies, search]);

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-stone-300 transition-colors">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="hover:text-stone-300 transition-colors">Explore</Link>
        <span className="text-stone-600">/</span>
        <span className="text-stone-300 font-medium">Movies</span>
      </nav>

      {/* ─── Header ─── */}
      <div className="border-b border-stone-800 pb-4 space-y-2">
        <div className="text-[11px] font-sans font-medium uppercase tracking-wider text-amber-400">
          Movies & Soundtracks
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-medium text-stone-100">
          Indian Movies & Soundtracks
        </h1>
        <p className="text-xs sm:text-sm font-sans text-stone-400 leading-relaxed max-w-3xl">
          Browse movies and their songs in the Bachelor Baithak music library. Find songs from Bollywood and regional Indian movies by movie name, artist and language.
        </p>
        <p className="text-xs font-sans text-stone-400 pt-1">
          Showing <strong className="text-stone-200 font-mono">{filteredMovies.length}</strong> of <span className="font-mono">{allMovies.length}</span> movies
        </p>
      </div>

      {/* ─── Search Bar ─── */}
      <div className="border border-stone-800 bg-[#14100c] p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search movie or album title..."
            className="w-full pl-9 pr-4 py-2 border border-stone-700 bg-stone-900/90 text-stone-100 text-xs font-sans placeholder:text-stone-500 focus:outline-none focus:border-[#f59e0b]"
          />
        </div>
      </div>

      {/* ─── In-Between Ad: Above Movies Grid ─── */}
      <div className="flex justify-center items-center w-full py-1 overflow-hidden">
        <div className="hidden md:flex justify-center w-full">
          <AdBanner format="728x90" showLabel={true} />
        </div>
        <div className="flex md:hidden justify-center w-full">
          <AdBanner format="300x250" showLabel={true} />
        </div>
      </div>

      {/* ─── Movies Grid (Boxed / Rectangular) ─── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 xs:gap-3 sm:gap-4">
        {filteredMovies.map((movie, idx) => (
          <React.Fragment key={movie.slug}>
            {idx > 0 && idx % 15 === 0 && (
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
              href={`/explore/movies/${movie.slug}`}
              className="border border-stone-800 bg-[#14100c] hover:border-stone-700 hover:bg-stone-900/50 transition-all flex flex-col group"
            >
            <div className="aspect-square border-b border-stone-800 bg-stone-900 overflow-hidden relative">
              <img
                src={movie.cover}
                alt={`${movie.title} movie songs on Bachelor Baithak`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
              <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/80 text-[10px] font-mono text-amber-300">
                {movie.songCount} {movie.songCount === 1 ? 'song' : 'songs'}
              </div>
            </div>

            <div className="p-3 flex-1 flex flex-col justify-between">
              <div>
                <div className="font-medium font-sans text-stone-200 text-xs sm:text-sm line-clamp-1 group-hover:text-[#ffc174] transition-colors">
                  {movie.title}
                </div>
                <div className="text-xs font-sans text-stone-400 mt-1 flex items-center gap-1.5">
                  {movie.year && <span className="font-mono text-stone-400">{movie.year}</span>}
                  {movie.language && (
                    <>
                      <span className="text-stone-600">•</span>
                      <span>{movie.language}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-stone-800/60 flex items-center justify-between text-xs font-sans text-stone-400 group-hover:text-amber-400">
                <span>View Movie Songs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </Link>
        </React.Fragment>
      ))}
      </div>

      {filteredMovies.length === 0 && (
        <div className="p-8 text-center border border-stone-800 bg-stone-900/30 text-stone-400 font-mono text-xs">
          No movies found matching your search.
        </div>
      )}
    </div>
  );
};
