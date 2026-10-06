import React from 'react';
import { getAllGenres } from '../../utils/musicData';
import { setExploreSEO } from '../../utils/seo';
import { Link } from '../../router/Router';
import { AdBanner } from '../../components/ads';

export const GenresIndexPage: React.FC = () => {
  const genres = getAllGenres();

  setExploreSEO({
    title: 'Indian Music Genres | Bachelor Baithak',
    description: 'Browse songs by music genre in the Bachelor Baithak library. Find Bollywood, devotional, South Indian, Odia folk-pop, party and other available music categories.',
    canonicalPath: '/explore/genres',
  });

  return (
    <div className="space-y-8">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-stone-300 transition-colors">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="hover:text-stone-300 transition-colors">Explore</Link>
        <span className="text-stone-600">/</span>
        <span className="text-stone-300 font-medium">Genres</span>
      </nav>

      {/* Header */}
      <div className="border border-stone-800 bg-[#14100c] p-6 sm:p-8 space-y-2">
        <div className="inline-block px-2.5 py-1 text-[11px] font-sans font-medium tracking-wider uppercase bg-amber-500/10 text-amber-300 border border-amber-500/30">
          Music Genres
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-medium text-stone-100 tracking-tight">
          Indian Music Genres
        </h1>
        <p className="text-xs sm:text-sm font-sans text-stone-400 max-w-2xl leading-relaxed">
          Browse songs by music genre in the Bachelor Baithak library. Find Bollywood, devotional, South Indian, Odia folk-pop, party and other available music categories.
        </p>
      </div>

      {/* ─── In-Between Ad: Above Genres Grid ─── */}
      <div className="flex justify-center items-center w-full py-1 overflow-hidden">
        <div className="hidden md:flex justify-center w-full">
          <AdBanner format="728x90" showLabel={true} />
        </div>
        <div className="flex md:hidden justify-center w-full">
          <AdBanner format="300x250" showLabel={true} />
        </div>
      </div>

      {/* Genres Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {genres.map((genre) => (
          <Link
            key={genre.slug}
            href={`/explore/genres/${genre.slug}`}
            className="group flex flex-col justify-between p-6 border border-stone-800 bg-[#14100c] hover:border-amber-500/50 hover:bg-[#1c1815] transition-all duration-200"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-sans text-stone-400">
                  <strong className="font-mono text-amber-400 font-normal">{genre.tracks.length}</strong> Songs
                </span>
                <span className="text-xs font-sans text-stone-400 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all">
                  View Songs →
                </span>
              </div>
              <h2 className="text-xl font-display font-medium text-stone-100 group-hover:text-amber-200 transition-colors">
                {genre.title}
              </h2>
              <p className="mt-2.5 text-xs font-sans text-stone-400 leading-relaxed line-clamp-3">
                {genre.description}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-stone-800/80 flex items-center justify-between text-xs font-sans text-stone-400">
              <span>Music Category</span>
              <span className="text-amber-400 font-medium">View Songs</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};
