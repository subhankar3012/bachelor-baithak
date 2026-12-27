import songPaths from '../../data/songPaths.json';
import React, { useEffect, useMemo } from 'react';
import { Play, Pause, Download, Radio, Calendar, Globe, Disc, Film, Users, Sparkles, ListMusic } from 'lucide-react';
import { Link, useRouter } from '../../router/Router';
import {
  findTrackByCanonicalParams,
  findTrackByLegacySlug,
  getCanonicalSongUrl,
  getDownloadSongUrl,
  getTrackLangSlug,
  getTrackMovieSlug,
  getTrackSongSlug,
  getMoreSongsByArtist,
  getMoreSongsFromMovie,
  getMoreSongsInLanguage,
  getRelatedPlaylistsForSong,
  getSongSeoDescription,
  slugify,
} from '../../utils/musicData';
import { SongTable } from '../../components/explore/SongTable';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { updateSeo } from '../../utils/seo';
import { AdBanner } from '../../components/ads';

interface SongDetailPageProps {
  language?: string;
  movie?: string;
  song?: string;
  legacySlug?: string;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor((seconds || 0) / 60);
  const secs = Math.floor((seconds || 0) % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const SongDetailPage: React.FC<SongDetailPageProps> = ({
  language,
  movie,
  song,
  legacySlug,
}) => {
  const { navigate } = useRouter();
  const { currentTrack, isPlaying, togglePlay, playCustomQueue } = useAudio();

  // Resolve track using canonical params or legacy slug
  const track = useMemo(() => {
    if (language && movie && song) {
      return findTrackByCanonicalParams(language, movie, song);
    }
    if (legacySlug) {
      return findTrackByLegacySlug(legacySlug);
    }
    return undefined;
  }, [language, movie, song, legacySlug]);

  const canonicalUrl = useMemo(() => (track ? getCanonicalSongUrl(track) : ''), [track]);
  const downloadUrl = useMemo(() => (track ? getDownloadSongUrl(track) : ''), [track]);

  // If accessed via legacy /explore/songs/:slug, replace URL with canonical
  useEffect(() => {
    if (legacySlug && track && canonicalUrl) {
      navigate(canonicalUrl, { replace: true });
    }
  }, [legacySlug, track, canonicalUrl, navigate]);

  const isCurrent = currentTrack?.id === track?.id;

  // Connected discovery sets
  const moreByArtist = useMemo(() => (track ? getMoreSongsByArtist(track, 6) : []), [track]);
  const moreFromMovie = useMemo(() => (track ? getMoreSongsFromMovie(track, 6) : []), [track]);
  const moreInLanguage = useMemo(() => (track ? getMoreSongsInLanguage(track, 6) : []), [track]);
  const relatedPlaylists = useMemo(() => (track ? getRelatedPlaylistsForSong(track) : []), [track]);

  const primaryArtist = track?.artist?.split(/,\s*|\s*&/)[0]?.trim() || '';
  const artistSlug = primaryArtist ? slugify(primaryArtist) : '';
  const movieSlug = track ? getTrackMovieSlug(track) : '';
  const langSlug = track ? getTrackLangSlug(track) : '';
  const movieDisplayName = track?.movie?.trim() || track?.album?.trim() || 'Single';

  useEffect(() => {
    if (!track) {
      updateSeo({
        title: 'Song Not Found | Bachelor Baithak',
        description: 'The requested song could not be found in the Bachelor Baithak music library.',
        path: canonicalUrl || '/explore/songs',
        noIndex: true,
      });
      return;
    }

    const preferredPath=songPaths[track.id as keyof typeof songPaths] || canonicalUrl;
    const titleStr = `${track.title} — ${movieDisplayName} | ${track.language} Song | Bachelor Baithak`;
    const descStr = getSongSeoDescription(track);

    const breadcrumbItems = [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://bachelorbaithak.netlify.app/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Explore',
        item: 'https://bachelorbaithak.netlify.app/explore',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: 'Songs',
        item: 'https://bachelorbaithak.netlify.app/explore/songs',
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: track.title,
        item: `https://bachelorbaithak.netlify.app${preferredPath}`,
      },
    ];

    updateSeo({
      title: titleStr,
      description: descStr,
      path: preferredPath,
      image: track.cover,
      type: 'music.song',
      schema: [
        {
          '@type': 'MusicRecording',
          name: track.title,
          url: `https://bachelorbaithak.netlify.app${preferredPath}`,
          byArtist: {
            '@type': 'MusicGroup',
            name: track.artist,
          },
          inAlbum: {
            '@type': 'MusicAlbum',
            name: movieDisplayName,
          },
          duration: `PT${Math.floor(track.duration / 60)}M${track.duration % 60}S`,
          inLanguage: track.language,
          datePublished: track.year || undefined,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbItems,
        },
      ],
    });
  }, [track, canonicalUrl, movieDisplayName]);

  if (!track) {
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
        <h1 className="font-display text-2xl text-stone-100">Song Not Found</h1>
        <p className="text-xs font-sans text-stone-400">
          We couldn&apos;t find this song in the Bachelor Baithak music library.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/explore"
            className="inline-block px-5 py-2.5 bg-amber-500 text-stone-950 font-sans font-medium text-xs hover:bg-amber-400 transition-colors"
          >
            ← Back to Explore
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

  const handlePlay = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      const globalIndex = track.order - 1;
      playCustomQueue([globalIndex], globalIndex, track.title, track.isGaneshPuja);
    }
  };

