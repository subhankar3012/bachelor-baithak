import React from 'react';
import { Play, Pause, Volume2 } from 'lucide-react';
import { Track } from '../../data/tracks';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { Link, useRouter } from '../../router/Router';
import { slugify, getCanonicalSongUrl, getTrackMovieSlug, getTrackLangSlug } from '../../utils/musicData';
import { AdBanner } from '../ads';

interface SongTableProps {
  tracks: Track[];
  contextName?: string;
  showMovie?: boolean;
  showLanguage?: boolean;
  showCover?: boolean;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor((seconds || 0) / 60);
  const secs = Math.floor((seconds || 0) % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const SongTable: React.FC<SongTableProps> = ({
  tracks,
  contextName = 'Explore Songs',
  showMovie = true,
  showLanguage = true,
  showCover = true,
}) => {
  const { navigate } = useRouter();
  const { currentTrack, isPlaying, togglePlay, playCustomQueue } = useAudio();

  const handlePlaySong = (track: Track) => {
    // If clicked song is already playing, toggle play/pause
    if (currentTrack?.id === track.id) {
      togglePlay();
      return;
    }

    // Otherwise, create a queue of the visible tracks with this song selected
    const allTracks = tracks;
    const globalIndices = allTracks.map((t) => t.order - 1);
    const selectedIndex = track.order - 1;

    playCustomQueue(
      globalIndices,
      selectedIndex,
      contextName,
      track.isGaneshPuja
    );
  };

  if (!tracks || tracks.length === 0) {
    return (
      <div className="border border-stone-800 bg-[#14100c] p-8 text-center text-xs font-mono text-stone-500">
        No songs found.
      </div>
    );
  }

  return (
    <div className="w-full border border-stone-800 bg-[#120f0d]">
      {/* ─── Mobile View (< md): Entire Card Clickable (Non-Action Area Navigates) ─── */}
      <div className="block md:hidden divide-y divide-stone-800/80">
        {tracks.map((track, index) => {
          const isCurrent = currentTrack?.id === track.id;
          const canonicalUrl = getCanonicalSongUrl(track);

          return (
            <React.Fragment key={track.id}>
              {index > 0 && index % 10 === 0 && (
                <div className="py-3 px-2 bg-[#0a0806] border-y border-stone-800/80 flex flex-col items-center justify-center overflow-hidden">
                  <AdBanner format="300x250" showLabel={true} />
                </div>
              )}
              <div
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('button')) return;
                  navigate(canonicalUrl);
                }}
              className={`p-3 transition-colors duration-150 flex items-center justify-between gap-3 cursor-pointer group ${
                isCurrent ? 'bg-[#f59e0b]/10 text-amber-200' : 'hover:bg-stone-900/50 text-stone-300'
              }`}
            >
              {/* Entire Left + Middle Card Content as Semantic Link */}
              <div className="flex-1 min-w-0 flex items-center gap-3">
                {/* 1. Cover Artwork with Track Order Badge */}
                {showCover && (
                  <div className="relative w-12 h-12 border border-stone-800 bg-stone-900 overflow-hidden shrink-0 block group-hover:border-amber-400 transition-colors">
                    <img
                      src={track.cover || '/assets/room-desktop.webp'}
                      alt={`${track.title} song cover from ${track.movie || track.album || 'Single'}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
                      }}
                    />
                    {/* Order Number Badge */}
                    <div className="absolute top-0 left-0 px-1 py-0.2 bg-black/85 text-[9px] font-mono text-stone-400">
                      #{String(track.order).padStart(3, '0')}
                    </div>
                  </div>
                )}

                {/* 2. Middle Content: Title, Artist, Movie & Language */}
                <div className="min-w-0 flex-1 space-y-0.5">
                  {/* Title Line */}
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-stone-100 group-hover:text-[#f59e0b] text-xs sm:text-sm truncate block transition-colors">
                      {track.title}
                    </span>
                    {track.isGaneshPuja && (
                      <span className="text-[8px] px-1 py-0.2 bg-amber-950/60 border border-amber-500/40 text-amber-300 font-mono shrink-0">
                        Puja
                      </span>
                    )}
                    {track.version === 'Remix' && (
                      <span className="text-[8px] px-1 py-0.2 bg-stone-800 text-stone-400 font-mono shrink-0">
                        Remix
                      </span>
                    )}
                  </div>

                  {/* Artist Line */}
                  <div className="text-xs font-sans text-stone-400 truncate">
                    {track.artist}
                  </div>

                  {/* Movie, Language & Year Line */}
                  <div className="text-xs font-sans text-stone-400 truncate flex items-center gap-1.5 pt-0.5">
                    {showMovie && (
                      <>
                        <span className="truncate max-w-[120px] text-stone-400">{track.movie || track.album || 'Single'}</span>
                        <span className="text-stone-600">•</span>
                      </>
                    )}
                    {showLanguage && (
                      <>
                        <span className="text-stone-400">{track.language}</span>
                        <span className="text-stone-600">•</span>
                      </>
                    )}
                    <span className="font-mono text-[11px] text-stone-500">{track.year || 'OST'}</span>
                  </div>
                </div>
              </div>

              {/* 3. Right Action Area: Duration & Large Touch-Friendly Play Button */}
              <div className="shrink-0 flex flex-col items-end gap-1.5 pl-1 relative z-10">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlaySong(track);
                  }}
                  aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                  className={`min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center border transition-all cursor-pointer ${
                    isCurrent && isPlaying
                      ? 'bg-[#f59e0b] border-[#f59e0b] text-stone-950 font-semibold'
                      : 'bg-stone-900/90 hover:bg-stone-800 border-stone-700 text-stone-300 hover:text-[#f59e0b]'
                  }`}
                >
                  {isCurrent && isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 ml-0.5 fill-current" />
                  )}
                </button>
                <span className="text-[11px] font-mono text-stone-500">
                  {formatDuration(track.duration)}
                </span>
              </div>
            </div>
          </React.Fragment>
        );
      })}
      </div>

      {/* ─── Desktop View (>= md): Full Multi-Column Table (Entire Row Clickable) ─── */}
      <div className="hidden md:block w-full overflow-x-auto">
        <table className="w-full text-left border-collapse font-sans text-xs">
          <thead>
            <tr className="border-b border-stone-800 bg-stone-900/50 text-stone-400 font-sans text-xs font-medium uppercase tracking-wider">
              <th className="py-2.5 px-3 w-12 text-center">#</th>
              {showCover && <th className="py-2.5 px-2 w-12"></th>}
              <th className="py-2.5 px-3">Title</th>
              <th className="py-2.5 px-3">Artist</th>
              {showMovie && <th className="py-2.5 px-3">Movie / Album</th>}
              {showLanguage && <th className="py-2.5 px-3">Language</th>}
              <th className="py-2.5 px-3 text-center w-16">Year</th>
              <th className="py-2.5 px-3 text-right w-16">Time</th>
              <th className="py-2.5 px-3 w-12 text-center">Play</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-800/60">
            {tracks.map((track, index) => {
              const isCurrent = currentTrack?.id === track.id;
              const canonicalUrl = getCanonicalSongUrl(track);

              return (
                <React.Fragment key={track.id}>
                  {index > 0 && index % 10 === 0 && (
                    <tr className="bg-[#0a0806] border-y border-stone-800/80">
                      <td colSpan={10} className="py-4 px-2 text-center">
                        <div className="flex justify-center w-full overflow-hidden">
                          <AdBanner format="728x90" showLabel={true} />
                        </div>
                      </td>
                    </tr>
                  )}
                  <tr
                    onClick={(e) => {
                      const target = e.target as HTMLElement;
                      if (target.closest('button')) return;
                      navigate(canonicalUrl);
                    }}
                  className={`transition-colors duration-150 group cursor-pointer ${
                    isCurrent ? 'bg-[#f59e0b]/10 text-amber-200' : 'hover:bg-stone-900/50 text-stone-300'
                  }`}
                >
                  {/* 1. Track Number */}
                  <td className="py-2.5 px-3 text-center font-mono text-[11px] text-stone-500 group-hover:text-stone-300">
                    {isCurrent && isPlaying ? (
                      <Volume2 className="w-3.5 h-3.5 mx-auto text-[#f59e0b] animate-pulse" />
                    ) : (
                      String(track.order).padStart(3, '0')
                    )}
                  </td>

                  {/* 2. Cover Art */}
                  {showCover && (
                    <td className="py-2.5 px-2">
                      <Link
                        href={canonicalUrl}
                        className="block w-9 h-9 border border-stone-800 bg-stone-900 overflow-hidden relative shrink-0 group-hover:border-amber-400 transition-colors"
                      >
                        <img
                          src={track.cover || '/assets/room-desktop.webp'}
                          alt={`${track.title} song cover from ${track.movie || track.album || 'Single'}`}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
                          }}
                        />
                      </Link>
                    </td>
                  )}

                  {/* 3. Title */}
                  <td className="py-2.5 px-3 font-medium">
                    <div className="flex items-center gap-2">
                      <Link
                        href={canonicalUrl}
                        className="font-medium text-stone-100 group-hover:text-[#f59e0b] transition-colors truncate max-w-[220px] lg:max-w-md xl:max-w-xl block"
                      >
                        {track.title}
                      </Link>
                      {track.isGaneshPuja && (
                        <span className="text-[9px] px-1.5 py-0.2 bg-amber-950/40 border border-amber-500/30 text-amber-300 font-mono">
                          Puja
                        </span>
                      )}
                      {track.version === 'Remix' && (
                        <span className="text-[9px] px-1 py-0.2 bg-stone-800 text-stone-400 font-mono">
                          Remix
                        </span>
                      )}
                    </div>
                  </td>

                  {/* 4. Artist */}
                  <td className="py-2.5 px-3 text-stone-400">
                    <span className="truncate max-w-[160px] lg:max-w-[240px] xl:max-w-[340px] block group-hover:text-stone-200 transition-colors">
                      {track.artist}
                    </span>
                  </td>

                  {/* 5. Movie */}
                  {showMovie && (
                    <td className="py-2.5 px-3 text-stone-400">
                      <span className="truncate max-w-[160px] lg:max-w-[220px] xl:max-w-[300px] block group-hover:text-stone-200 transition-colors">
                        {track.movie || '—'}
                      </span>
                    </td>
                  )}

                  {/* 6. Language */}
                  {showLanguage && (
                    <td className="py-2.5 px-3">
                      <span className="inline-block px-2 py-0.5 border border-stone-800 text-[11px] font-sans text-stone-400 group-hover:border-amber-500/40 group-hover:text-amber-300 transition-colors">
                        {track.language}
                      </span>
                    </td>
                  )}

                  {/* 7. Year */}
                  <td className="py-2.5 px-3 text-center font-mono text-stone-500 text-[11px] group-hover:text-stone-400">
                    {track.year || '—'}
                  </td>

                  {/* 8. Duration */}
                  <td className="py-2.5 px-3 text-right font-mono text-stone-500 text-[11px] group-hover:text-stone-400">
                    {formatDuration(track.duration)}
                  </td>

                  {/* 9. Play Button */}
                  <td className="py-2.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlaySong(track);
                      }}
                      aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                      className={`w-7 h-7 flex items-center justify-center border transition-all cursor-pointer ${
                        isCurrent && isPlaying
                          ? 'bg-[#f59e0b] border-[#f59e0b] text-stone-950 font-semibold'
                          : 'bg-stone-900/80 hover:bg-stone-800 border-stone-700 text-stone-300 hover:text-[#f59e0b]'
                      }`}
                    >
                      {isCurrent && isPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5 ml-0.5 fill-current" />
                      )}
                    </button>
                  </td>
                </tr>
              </React.Fragment>
            );
          })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
