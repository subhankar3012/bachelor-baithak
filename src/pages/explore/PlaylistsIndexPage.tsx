import React, { useEffect, useMemo } from 'react';
import { ListMusic, Play, Clock, Sparkles } from 'lucide-react';
import { Link, useRouter } from '../../router/Router';
import { getCuratedPlaylists } from '../../utils/musicData';
import { updateSeo } from '../../utils/seo';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { AdBanner } from '../../components/ads';

function formatDuration(seconds: number): string {
  const mins = Math.floor((seconds || 0) / 60);
  const hours = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  if (hours > 0) {
    return `${hours}h ${remainingMins}m`;
  }
  return `${mins}m`;
}

export const PlaylistsIndexPage: React.FC = () => {
  const { navigate } = useRouter();
  const playlists = useMemo(() => getCuratedPlaylists(), []);
  const { playCustomQueue } = useAudio();

  useEffect(() => {
    updateSeo({
      title: 'Indian Music Playlists | Bachelor Baithak',
      description: 'Browse Bachelor Baithak playlists for Hindi songs, regional songs, devotional music, late night listening, road trips and more.',
      path: '/explore/playlists',
      type: 'website',
    });
  }, []);

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-stone-300 transition-colors">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="hover:text-stone-300 transition-colors">Explore</Link>
        <span className="text-stone-600">/</span>
        <span className="text-stone-300 font-medium">Playlists</span>
      </nav>

      {/* ─── Header ─── */}
      <div className="border-b border-stone-800 pb-4 space-y-2">
        <div className="text-[11px] font-sans font-medium uppercase tracking-wider text-amber-400">
          Music Playlists
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-medium text-stone-100">
          Indian Music Playlists
        </h1>
        <p className="text-xs sm:text-sm font-sans text-stone-400 leading-relaxed max-w-3xl">
          Browse Bachelor Baithak playlists for Hindi songs, regional songs, devotional music, late night listening, road trips and more.
        </p>
        <p className="text-xs font-sans text-stone-400 pt-1">
          <strong className="text-stone-200 font-mono">{playlists.length}</strong> playlists available in Bachelor Baithak
        </p>
      </div>

      {/* ─── Playlists Grid (Boxed / Rectangular) ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {playlists.map((playlist, idx) => (
          <React.Fragment key={playlist.id}>
            {idx > 0 && idx % 4 === 0 && (
              <div className="col-span-full py-2 flex justify-center items-center overflow-hidden">
                <div className="hidden md:flex justify-center w-full">
                  <AdBanner format="728x90" showLabel={true} />
                </div>
                <div className="flex md:hidden justify-center w-full">
                  <AdBanner format="300x250" showLabel={true} />
                </div>
              </div>
            )}
            <div
              onClick={(e) => {
                if ((e.target as HTMLElement).closest('button, a')) return;
                navigate(`/explore/playlists/${playlist.slug}`);
              }}
              className="border border-stone-800 bg-[#14100c] hover:border-stone-700 transition-all flex flex-col sm:flex-row group cursor-pointer"
            >
            {/* Playlist Cover */}
            <Link
              href={`/explore/playlists/${playlist.slug}`}
              className="w-full sm:w-44 aspect-video sm:aspect-square border-b sm:border-b-0 sm:border-r border-stone-800 bg-stone-900 overflow-hidden relative shrink-0 block"
            >
              <img
                src={playlist.cover}
                alt={`${playlist.title} playlist cover`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
              <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/80 border border-white/10 text-[10px] font-sans font-medium uppercase tracking-wider text-amber-300">
                {playlist.moodTag}
              </div>
            </Link>

            {/* Info & Actions */}
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3 min-w-0">
              <div className="space-y-1.5">
                <Link
                  href={`/explore/playlists/${playlist.slug}`}
                  className="font-display text-lg sm:text-xl font-medium text-stone-100 group-hover:text-[#ffc174] transition-colors block"
                >
                  {playlist.title}
                </Link>

                <p className="text-xs font-sans text-stone-400 leading-relaxed line-clamp-2">
                  {playlist.description}
                </p>
              </div>

              <div className="pt-2 border-t border-stone-800/80 flex items-center justify-between text-xs font-sans">
                <div className="flex items-center gap-3 text-stone-400">
                  <span><strong className="font-mono text-stone-300 font-normal">{playlist.tracks.length}</strong> tracks</span>
                  <span className="text-stone-600">•</span>
                  <span className="font-mono text-stone-400">{formatDuration(playlist.totalDuration)}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const indices = playlist.tracks.map((t) => t.order - 1);
                      playCustomQueue(indices, indices[0], playlist.title, playlist.id.includes('ganesh'));
                    }}
                    className="px-3 py-1 border border-[#f59e0b] bg-[#f59e0b]/15 hover:bg-[#f59e0b]/25 text-[#ffc174] hover:text-white text-xs font-sans font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Play</span>
                  </button>

                  <Link
                    href={`/explore/playlists/${playlist.slug}`}
                    className="px-3 py-1 border border-stone-800 hover:border-stone-700 bg-stone-900 text-stone-300 hover:text-white text-xs font-sans font-medium transition-colors"
                  >
                    View Playlist →
                  </Link>
                </div>
              </div>
            </div>
            </div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