  const handleOpenInBaithak = () => {
    const globalIndex = track.order - 1;
    playCustomQueue([globalIndex], globalIndex, track.title, track.isGaneshPuja);
    navigate('/');
  };

  return (
    <div className="space-y-8">
      {/* ─── Breadcrumbs (Hierarchical & Linked, Mobile Wrap) ─── */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-sans text-stone-400 leading-normal">
        <Link href="/" className="py-0.5 hover:text-stone-300 transition-colors inline-block">
          Home
        </Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="py-0.5 hover:text-stone-300 transition-colors inline-block">
          Explore
        </Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore/songs" className="py-0.5 hover:text-stone-300 transition-colors inline-block">
          Songs
        </Link>
        <span className="text-stone-600">/</span>
        <span className="text-stone-300 truncate max-w-[160px] sm:max-w-none font-medium py-0.5 inline-block">
          {track.title}
        </span>
      </nav>

      {/* ─── Main Editorial Song Header ─── */}
      <div className="border border-stone-800 bg-[#14100c] p-4 xs:p-6 sm:p-8 lg:p-10">
        <div className="flex flex-col sm:flex-row lg:grid lg:grid-cols-[280px_1fr] xl:grid-cols-[300px_1fr] gap-5 sm:gap-8 lg:gap-10 items-start">
          {/* Album Cover Art (Deliberate fixed width on desktop) */}
          <div className="w-36 h-36 xs:w-44 xs:h-44 sm:w-56 sm:h-56 lg:w-[280px] lg:h-[280px] xl:w-[300px] xl:h-[300px] border border-stone-700 bg-stone-900 shrink-0 overflow-hidden relative shadow-2xl mx-auto sm:mx-0">
            <img
              src={track.cover}
              alt={`${track.title} song cover from ${movieDisplayName} (${track.year || 'OST'})`}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
              }}
            />
            <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/80 border border-stone-700 font-mono text-[10px] text-amber-400 uppercase tracking-wider">
              #{String(track.order).padStart(3, '0')}
            </div>
          </div>

          {/* Metadata & Controls (Natural wide expansion on desktop) */}
          <div className="flex-1 min-w-0 space-y-3.5 lg:space-y-4 w-full">
            <div>
              <div className="flex items-center gap-1.5 mb-1.5 lg:mb-2 flex-wrap">
                <Link
                  href={`/explore/languages/${langSlug}`}
                  className="px-2 py-0.5 border border-stone-800 bg-stone-900/80 text-[11px] font-sans uppercase tracking-wider text-amber-300/80 hover:border-stone-700 transition-colors"
                >
                  {track.language}
                </Link>
                {track.version && (
                  <span className="px-2 py-0.5 border border-stone-800 bg-stone-900/80 text-[11px] font-sans uppercase tracking-wider text-stone-400">
                    {track.version}
                  </span>
                )}
                {track.isGaneshPuja && (
                  <span className="px-2 py-0.5 border border-amber-500/30 bg-amber-500/10 text-[11px] font-sans uppercase tracking-wider text-amber-400">
                    Ganesh Puja
                  </span>
                )}
              </div>

              <h1 className="font-display text-xl xs:text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-semibold text-stone-100 tracking-tight leading-tight">
                {track.title}
              </h1>

              <div className="mt-1.5 lg:mt-2 text-xs sm:text-sm lg:text-base text-stone-300 flex flex-wrap items-center gap-1.5">
                <span>By</span>
                <Link
                  href={`/explore/artists/${artistSlug}`}
                  className="font-medium text-[#ffc174] hover:text-amber-300 underline underline-offset-4 decoration-stone-700 hover:decoration-amber-400 transition-colors"
                >
                  {track.artist}
                </Link>
              </div>
            </div>

