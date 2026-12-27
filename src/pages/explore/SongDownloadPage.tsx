import songPaths from '../../data/songPaths.json';
import React, { useEffect, useMemo, useState } from 'react';
import { Download, Play, Pause, Radio, ArrowLeft, AlertCircle, Loader2, Check } from 'lucide-react';
import { Link, useRouter } from '../../router/Router';
import {
  findTrackByCanonicalParams,
  getCanonicalSongUrl,
  getTrackLangSlug,
  getTrackMovieSlug,
} from '../../utils/musicData';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { updateSeo } from '../../utils/seo';
import { AdBanner } from '../../components/ads';

interface SongDownloadPageProps {
  language: string;
  movie: string;
  song: string;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor((seconds || 0) / 60);
  const secs = Math.floor((seconds || 0) % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const SongDownloadPage: React.FC<SongDownloadPageProps> = ({
  language,
  movie,
  song,
}) => {
  const { navigate } = useRouter();
  const { currentTrack, isPlaying, togglePlay, playCustomQueue } = useAudio();
  const [downloadState, setDownloadState] = useState<'idle' | 'preparing' | 'downloaded'>('idle');

  const track = useMemo(() => {
    return findTrackByCanonicalParams(language, movie, song);
  }, [language, movie, song]);

  const canonicalSongUrl = useMemo(() => (track ? getCanonicalSongUrl(track) : ''), [track]);
  const isCurrent = currentTrack?.id === track?.id;
  const hasAudio = Boolean(track?.src);

  // Set SEO meta tags: Download page must point canonical back to song page and use noindex
  useEffect(() => {
    if (!track) {
      updateSeo({
        title: 'Song Not Found — Bachelor Baithak',
        description: 'The requested song download was not found in Bachelor Baithak.',
        path: `/explore/music/${language}/${movie}/${song}/download`,
        noIndex: true,
      });
      return;
    }

    const movieName = track.movie?.trim() || track.album?.trim() || 'Single';
    updateSeo({
      title: `Download ${track.title} MP3 — ${movieName} | Bachelor Baithak`,
      description: `Download ${track.title} MP3 audio from ${movieName} on Bachelor Baithak.`,
      path: `/explore/music/${language}/${movie}/${song}/download`,
      canonicalPath: songPaths[track.id as keyof typeof songPaths] || canonicalSongUrl, // Canonical points strictly to main song detail page
      noIndex: true, // Prevents download page from competing with song page in search engines
      image: track.cover,
      type: 'music.song',
    });
  }, [track, language, movie, song, canonicalSongUrl]);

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
          The requested song could not be found for download in the Bachelor Baithak music library.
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

  const movieDisplayName = track.movie?.trim() || track.album?.trim() || 'Single';
  const langSlug = getTrackLangSlug(track);
  const movieSlug = getTrackMovieSlug(track);

  // Manual explicit click-to-download action
  const handleDownload = () => {
    if (!track.src || downloadState === 'preparing') return;

    setDownloadState('preparing');

    // Brief preparation state before executing browser file stream
    setTimeout(() => {
      try {
        const filename = track.src.split('/').pop() || `${song}.mp3`;
        const link = document.createElement('a');
        link.href = track.src;
        link.setAttribute('download', filename);
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setDownloadState('downloaded');

        // Reset state after 3 seconds
        setTimeout(() => {
          setDownloadState('idle');
        }, 3000);
      } catch (err) {
        console.error('Download execution error:', err);
        setDownloadState('idle');
      }
    }, 450);
  };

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
    <div className="max-w-3xl lg:max-w-5xl mx-auto space-y-6">
      {/* ─── Breadcrumbs (Taxonomy-Aligned & Responsive Wrap) ─── */}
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
        <Link href={canonicalSongUrl} className="py-0.5 hover:text-stone-300 transition-colors truncate max-w-[140px] sm:max-w-none inline-block">
          {track.title}
        </Link>
        <span className="text-stone-600">/</span>
        <span className="text-amber-400 font-medium py-0.5 inline-block">Download</span>
      </nav>

      <div className="flex flex-col lg:flex-row items-start justify-center gap-6">
        {/* ─── Dedicated Download Card (Editorial & Rectangular) ─── */}
        <div className="flex-1 w-full border border-stone-800 bg-[#14100c] p-4 xs:p-6 sm:p-8 lg:p-10 space-y-6 sm:space-y-8">
        {/* Section Header */}
        <div className="border-b border-stone-800/80 pb-4">
          <div className="text-[11px] font-sans font-medium uppercase tracking-wider text-amber-400">
            Download MP3
          </div>
          <h1 className="font-display text-2xl xs:text-3xl sm:text-4xl font-medium text-stone-100 mt-1">
            Download &ldquo;{track.title}&rdquo; MP3
          </h1>
          <p className="text-xs sm:text-sm text-stone-400 font-sans mt-1.5 leading-relaxed">
            Download the original MP3 audio for <strong className="text-stone-200">{track.title}</strong> from {movieDisplayName} on Bachelor Baithak.
          </p>
        </div>

        {/* Dynamic Song Information Box */}
        <div className="border border-stone-800 bg-stone-900/40 p-4 sm:p-6 flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6">
          {/* Cover Artwork */}
          <div className="w-32 h-32 xs:w-36 xs:h-36 sm:w-44 sm:h-44 border border-stone-700 bg-stone-900 shrink-0 overflow-hidden shadow-xl mx-auto sm:mx-0">
            <img
              src={track.cover}
              alt={`${track.title} song cover from ${movieDisplayName} (${track.year || 'OST'})`}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
              }}
            />
          </div>

