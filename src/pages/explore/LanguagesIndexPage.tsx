import React from 'react';
import { getAllLanguages } from '../../utils/musicData';
import { setExploreSEO } from '../../utils/seo';
import { Link } from '../../router/Router';
import { AdBanner } from '../../components/ads';

export const LanguagesIndexPage: React.FC = () => {
  const languages = getAllLanguages();

  setExploreSEO({
    title: 'Indian Songs by Language | Bachelor Baithak',
    description: 'Browse songs by language on Bachelor Baithak. Find Hindi, Tamil, Telugu, Odia, Malayalam, Kannada, Punjabi, Marathi, Sanskrit and other available Indian songs.',
    canonicalPath: '/explore/languages',
  });

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-stone-300 transition-colors">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="hover:text-stone-300 transition-colors">Explore</Link>
        <span className="text-stone-600">/</span>
        <span className="text-stone-300 font-medium">Languages</span>
      </nav>

      {/* Header */}
      <div className="border border-stone-800 bg-[#14100c] p-6 sm:p-8 space-y-2">
        <div className="inline-block px-2.5 py-1 text-[11px] font-sans font-medium tracking-wider uppercase bg-amber-500/10 text-amber-300 border border-amber-500/30">
          Languages
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-medium text-stone-100 tracking-tight">
          Indian Songs by Language
        </h1>
        <p className="text-xs sm:text-sm font-sans text-stone-400 max-w-2xl leading-relaxed">
          Browse songs by language on Bachelor Baithak. Find Hindi, Tamil, Telugu, Odia, Malayalam, Kannada, Punjabi, Marathi, Sanskrit and other available Indian songs.
        </p>
      </div>

      {/* ─── In-Between Ad: Above Languages Grid ─── */}
      <div className="flex justify-center items-center w-full py-1 overflow-hidden">
        <div className="hidden md:flex justify-center w-full">
          <AdBanner format="728x90" showLabel={true} />
        </div>
        <div className="flex md:hidden justify-center w-full">
          <AdBanner format="300x250" showLabel={true} />
        </div>
      </div>

      {/* Languages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {languages.map((lang, idx) => (
          <React.Fragment key={lang.slug}>
            {idx > 0 && idx % 6 === 0 && (
              <div className="col-span-full py-2 flex justify-center items-center overflow-hidden">
                <div className="hidden md:flex justify-center w-full">
                  <AdBanner format="728x90" showLabel={true} />
                </div>
                <div className="flex md:hidden justify-center w-full">
                  <AdBanner format="300x250" showLabel={true} />
                </div>
              </div>
            )}
            <Link
              href={`/explore/languages/${lang.slug}`}
              className="group flex flex-col justify-between p-6 border border-stone-800 bg-[#14100c] hover:border-amber-500/50 hover:bg-[#1c1815] transition-all duration-200"
            >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-sans text-stone-400">
                  <strong className="font-mono text-amber-400 font-normal">{lang.songCount}</strong> {lang.songCount === 1 ? 'Song' : 'Songs'}
                </span>
                <span className="text-xs font-sans text-stone-400 group-hover:text-amber-300 group-hover:translate-x-0.5 transition-all">
                  Explore →
                </span>
              </div>
              <h2 className="text-xl font-display font-medium text-stone-100 group-hover:text-amber-200 transition-colors">
                {lang.language}
              </h2>

              {lang.topArtists.length > 0 && (
                <div className="mt-3">
                  <p className="text-[10px] font-sans font-medium uppercase tracking-wider text-stone-400 mb-1">
                    Featured Artists
                  </p>
                  <p className="text-xs font-sans text-stone-300 line-clamp-2">
                    {lang.topArtists.join(', ')}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-stone-800/80 flex items-center justify-between text-xs font-sans text-stone-400">
              <span>Language</span>
              <span className="text-amber-400 font-medium">View Songs</span>
            </div>
          </Link>
        </React.Fragment>
      ))}
      </div>
    </div>
  );
};