            {/* Structured Metadata Grid (Distributed naturally across content width on desktop) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 lg:gap-6 pt-3 lg:pt-4 border-t border-stone-800/80 text-xs">
              <div className="min-w-0">
                <span className="text-stone-500 block text-[10px] font-sans uppercase tracking-wider font-medium">Movie / Album</span>
                <Link
                  href={`/explore/movies/${movieSlug}`}
                  className="text-stone-200 hover:text-amber-300 transition-colors truncate block mt-0.5 lg:mt-1 font-medium font-sans text-xs lg:text-[13px]"
                >
                  {movieDisplayName}
                </Link>
              </div>
              <div className="min-w-0">
                <span className="text-stone-500 block text-[10px] font-sans uppercase tracking-wider font-medium">Year</span>
                <span className="text-stone-200 block mt-0.5 lg:mt-1 font-medium font-mono text-xs lg:text-[13px]">{track.year || 'OST'}</span>
              </div>
              <div className="min-w-0">
                <span className="text-stone-500 block text-[10px] font-sans uppercase tracking-wider font-medium">Duration</span>
                <span className="text-stone-200 block mt-0.5 lg:mt-1 font-medium font-mono text-xs lg:text-[13px]">{formatDuration(track.duration)}</span>
              </div>
              <div className="min-w-0">
                <span className="text-stone-500 block text-[10px] font-sans uppercase tracking-wider font-medium">Catalog Rank</span>
                <span className="text-stone-200 block mt-0.5 lg:mt-1 font-medium font-mono text-xs lg:text-[13px]">#{track.rank || track.order}</span>
              </div>
            </div>

            {/* Natural SEO Narrative Block with Contextual Internal Links */}
            <div className="pt-2 text-xs font-sans text-stone-300/90 leading-relaxed border-t border-stone-800/80 space-y-2">
              <p>{getSongSeoDescription(track)}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-sans text-[#ffc174] pt-0.5">
                <Link href={`/explore/languages/${langSlug}`} className="hover:text-amber-300 hover:underline">
                  More {track.language} Songs →
                </Link>
                {movieDisplayName !== 'Single' && (
                  <Link href={`/explore/movies/${movieSlug}`} className="hover:text-amber-300 hover:underline">
                    Songs from {movieDisplayName} →
                  </Link>
                )}
                {primaryArtist && (
                  <Link href={`/explore/artists/${artistSlug}`} className="hover:text-amber-300 hover:underline">
                    More songs by {primaryArtist} →
                  </Link>
                )}
              </div>
            </div>

            {/* ─── Mobile/Tablet Action Buttons (< lg) ─── */}
            {/* Preserves 100% of approved mobile layout, touch targets (min 44px), and stacking */}
            <div className="flex flex-col xs:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-3 w-full lg:hidden">
              {/* 1. Play Song Button */}
              <button
                type="button"
                onClick={handlePlay}
                className="min-h-[44px] px-5 py-2.5 bg-[#f59e0b] hover:bg-amber-400 active:scale-98 text-black font-semibold font-sans text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md flex-1"
              >
                {isCurrent && isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play Song</span>
                  </>
                )}
              </button>

              {/* 2. Download Button (Real Route) */}
              <Link
                href={downloadUrl}
                className="min-h-[44px] px-5 py-2.5 border border-stone-700 bg-stone-900/80 hover:border-amber-400 hover:text-amber-300 active:scale-98 text-stone-200 font-sans font-medium text-xs transition-all flex items-center justify-center gap-2 flex-1"
              >
                <Download className="w-4 h-4 text-amber-400" />
                <span>Download MP3</span>
              </Link>

              {/* 3. Open in Baithak */}
              <button
                type="button"
                onClick={handleOpenInBaithak}
                className="min-h-[44px] px-4 py-2.5 border border-stone-800 bg-[#16120e] hover:border-stone-700 text-stone-300 hover:text-white active:scale-98 font-sans font-medium text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer w-full xs:w-auto"
              >
                <Radio className="w-3.5 h-3.5 text-amber-500" />
                <span>Open in Baithak</span>
              </button>
            </div>

