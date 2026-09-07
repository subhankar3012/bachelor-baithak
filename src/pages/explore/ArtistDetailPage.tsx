import React, { useEffect, useMemo } from 'react';
import { Users, Music, Film, Globe, Play, ArrowLeft } from 'lucide-react';
import { Link } from '../../router/Router';
import { getArtistBySlug, slugify, getArtistSeoDescription } from '../../utils/musicData';
import { SongTable } from '../../components/explore/SongTable';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { updateSeo } from '../../utils/seo';

interface ArtistDetailPageProps {
  slug: string;
}

export const ArtistDetailPage: React.FC<ArtistDetailPageProps> = ({ slug }) => {
  const { playCustomQueue } = useAudio();
  const artist = useMemo(() => getArtistBySlug(slug), [slug]);

  useEffect(() => {
    if (!artist) {
      updateSeo({
        title: 'Artist Not Found | Bachelor Baithak',
        description: 'The requested artist could not be found in the Bachelor Baithak catalog.',
        path: `/explore/artists/${slug}`,
        noIndex: true,
      });
      return;
    }

    const titleStr = `${artist.name} Songs | Bachelor Baithak`;
    const descStr = getArtistSeoDescription(artist);

    updateSeo({
      title: titleStr,
      description: descStr,
      path: `/explore/artists/${slug}`,
      image: artist.representativeCover,
      type: 'website',
      schema: {
        '@type': 'MusicGroup',
        name: artist.name,
        numTracks: artist.songCount,
      },
    });
  }, [artist, slug]);

  if (!artist) {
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
        <h1 className="font-display text-2xl text-stone-100">Artist Not Found</h1>
        <p className="text-xs font-sans text-stone-400">
          We couldn&apos;t find an artist matching &ldquo;{slug}&rdquo; in our catalog.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/explore/artists"
            className="inline-block px-5 py-2.5 bg-amber-500 text-stone-950 font-sans font-medium text-xs hover:bg-amber-400 transition-colors"
          >
            ← Back to All Artists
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
    if (artist.tracks.length === 0) return;
    const indices = artist.tracks.map((t) => t.order - 1);
    const hasGanesh = artist.tracks.some((t) => t.isGaneshPuja);
    playCustomQueue(indices, indices[0], `${artist.name} Tracks`, hasGanesh);
  };

  return (
    <div className="space-y-8">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-amber-300 transition-colors">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="hover:text-amber-300 transition-colors">Explore</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore/artists" className="hover:text-amber-300 transition-colors">Artists</Link>
        <span className="text-stone-600">/</span>
        <span className="text-amber-400 truncate">{artist.name}</span>
      </nav>

      {/* ─── Hero Artist Header (Boxed & Editorial) ─── */}
      <div className="border border-stone-800 bg-[#14100c] p-4 xs:p-6 sm:p-8 lg:p-10 flex flex-col sm:flex-row lg:grid lg:grid-cols-[240px_1fr] xl:grid-cols-[260px_1fr] gap-5 sm:gap-6 lg:gap-10 items-start">
        <div className="w-28 h-28 xs:w-36 xs:h-36 sm:w-40 sm:h-40 lg:w-[240px] lg:h-[240px] xl:w-[260px] xl:h-[260px] border border-stone-700 bg-stone-900 shrink-0 overflow-hidden shadow-xl mx-auto sm:mx-0">
          <img
            src={artist.representativeCover}
            alt={`${artist.name} — Indian music artist profile on Bachelor Baithak`}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 space-y-3 lg:space-y-4 w-full">
          <div className="text-[11px] font-sans font-medium uppercase tracking-wider text-amber-400">
            Featured Artist Profile
          </div>

          <h1 className="font-display text-2xl xs:text-3xl sm:text-4xl lg:text-5xl font-medium text-stone-100 leading-tight">
            {artist.name} Songs
          </h1>

          {/* Natural SEO narrative */}
          <p className="text-xs sm:text-sm lg:text-base font-sans text-stone-300 leading-relaxed max-w-3xl">
            {getArtistSeoDescription(artist)}
          </p>

          <div className="flex flex-wrap items-center gap-1.5 xs:gap-2 pt-1 text-xs font-sans">
            {artist.languages.map((lang) => (
              <Link
                key={lang}
                href={`/explore/languages/${slugify(lang)}`}
                className="px-2.5 py-0.5 border border-stone-800 bg-stone-900 text-stone-300 hover:text-amber-300 hover:border-amber-500/40 text-[11px] transition-colors"
              >
                {lang} Music
              </Link>
            ))}
          </div>

          <div className="pt-2 lg:pt-4">
            <button
              type="button"
              onClick={handlePlayAll}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 w-full sm:w-auto lg:w-auto px-5 lg:px-8 py-2.5 border border-[#f59e0b] bg-[#f59e0b] hover:bg-amber-400 active:scale-98 text-stone-950 font-sans text-xs font-semibold transition-all cursor-pointer shadow-sm"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play All {artist.name} Songs ({artist.songCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── Songs Table ─── */}
      <div className="space-y-4">
        <div className="border-b border-stone-800 pb-2 flex items-center justify-between">
          <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100 flex items-center gap-2.5">
            <Music className="w-4 h-4 text-[#f59e0b]" />
            <span>Songs by {artist.name} in Bachelor Baithak</span>
          </h2>
          <span className="text-xs font-sans text-stone-400"><strong className="font-mono text-stone-300 font-normal">{artist.tracks.length}</strong> tracks</span>
        </div>

        <SongTable tracks={artist.tracks} contextName={`${artist.name} Songs`} />
      </div>

      {/* ─── Movies & Soundtracks Featuring this Artist ─── */}
      {artist.movies.length > 0 && (
        <div className="space-y-4">
          <div className="border-b border-stone-800 pb-2">
            <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100 flex items-center gap-2.5">
              <Film className="w-4 h-4 text-[#f59e0b]" />
              <span>Movie Soundtracks & Albums Featuring {artist.name}</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {artist.movies.map((movie) => (
              <Link
                key={movie}
                href={`/explore/movies/${slugify(movie)}`}
                className="p-3 border border-stone-800 bg-[#14100c] hover:border-stone-700 hover:bg-stone-900/60 transition-colors block group"
              >
                <div className="text-xs font-sans font-medium text-stone-200 truncate group-hover:text-[#ffc174] transition-colors">
                  {movie}
                </div>
                <div className="text-xs font-sans text-stone-400 mt-1 flex items-center gap-1">
                  <span>Soundtrack</span>
                  <span>→</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
