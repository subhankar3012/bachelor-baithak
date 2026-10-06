import React, { useEffect, useState } from 'react';
import { Compass, Disc, Music, Users, Film, ListMusic, Layers, Globe, Sparkles, Play, Pause, ArrowRight } from 'lucide-react';
import { Link, useRouter } from '../../router/Router';
import { SearchAutocomplete } from '../../components/explore/SearchAutocomplete';
import {
  getCuratedPlaylists,
  getAllSongs,
  getAllArtists,
  getAllMovies,
  getAllLanguages,
  getCanonicalSongUrl,
} from '../../utils/musicData';
import { Track } from '../../data/tracks';
import { SongTable } from '../../components/explore/SongTable';
import { updateSeo } from '../../utils/seo';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { AdBanner } from '../../components/ads';

function formatDuration(seconds: number): string {
  const mins = Math.floor((seconds || 0) / 60);
  const secs = Math.floor((seconds || 0) % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function pickRandomTrack(tracks: Track[]): Track | null {
  if (!tracks || tracks.length === 0) return null;

  let lastId: string | null = null;
  try {
    lastId = sessionStorage.getItem('bb_last_featured_spin');
  } catch {
    // sessionStorage might be restricted in private mode
  }

  const eligible = tracks.length > 1 && lastId
    ? tracks.filter((t) => t.id !== lastId)
    : tracks;

  const chosen = eligible[Math.floor(Math.random() * eligible.length)] || tracks[0];

  try {
    sessionStorage.setItem('bb_last_featured_spin', chosen.id);
  } catch {
    // ignore
  }

  return chosen;
}

export const ExploreLandingPage: React.FC = () => {
  const { navigate } = useRouter();
  const { playCustomQueue, currentTrack, isPlaying, togglePlay } = useAudio();

  useEffect(() => {
    updateSeo({
      title: 'Explore Indian Music, Songs & Playlists | Bachelor Baithak',
      description: 'Explore Hindi, Tamil, Telugu, Odia, Malayalam, Kannada, Punjabi and other Indian songs on Bachelor Baithak. Find songs by artist, movie, language, genre and playlist.',
      path: '/explore',
      type: 'website',
    });
  }, []);

  const playlists = getCuratedPlaylists();
  const allSongs = getAllSongs();
  const allArtists = getAllArtists();
  const allMovies = getAllMovies();
  const allLanguages = getAllLanguages();

  // Pick one random track on fresh page load without autoplaying
  const [featuredSpinTrack] = useState<Track | null>(() => pickRandomTrack(allSongs));
  const isCurrentTrack = currentTrack?.id === featuredSpinTrack?.id;

  // Featured top 12 songs
  const featuredSongs = allSongs.slice(0, 12);

  return (
    <div className="space-y-12">
      {/* ─── Hero Section (Boxed, Editorial, Warm Desktop Grid) ─── */}
      <section className="border border-stone-800 bg-[#14100c] p-4 xs:p-6 sm:p-8 md:p-10 relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px] gap-8 xl:gap-12 items-center relative z-10">
          {/* Left Column: Primary Hero Content */}
          <div className="space-y-3 xs:space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-sans font-medium uppercase tracking-wider text-[#ffc174] bg-[#f59e0b]/10 border border-[#f59e0b]/30 px-2.5 py-1">
              <Compass className="w-3.5 h-3.5 text-[#f59e0b]" />
              <span>Indian Music</span>
            </div>

            <h1 className="font-display text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-stone-100 leading-tight">
              Explore Indian Music
            </h1>

            <p className="font-sans text-stone-400 text-xs sm:text-sm md:text-base leading-relaxed max-w-2xl">
              Explore Hindi, Tamil, Telugu, Odia, Malayalam, Kannada, Punjabi and other Indian songs on Bachelor Baithak. Find songs by artist, movie, language, genre and playlist.
            </p>

            {/* Prominent Rectangular Search Box with Autocomplete */}
            <div className="pt-2 w-full max-w-xl">
              <SearchAutocomplete
                placeholder="Search by song, singer, movie, language or year..."
                onSearchSubmit={(q) => navigate(`/explore/search?q=${encodeURIComponent(q)}`)}
              />
            </div>

            {/* Quick Metrics Bar (Graceful wrapping on small screens) */}
            <div className="pt-3 xs:pt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-sans text-stone-400">
              <span><strong className="font-mono text-stone-200 font-semibold">{allSongs.length}</strong> Songs</span>
              <span className="hidden xs:inline text-stone-600">•</span>
              <span><strong className="font-mono text-stone-200 font-semibold">{allArtists.length}</strong> Artists</span>
              <span className="hidden xs:inline text-stone-600">•</span>
              <span><strong className="font-mono text-stone-200 font-semibold">{allMovies.length}</strong> Movies</span>
              <span className="hidden xs:inline text-stone-600">•</span>
              <span><strong className="font-mono text-stone-200 font-semibold">{allLanguages.length}</strong> Languages</span>
            </div>
          </div>

          {/* Right Column: Desktop Featured Spin / Random Music Card (>= lg only) */}
          {featuredSpinTrack && (
            <div className="hidden lg:flex flex-col justify-between border border-stone-800 bg-[#16120e] hover:border-amber-500/40 p-4 sm:p-5 transition-all duration-200 group relative shadow-xl w-full max-w-[340px] xl:max-w-[380px] justify-self-end">
              {/* Entire Informational Area as a Semantic Link */}
              <Link
                href={getCanonicalSongUrl(featuredSpinTrack)}
                className="flex flex-col space-y-3.5 focus:outline-none"
                aria-label={`View details for ${featuredSpinTrack.title} by ${featuredSpinTrack.artist}`}
              >
                {/* Header Eyebrow & Subtle Arrow */}
                <div className="flex items-center justify-between border-b border-stone-800/80 pb-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-sans font-medium uppercase tracking-wider text-[#ffc174]">
                    <Sparkles className="w-3 h-3 text-[#f59e0b]" />
                    <span>Random Song</span>
                  </div>
                  <span className="text-xs font-sans text-stone-400 group-hover:text-amber-300 transition-colors flex items-center gap-1">
                    <span>View Song</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>

                {/* Artwork + Metadata Row */}
                <div className="flex items-center gap-3.5">
                  <div className="w-20 h-20 border border-stone-700 bg-stone-900 shrink-0 overflow-hidden relative shadow-md">
                    <img
                      src={featuredSpinTrack.cover || '/assets/room-desktop.webp'}
                      alt={`${featuredSpinTrack.title} ${featuredSpinTrack.movie || 'song'} cover`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
                      }}
                    />
                    <div className="absolute top-0 left-0 px-1 py-0.2 bg-black/85 font-mono text-[9px] text-stone-400">
                      #{String(featuredSpinTrack.order).padStart(3, '0')}
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-display text-base font-semibold text-stone-100 group-hover:text-[#ffc174] truncate transition-colors leading-tight">
                      {featuredSpinTrack.title}
                    </div>
                    <div className="text-xs font-sans text-stone-400 truncate">
                      {featuredSpinTrack.artist}
                    </div>
                    <div className="text-xs font-sans text-stone-400 truncate">
                      {featuredSpinTrack.movie || featuredSpinTrack.album || 'Single'}
                      {featuredSpinTrack.year ? <span className="font-mono text-stone-500"> · {featuredSpinTrack.year}</span> : ''}
                    </div>
                  </div>
                </div>

                {/* Language Badge & Duration */}
                <div className="flex items-center justify-between text-xs font-sans text-stone-400 pt-0.5">
                  <span className="px-2 py-0.5 border border-stone-800 bg-stone-900/90 text-stone-300 text-[11px]">
                    {featuredSpinTrack.language} Song
                  </span>
                  <span className="font-mono text-[11px] text-stone-400">{formatDuration(featuredSpinTrack.duration)}</span>
                </div>

                <p className="text-xs font-sans text-stone-400 line-clamp-1">
                  Listen to a song picked at random from the Bachelor Baithak music library.
                </p>
              </Link>

              {/* Independent Play Button Action */}
              <div className="mt-4 pt-3 border-t border-stone-800/80">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const globalIndex = featuredSpinTrack.order - 1;
                    if (isCurrentTrack) {
                      togglePlay();
                    } else {
                      playCustomQueue([globalIndex], globalIndex, featuredSpinTrack.title, featuredSpinTrack.isGaneshPuja);
                    }
                  }}
                  className="min-h-[40px] w-full px-4 py-2 border border-[#f59e0b] bg-[#f59e0b]/15 hover:bg-[#f59e0b] text-[#ffc174] hover:text-black active:scale-98 text-xs font-sans font-medium transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  aria-label={`Play ${featuredSpinTrack.title}`}
                >
                  {isCurrentTrack && isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>Pause Song</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play Song</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ─── In-Between Ad: Hero to Categories ─── */}
      <div className="flex justify-center items-center w-full py-1 overflow-hidden">
        <div className="hidden md:flex justify-center w-full">
          <AdBanner format="728x90" showLabel={true} />
        </div>
        <div className="flex md:hidden justify-center w-full">
          <AdBanner format="300x250" showLabel={true} />
        </div>
      </div>

      {/* ─── Browse Categories (Rectangular Grid) ─── */}
      <section className="space-y-4">
        <div className="border-b border-stone-800 pb-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg sm:text-xl font-medium tracking-normal text-stone-100 flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-[#f59e0b]" />
              <span>Browse by Category</span>
            </h2>
          </div>
          <p className="text-xs text-stone-400 font-sans mt-1">
            Find songs, artists, movies, playlists, genres and languages across the music library.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {[
            { label: 'Songs', count: `${allSongs.length} songs`, href: '/explore/songs', icon: Music },
            { label: 'Artists', count: `${allArtists.length} artists`, href: '/explore/artists', icon: Users },
            { label: 'Movies', count: `${allMovies.length} movies`, href: '/explore/movies', icon: Film },
            { label: 'Playlists', count: `${playlists.length} playlists`, href: '/explore/playlists', icon: ListMusic },
            { label: 'Genres', count: '5 genres', href: '/explore/genres', icon: Disc },
            { label: 'Languages', count: `${allLanguages.length} languages`, href: '/explore/languages', icon: Globe },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="p-3 xs:p-4 border border-stone-800 bg-[#14100c] hover:border-stone-700 hover:bg-stone-900/60 transition-all group flex flex-col justify-between h-24 xs:h-28"
            >
              <item.icon className="w-4 h-4 xs:w-5 xs:h-5 text-stone-500 group-hover:text-[#f59e0b] transition-colors" />
              <div>
                <div className="font-medium font-sans text-stone-200 text-xs xs:text-sm group-hover:text-[#ffc174] transition-colors">
                  {item.label}
                </div>
                <div className="text-[10px] xs:text-[11px] font-mono text-stone-500 mt-0.5">{item.count}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ─── In-Between Ad: Categories to Playlists ─── */}
      <div className="flex justify-center items-center w-full py-1 overflow-hidden">
        <div className="hidden md:flex justify-center w-full">
          <AdBanner format="728x90" showLabel={true} />
        </div>
        <div className="flex md:hidden justify-center w-full">
          <AdBanner format="300x250" showLabel={true} />
        </div>
      </div>

      {/* ─── Curated Playlists ─── */}
      <section className="space-y-4">
        <div className="border-b border-stone-800 pb-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg sm:text-xl font-medium tracking-normal text-stone-100 flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#f59e0b]" />
              <span>Featured Playlists</span>
            </h2>
            <Link
              href="/explore/playlists"
              className="text-xs font-sans font-medium text-amber-400/80 hover:text-amber-300 transition-colors"
            >
              View All Playlists →
            </Link>
          </div>
          <p className="text-xs text-stone-400 font-sans mt-1">
            Browse playlists curated for late night listening, nostalgic moods, road trips and devotional music. Open a playlist to see its song list or play the entire playlist.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {playlists.slice(0, 8).map((pl) => (
            <div
              key={pl.id}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest('button, a')) return;
                navigate(`/explore/playlists/${pl.slug}`);
              }}
              className="border border-stone-800 bg-[#14100c] hover:border-stone-700 transition-all flex flex-col justify-between group cursor-pointer"
            >
              <Link
                href={`/explore/playlists/${pl.slug}`}
                className="p-4 space-y-3 block flex-1"
              >
                <div className="relative aspect-video border border-stone-800 bg-stone-900 overflow-hidden">
                  <img
                    src={pl.cover}
                    alt={`${pl.title} playlist cover`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <div className="absolute top-2 right-2 px-2 py-0.5 bg-black/80 border border-white/10 text-[10px] font-sans font-medium uppercase tracking-wider text-amber-300">
                    {pl.moodTag}
                  </div>
                </div>

                <div>
                  <h3 className="font-display font-medium text-stone-100 text-base group-hover:text-[#ffc174] transition-colors block">
                    {pl.title}
                  </h3>
                  <p className="text-xs text-stone-400 font-sans mt-1 line-clamp-2 leading-relaxed">
                    {pl.description}
                  </p>
                </div>
              </Link>

              <div className="px-4 py-2.5 border-t border-stone-800/80 bg-stone-900/40 flex items-center justify-between text-xs font-sans">
                <span className="text-stone-400"><strong className="font-mono text-stone-300 font-normal">{pl.tracks.length}</strong> tracks</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const indices = pl.tracks.map((t) => t.order - 1);
                    playCustomQueue(indices, indices[0], pl.title, pl.id.includes('ganesh'));
                  }}
                  className="inline-flex items-center gap-1.5 font-medium text-stone-300 hover:text-[#f59e0b] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── In-Between Ad: Playlists to Popular Songs ─── */}
      <div className="flex justify-center items-center w-full py-1 overflow-hidden">
        <div className="hidden md:flex justify-center w-full">
          <AdBanner format="728x90" showLabel={true} />
        </div>
        <div className="flex md:hidden justify-center w-full">
          <AdBanner format="300x250" showLabel={true} />
        </div>
      </div>

      {/* ─── Popular Songs ─── */}
      <section className="space-y-4">
        <div className="border-b border-stone-800 pb-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg sm:text-xl font-medium tracking-normal text-stone-100 flex items-center gap-2.5">
              <Music className="w-4 h-4 text-[#f59e0b]" />
              <span>Popular Songs</span>
            </h2>
            <Link
              href="/explore/songs"
              className="text-xs font-sans font-medium text-amber-400/80 hover:text-amber-300 transition-colors"
            >
              View All Songs →
            </Link>
          </div>
          <p className="text-xs text-stone-400 font-sans mt-1">
            Find popular songs from the Bachelor Baithak music library. Play a song or open its details to see the artist, movie, language and other information.
          </p>
        </div>

        <SongTable tracks={featuredSongs} contextName="Popular Songs" />
      </section>
    </div>
  );
};