            {/* ─── Desktop Action Buttons (>= lg) ─── */}
            {/* Sits naturally together side-by-side in the main column */}
            <div className="hidden lg:flex items-center gap-4 pt-4">
              <button
                type="button"
                onClick={handlePlay}
                className="min-h-[46px] px-8 py-2.5 bg-[#f59e0b] hover:bg-amber-400 active:scale-98 text-black font-semibold font-sans text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                {isCurrent && isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play Song</span>
                  </>
                )}
              </button>

              <Link
                href={downloadUrl}
                className="min-h-[46px] px-8 py-2.5 border border-stone-700 bg-stone-900/80 hover:border-amber-400 hover:text-amber-300 active:scale-98 text-stone-200 font-sans font-medium text-xs transition-all flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4 text-amber-400" />
                <span>Download MP3</span>
              </Link>
            </div>
          </div>
        </div>

        {/* ─── Desktop Wide "Open in Baithak" Banner (>= lg) ─── */}
        {/* Full-width rectangular bar aligned with the main container */}
        <div className="hidden lg:block pt-6 border-t border-stone-800/80 mt-6">
          <button
            type="button"
            onClick={handleOpenInBaithak}
            className="w-full min-h-[48px] px-6 py-2.5 border border-stone-800 bg-[#16120e] hover:border-amber-500/50 hover:bg-[#1a1510] text-stone-300 hover:text-[#ffc174] active:scale-[0.99] font-sans font-medium text-xs transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-sm group"
          >
            <Radio className="w-4 h-4 text-amber-500 group-hover:animate-pulse" />
            <span>Open in Baithak Live Room</span>
            <span className="text-stone-500 text-xs ml-1">→</span>
          </button>
        </div>
      </div>

      {/* ─── Connected Section 1: More songs by this artist ─── */}
      {moreByArtist.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2">
            <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
              More Songs by {primaryArtist}
            </h2>
            <Link
              href={`/explore/artists/${artistSlug}`}
              className="text-xs font-sans font-medium text-amber-400/80 hover:text-amber-300 transition-colors"
            >
              View All {primaryArtist} Songs →
            </Link>
          </div>
          <SongTable tracks={moreByArtist} contextName={`${primaryArtist} Tracks`} />
        </section>
      )}

      {/* ─── Responsive In-Content Ad Placement ─── */}
      <div className="flex justify-center items-center w-full py-2 overflow-hidden">
        <div className="hidden md:flex justify-center w-full">
          <AdBanner format="728x90" showLabel={true} />
        </div>
        <div className="flex md:hidden justify-center w-full">
          <AdBanner format="300x250" showLabel={true} />
        </div>
      </div>

      {/* ─── Connected Section 2: More songs from this movie ─── */}
      {moreFromMovie.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2">
            <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
              More {movieDisplayName} Songs
            </h2>
            <Link
              href={`/explore/movies/${movieSlug}`}
              className="text-xs font-sans font-medium text-amber-400/80 hover:text-amber-300 transition-colors"
            >
              View All {movieDisplayName} Songs →
            </Link>
          </div>
          <SongTable tracks={moreFromMovie} contextName={`${movieDisplayName} Soundtrack`} />
        </section>
      )}

      {/* ─── Connected Section 3: Related Playlists ─── */}
      {relatedPlaylists.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
            Playlists Featuring This Song
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedPlaylists.map((pl) => (
              <Link
                key={pl.slug}
                href={`/explore/playlists/${pl.slug}`}
                className="border border-stone-800 bg-[#14100c] hover:border-stone-700 p-4 transition-all flex flex-col justify-between group"
              >
                <div>
                  <span className="text-[10px] font-sans font-medium uppercase tracking-wider text-amber-400">
                    {pl.moodTag}
                  </span>
                  <h3 className="font-display text-base font-medium text-stone-100 mt-1 group-hover:text-[#ffc174] transition-colors">
                    {pl.title}
                  </h3>
                  <p className="text-xs font-sans text-stone-400 line-clamp-2 mt-1">
                    {pl.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-stone-800/80 flex items-center justify-between text-xs font-sans text-stone-400">
                  <span><strong className="font-mono text-stone-300 font-normal">{pl.tracks.length}</strong> tracks</span>
                  <span className="text-amber-400 font-medium group-hover:translate-x-0.5 transition-transform">View Playlist →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ─── Connected Section 4: More in this language ─── */}
      {moreInLanguage.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2">
            <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
              More {track.language} Songs
            </h2>
            <Link
              href={`/explore/languages/${langSlug}`}
              className="text-xs font-sans font-medium text-amber-400/80 hover:text-amber-300 transition-colors"
            >
              View All {track.language} Songs →
            </Link>
          </div>
          <SongTable tracks={moreInLanguage} contextName={`${track.language} Songs`} />
        </section>
      )}
    </div>
  );
};