          {/* Song Metadata */}
          <div className="flex-1 min-w-0 text-center sm:text-left space-y-2 w-full">
            <div>
              <div className="font-display text-xl sm:text-2xl text-stone-100 font-semibold truncate">
                {track.title}
              </div>
              <div className="text-sm font-sans font-medium text-stone-300 mt-0.5 truncate">
                {movieDisplayName}
              </div>
              <div className="text-xs font-sans text-[#ffc174] font-medium mt-1 truncate">
                {track.artist}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2 text-xs">
              <span className="px-2 py-0.5 border border-stone-800 bg-stone-900 font-sans text-stone-300 text-[11px]">
                {track.language}
              </span>
              {track.year && (
                <span className="px-2 py-0.5 border border-stone-800 bg-stone-900 font-mono text-stone-400 text-[11px]">
                  {track.year}
                </span>
              )}
              <span className="px-2 py-0.5 border border-stone-800 bg-stone-900 font-mono text-stone-400 text-[11px]">
                {formatDuration(track.duration)}
              </span>
              {track.version && (
                <span className="px-2 py-0.5 border border-stone-800 bg-stone-900 font-sans text-stone-400 text-[11px]">
                  {track.version}
                </span>
              )}
            </div>

            <div className="pt-2 text-xs font-sans text-stone-400">
              Original audio • High quality MP3 • Free download
            </div>
          </div>
        </div>

        {/* ─── Actual Download Button Zone ─── */}
        <div className="border-t border-stone-800/80 pt-6 space-y-4">
          <div>
            {hasAudio ? (
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloadState === 'preparing'}
                className={`min-h-[48px] w-full sm:w-auto px-8 py-3 font-sans font-semibold text-xs transition-all flex items-center justify-center gap-2.5 shadow-md cursor-pointer ${
                  downloadState === 'preparing'
                    ? 'bg-amber-600/80 text-black cursor-wait'
                    : downloadState === 'downloaded'
                    ? 'bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-black'
                    : 'bg-[#f59e0b] hover:bg-amber-400 active:scale-98 text-black'
                }`}
              >
                {downloadState === 'preparing' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-black" />
                    <span>Preparing Download...</span>
                  </>
                ) : downloadState === 'downloaded' ? (
                  <>
                    <Check className="w-4 h-4 text-black stroke-[2.5]" />
                    <span>Download Started (Click to re-download)</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Download MP3</span>
                  </>
                )}
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 px-5 py-3 border border-stone-800 bg-stone-900/60 text-stone-400 text-xs font-sans">
                <AlertCircle className="w-4 h-4 text-stone-500" />
                <span>Download unavailable</span>
              </div>
            )}
          </div>

          {/* Secondary Actions: Back to Song / Listen Online / Open in Baithak */}
          <div className="flex flex-col xs:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-2 w-full">
            <Link
              href={canonicalSongUrl}
              className="min-h-[44px] px-5 py-2.5 border border-stone-700 bg-stone-900/80 hover:border-amber-400 hover:text-amber-300 active:scale-98 text-stone-200 text-xs font-sans font-medium transition-all flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>← View Song Details</span>
            </Link>

            <button
              type="button"
              onClick={handlePlay}
              className="min-h-[44px] px-5 py-2.5 border border-stone-800 hover:border-stone-700 bg-stone-900 text-stone-300 hover:text-white active:scale-98 text-xs font-sans font-medium transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isCurrent && isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current text-amber-400" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current text-amber-400" />
                  <span>Play Song</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenInBaithak}
              className="min-h-[44px] px-5 py-2.5 border border-stone-800 bg-[#16120e] hover:border-stone-700 text-stone-300 hover:text-white active:scale-98 text-xs font-sans font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 text-amber-500" />
              <span>Open in Baithak</span>
            </button>
          </div>

          {/* In-Card Sponsor Ad Unit (468x60 tablet/desktop, 300x250 mobile) */}
          <div className="pt-5 border-t border-stone-800/60 flex flex-col items-center justify-center w-full overflow-hidden">
            <div className="hidden sm:flex justify-center w-full">
              <AdBanner format="468x60" showLabel={true} />
            </div>
            <div className="flex sm:hidden justify-center w-full">
              <AdBanner format="300x250" showLabel={true} />
            </div>
          </div>
        </div>
      </div>

      {/* ─── Desktop Side Skyscraper Ad (160x600) ─── */}
      <aside aria-label="Advertisement" className="hidden lg:flex flex-col items-center shrink-0 sticky top-20">
        <AdBanner format="160x600" showLabel={true} />
      </aside>
    </div>
  </div>
);
};
