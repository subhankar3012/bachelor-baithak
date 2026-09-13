import React, { useEffect, useMemo } from 'react';
import { ListMusic, Play, Shuffle, Clock, ArrowLeft, Sparkles } from 'lucide-react';
import { Link } from '../../router/Router';
import { getPlaylistBySlug, getCuratedPlaylists } from '../../utils/musicData';
import { SongTable } from '../../components/explore/SongTable';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { updateSeo } from '../../utils/seo';

interface PlaylistDetailPageProps {
  slug: string;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor((seconds || 0) / 60);
  const hours = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  if (hours > 0) {
    return `${hours}h ${remainingMins}m`;
  }
  return `${mins}m`;
}

export const PlaylistDetailPage: React.FC<PlaylistDetailPageProps> = ({ slug }) => {
  const { playCustomQueue, setRandom } = useAudio();
  const playlist = useMemo(() => getPlaylistBySlug(slug), [slug]);
  const otherPlaylists = useMemo(() => {
    return getCuratedPlaylists().filter((p) => p.slug !== slug).slice(0, 3);
  }, [slug]);

  useEffect(() => {
    if (!playlist) {
      updateSeo({
        title: 'Playlist Not Found | Bachelor Baithak',
        description: 'The requested playlist could not be found in the Bachelor Baithak music library.',
        path: `/explore/playlists/${slug}`,
        noIndex: true,
      });
      return;
    }

    const titleStr = `${playlist.title} | Indian Music Playlist | Bachelor Baithak`;
    const descStr = `${playlist.description} Featuring ${playlist.tracks.length} songs on Bachelor Baithak.`;

    updateSeo({
      title: titleStr,
      description: descStr,
      path: `/explore/playlists/${slug}`,
      image: playlist.cover,
      type: 'music.playlist',
      schema: {
        '@type': 'MusicPlaylist',
        name: playlist.title,
        description: playlist.description,
        numTracks: playlist.tracks.length,
      },
    });
  }, [playlist, slug]);

  if (!playlist) {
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
        <h1 className="font-display text-2xl text-stone-100">Playlist Not Found</h1>
        <p className="text-xs font-sans text-stone-400">
          We couldn&apos;t find playlist &ldquo;{slug}&rdquo; in the Bachelor Baithak music library.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/explore/playlists"
            className="inline-block px-5 py-2.5 bg-amber-500 text-stone-950 font-sans font-medium text-xs hover:bg-amber-400 transition-colors"
          >
            ← Back to All Playlists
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

  const handlePlayAll = (shuffle = false) => {
    if (playlist.tracks.length === 0) return;
    const indices = playlist.tracks.map((t) => t.order - 1);
    setRandom(shuffle);
    playCustomQueue(indices, undefined, playlist.title, playlist.id.includes('ganesh'));
  };

  return (
    <div className="space-y-8">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-stone-300 transition-colors">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="hover:text-stone-300 transition-colors">Explore</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore/playlists" className="hover:text-stone-300 transition-colors">Playlists</Link>
        <span className="text-stone-600">/</span>
        <span className="text-stone-300 font-medium truncate">{playlist.title}</span>
      </nav>

      {/* ─── Hero Playlist Header (Boxed & Editorial) ─── */}
      <div className="border border-stone-800 bg-[#14100c] p-4 xs:p-6 sm:p-8 lg:p-10 flex flex-col sm:flex-row lg:grid lg:grid-cols-[260px_1fr] xl:grid-cols-[280px_1fr] gap-5 sm:gap-6 lg:gap-10 items-start">
        <div className="w-36 h-36 xs:w-44 xs:h-44 sm:w-48 sm:h-48 lg:w-[260px] lg:h-[260px] xl:w-[280px] xl:h-[280px] border border-stone-700 bg-stone-900 shrink-0 overflow-hidden relative shadow-2xl mx-auto sm:mx-0">
          <img
            src={playlist.cover}
            alt={`${playlist.title} playlist cover`}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/80 border border-white/10 text-[10px] font-sans font-medium uppercase tracking-wider text-amber-300">
            {playlist.moodTag}
          </div>
        </div>

        <div className="flex-1 space-y-3 lg:space-y-4 w-full">
          <div className="text-[11px] font-sans font-medium uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <ListMusic className="w-3.5 h-3.5" />
            <span>Playlist</span>
          </div>

          <h1 className="font-display text-2xl xs:text-3xl sm:text-4xl lg:text-5xl font-medium text-stone-100 leading-tight">
            {playlist.title}
          </h1>

          <p className="text-xs sm:text-sm lg:text-base font-sans text-stone-300 leading-relaxed max-w-2xl lg:max-w-4xl xl:max-w-5xl">
            {playlist.description}
          </p>

          <div className="flex items-center gap-3 xs:gap-4 text-xs lg:text-sm font-sans text-stone-400 pt-1">
            <span><strong className="font-mono text-stone-300 font-normal">{playlist.tracks.length}</strong> tracks</span>
            <span className="text-stone-600">•</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-stone-500" />
              <span className="font-mono text-stone-400">{formatDuration(playlist.totalDuration)}</span>
            </span>
          </div>

          {/* Mobile Action Buttons (< lg) */}
          <div className="pt-3 flex flex-col xs:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:hidden">
            <button
              type="button"
              onClick={() => handlePlayAll(false)}
              className="min-h-[44px] px-6 py-2.5 border border-[#f59e0b] bg-[#f59e0b] hover:bg-amber-400 active:scale-98 text-stone-950 font-sans font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm flex-1"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play All</span>
            </button>

            <button
              type="button"
              onClick={() => handlePlayAll(true)}
              className="min-h-[44px] px-4 py-2.5 border border-stone-700 bg-stone-900 hover:bg-stone-800 active:scale-98 text-stone-200 font-sans font-medium text-xs flex items-center justify-center gap-2 transition-all cursor-pointer flex-1"
            >
              <Shuffle className="w-4 h-4 text-[#f59e0b]" />
              <span>Shuffle</span>
            </button>
          </div>

          {/* Desktop Action Buttons (>= lg) */}
          <div className="hidden lg:flex items-center gap-4 pt-3">
            <button
              type="button"
              onClick={() => handlePlayAll(false)}
              className="min-h-[46px] px-8 py-2.5 border border-[#f59e0b] bg-[#f59e0b] hover:bg-amber-400 active:scale-98 text-stone-950 font-sans font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play All</span>
            </button>

            <button
              type="button"
              onClick={() => handlePlayAll(true)}
              className="min-h-[46px] px-6 py-2.5 border border-stone-700 bg-stone-900 hover:bg-stone-800 active:scale-98 text-stone-200 font-sans font-medium text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Shuffle className="w-4 h-4 text-[#f59e0b]" />
              <span>Shuffle</span>
            </button>
          </div>
        </div>
      </div>

      {/* ─── Tracks Table ─── */}
      <div className="space-y-4">
        <div className="border-b border-stone-800 pb-2 flex items-center justify-between">
          <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
            Songs in {playlist.title}
          </h2>
          <span className="text-xs font-sans text-stone-400"><strong className="font-mono text-stone-300 font-normal">{playlist.tracks.length}</strong> songs</span>
        </div>

        <SongTable tracks={playlist.tracks} contextName={playlist.title} />
      </div>

      {/* ─── More Curated Playlists ─── */}
      {otherPlaylists.length > 0 && (
        <div className="space-y-4 pt-4">
          <div className="border-b border-stone-800 pb-2">
            <h3 className="font-display text-lg sm:text-xl font-medium text-stone-100">
              More Playlists
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {otherPlaylists.map((p) => (
              <Link
                key={p.slug}
                href={`/explore/playlists/${p.slug}`}
                className="p-3.5 border border-stone-800 bg-[#14100c] hover:border-stone-700 hover:bg-stone-900/60 transition-colors block group"
              >
                <div className="text-[10px] font-sans font-medium text-amber-400 uppercase tracking-wider">
                  {p.moodTag}
                </div>
                <div className="font-display font-medium text-stone-100 text-base mt-1 group-hover:text-[#ffc174] transition-colors truncate">
                  {p.title}
                </div>
                <div className="text-xs font-sans text-stone-400 mt-1 flex items-center justify-between">
                  <span><strong className="font-mono text-stone-300 font-normal">{p.tracks.length}</strong> tracks</span>
                  <span className="text-amber-400 font-medium group-hover:translate-x-0.5 transition-transform">View Playlist →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
