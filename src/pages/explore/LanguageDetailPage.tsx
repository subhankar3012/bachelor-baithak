import React from 'react';
import { getLanguageBySlug, TRACKS, getLanguageSeoDescription } from '../../utils/musicData';
import { setExploreSEO } from '../../utils/seo';
import { Link } from '../../router/Router';
import { SongTable } from '../../components/explore/SongTable';
import { useAudio } from '../../contexts/AudioPlayerContext';

interface LanguageDetailPageProps {
  slug: string;
}

export const LanguageDetailPage: React.FC<LanguageDetailPageProps> = ({ slug }) => {
  const lang = getLanguageBySlug(slug);
  const { playCustomQueue } = useAudio();

  if (!lang) {
    setExploreSEO({
      title: 'Language Not Found | Bachelor Baithak',
      description: 'The requested language could not be found in the Bachelor Baithak music catalog.',
      noIndex: true,
    });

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
        <h1 className="font-display text-2xl text-stone-100">Language Not Found</h1>
        <p className="text-xs font-sans text-stone-400">
          We couldn&apos;t find songs in this language in the Bachelor Baithak catalog.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/explore/languages"
            className="inline-block px-5 py-2.5 bg-amber-500 text-stone-950 font-sans font-medium text-xs hover:bg-amber-400 transition-colors"
          >
            ← Return to All Languages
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

  const seoDescription = getLanguageSeoDescription(lang);

  setExploreSEO({
    title: `${lang.language} Songs & ${lang.language} Music | Bachelor Baithak`,
    description: `${seoDescription} Explore ${lang.songCount} tracks by ${lang.topArtists.slice(0, 3).join(', ')} and more.`,
    canonicalPath: `/explore/languages/${lang.slug}`,
  });

  const handlePlayAll = (shuffle = false) => {
    if (lang.tracks.length === 0) return;
    const tracksToPlay = shuffle
      ? [...lang.tracks].sort(() => Math.random() - 0.5)
      : [...lang.tracks];
    const indices = tracksToPlay
      .map((t) => TRACKS.findIndex((allT) => allT.id === t.id))
      .filter((i) => i !== -1);
    const hasGanesh = lang.tracks.some((t) => t.isGaneshPuja);
    playCustomQueue(indices, indices[0], `${lang.language} Songs`, hasGanesh);
  };

  return (
    <div className="space-y-8">
      {/* Breadcrumb (Responsive wrap) */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-sans text-stone-400">
        <Link href="/" className="py-0.5 hover:text-amber-300 transition-colors inline-block">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="py-0.5 hover:text-amber-300 transition-colors inline-block">Explore</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore/languages" className="py-0.5 hover:text-amber-300 transition-colors inline-block">Languages</Link>
        <span className="text-stone-600">/</span>
        <span className="text-amber-400 py-0.5 inline-block">{lang.language} Music</span>
      </nav>

      {/* Header Banner */}
      <div className="border border-stone-800 bg-[#14100c] p-4 xs:p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 sm:gap-6">
          <div>
            <div className="inline-block px-2.5 py-1 text-[11px] font-sans font-medium tracking-wider uppercase bg-amber-500/10 text-amber-300 border border-amber-500/30 mb-2.5">
              Indian Linguistic Archive
            </div>
            <h1 className="text-xl xs:text-2xl sm:text-3xl font-display font-medium text-stone-100 tracking-tight">
              {lang.language} Songs & {lang.language} Music
            </h1>
            <p className="mt-2 text-xs sm:text-sm font-sans text-stone-400 max-w-2xl leading-relaxed">
              {seoDescription}
            </p>
            {lang.topArtists.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 xs:gap-2 text-xs font-sans text-stone-400">
                <span className="text-[10px] font-sans font-medium uppercase tracking-wider text-stone-500">Notable singers:</span>
                {lang.topArtists.map((artist) => (
                  <span
                    key={artist}
                    className="px-2 py-0.5 border border-stone-800 bg-stone-900 font-sans text-stone-300 text-[11px]"
                  >
                    {artist}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col xs:flex-row sm:flex-col lg:flex-row gap-2.5 sm:gap-2 lg:gap-3 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => handlePlayAll(false)}
              className="min-h-[44px] px-5 lg:px-6 py-2.5 bg-amber-500 text-black font-semibold font-sans text-xs hover:bg-amber-400 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 flex-1 lg:flex-initial shadow-sm"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>Play All</span>
            </button>
            <button
              type="button"
              onClick={() => handlePlayAll(true)}
              className="min-h-[44px] px-5 lg:px-6 py-2.5 border border-stone-700 bg-stone-900 text-stone-200 font-sans font-medium text-xs hover:border-amber-400 hover:text-amber-300 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 flex-1 lg:flex-initial"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
              </svg>
              <span>Shuffle</span>
            </button>
          </div>
        </div>
      </div>

      {/* Song Table */}
      <div className="space-y-4">
        <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
          Featured {lang.language} Songs & Soundtracks (<span className="font-mono font-normal">{lang.songCount}</span>)
        </h2>
        <SongTable tracks={lang.tracks} />
      </div>
    </div>
  );
};
