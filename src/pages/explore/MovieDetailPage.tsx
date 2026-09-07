import React, { useEffect, useMemo } from 'react';
import { Film, Calendar, Globe, Play, ArrowLeft, Users } from 'lucide-react';
import { Link } from '../../router/Router';
import { getMovieBySlug, slugify, getMovieSeoDescription } from '../../utils/musicData';
import { SongTable } from '../../components/explore/SongTable';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { updateSeo } from '../../utils/seo';

interface MovieDetailPageProps {
  slug: string;
}

export const MovieDetailPage: React.FC<MovieDetailPageProps> = ({ slug }) => {
  const { playCustomQueue } = useAudio();
  const movie = useMemo(() => getMovieBySlug(slug), [slug]);

  useEffect(() => {
    if (!movie) {
      updateSeo({
        title: 'Soundtrack Not Found | Bachelor Baithak',
        description: 'The requested movie soundtrack could not be found in the Bachelor Baithak music catalog.',
        path: `/explore/movies/${slug}`,
        noIndex: true,
      });
      return;
    }

    const titleStr = `${movie.title} Songs & Soundtrack | Bachelor Baithak`;
    const descStr = getMovieSeoDescription(movie);

    updateSeo({
      title: titleStr,
      description: descStr,
      path: `/explore/movies/${slug}`,
      image: movie.cover,
      type: 'website',
      schema: {
        '@type': 'MusicAlbum',
        name: movie.title,
        numTracks: movie.songCount,
      },
    });
  }, [movie, slug]);

  if (!movie) {
    return (
      <div className="max-w-xl mx-auto border border-stone-800 bg-[#14100c] p-8 sm:p-12 text-center space-y-4 my-8">
        <Link href="/" className="inline-flex items-center gap-2.5 justify-center group focus:outline-none" aria-label="Bachelor Baithak Home">
          <picture className="shrink-0">
            <source srcSet="/assets/bb_initials.webp" type="image/webp" />
            <img
              src="/assets/bb_initials.png"
              alt="Bachelor Baithak"
              className="h-10 w-auto object-contain mx-auto"
              width={48}
              height={36}
            />
          </picture>
        </Link>
        <h1 className="font-display text-2xl text-stone-100">Soundtrack Not Found</h1>
        <p className="text-xs font-sans text-stone-400">
          We couldn&apos;t find a soundtrack matching &ldquo;{slug}&rdquo; in our catalog.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/explore/movies"
            className="inline-block px-5 py-2.5 bg-amber-500 text-stone-950 font-sans font-medium text-xs hover:bg-amber-400 transition-colors"
          >
            ← Back to All Movies
          </Link>
          <Link
            href="/"
            className="inline-block px-5 py-2.5 border border-stone-700 text-stone-300 hover:text-white text-xs font-sans font-medium transition-colors"
          >
            Open Baithak
          </Link>
        </div>
      </div>
    );
  }

  const handlePlayAll = () => {
    if (movie.tracks.length === 0) return;
    const indices = movie.tracks.map((t) => t.order - 1);
    const hasGanesh = movie.tracks.some((t) => t.isGaneshPuja);
    playCustomQueue(indices, indices[0], `${movie.title} Soundtrack`, hasGanesh);
  };

  return (
    <div className="space-y-8">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-amber-300 transition-colors">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="hover:text-amber-300 transition-colors">Explore</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore/movies" className="hover:text-amber-300 transition-colors">Soundtracks</Link>
        <span className="text-stone-600">/</span>
        <span className="text-amber-400 truncate">{movie.title}</span>
      </nav>

      {/* ─── Hero Movie Header (Boxed & Editorial) ─── */}
      <div className="border border-stone-800 bg-[#14100c] p-4 xs:p-6 sm:p-8 lg:p-10 flex flex-col sm:flex-row lg:grid lg:grid-cols-[240px_1fr] xl:grid-cols-[260px_1fr] gap-5 sm:gap-6 lg:gap-10 items-start">
        <div className="w-32 h-32 xs:w-36 xs:h-36 sm:w-44 sm:h-44 lg:w-[240px] lg:h-[240px] xl:w-[260px] xl:h-[260px] border border-stone-700 bg-stone-900 shrink-0 overflow-hidden shadow-xl mx-auto sm:mx-0">
          <img
            src={movie.cover}
            alt={`${movie.title} soundtrack album cover (${movie.year || 'OST'}) on Bachelor Baithak`}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 space-y-3 lg:space-y-4 w-full">
          <div className="text-[11px] font-sans font-medium uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5" />
            <span>Soundtrack Album</span>
          </div>

          <h1 className="font-display text-2xl xs:text-3xl sm:text-4xl lg:text-5xl font-medium text-stone-100 leading-tight">
            {movie.title} Songs & Soundtrack
          </h1>

          {/* Natural SEO narrative */}
          <p className="text-xs sm:text-sm lg:text-base font-sans text-stone-300 leading-relaxed max-w-3xl">
            {getMovieSeoDescription(movie)}
          </p>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs lg:text-sm font-sans text-stone-400">
            {movie.year && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-stone-500" />
                <span className="font-mono text-stone-300">{movie.year}</span>
              </span>
            )}
            {movie.language && (
              <Link
                href={`/explore/languages/${slugify(movie.language)}`}
                className="flex items-center gap-1 hover:text-amber-300 transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-stone-500" />
                <span>{movie.language} Music</span>
              </Link>
            )}
            <span className="text-stone-600">•</span>
            <span><strong className="font-mono text-stone-300 font-normal">{movie.songCount}</strong> {movie.songCount === 1 ? 'track' : 'tracks'}</span>
          </div>

          <div className="pt-2 lg:pt-4">
            <button
              type="button"
              onClick={handlePlayAll}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 w-full sm:w-auto lg:w-auto px-5 lg:px-8 py-2.5 border border-[#f59e0b] bg-[#f59e0b] hover:bg-amber-400 active:scale-98 text-stone-950 font-sans text-xs font-semibold transition-all cursor-pointer shadow-sm"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Entire Soundtrack ({movie.songCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── Soundtrack Songs ─── */}
      <div className="space-y-4">
        <div className="border-b border-stone-800 pb-2">
          <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
            Songs from {movie.title} Film Soundtrack
          </h2>
        </div>

        <SongTable tracks={movie.tracks} showMovie={false} contextName={`${movie.title} Soundtrack`} />
      </div>

      {/* ─── Featured Artists on this Soundtrack ─── */}
      {movie.artists.length > 0 && (
        <div className="space-y-3">
          <div className="border-b border-stone-800 pb-2">
            <h3 className="font-display text-base sm:text-lg font-medium text-stone-100 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#f59e0b]" />
              <span>Featured Artists & Singers on {movie.title}</span>
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            {movie.artists.map((artist) => (
              <Link
                key={artist}
                href={`/explore/artists/${slugify(artist)}`}
                className="px-3 py-1.5 border border-stone-800 bg-[#14100c] hover:border-stone-700 text-xs font-sans text-stone-300 hover:text-[#ffc174] transition-colors"
              >
                {artist}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
