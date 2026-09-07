import React from 'react';
import { getAllLanguages } from '../../utils/musicData';
import { setExploreSEO } from '../../utils/seo';
import { Link } from '../../router/Router';

export const LanguagesIndexPage: React.FC = () => {
  const languages = getAllLanguages();

  setExploreSEO({
    title: 'Indian Music by Language | Bachelor Baithak',
    description: 'Browse songs across Indian languages in the Bachelor Baithak library — Hindi, Odia, Telugu, Tamil, Malayalam, Kannada, Punjabi, Marathi, and Sanskrit.',
    canonicalPath: '/explore/languages',
  });

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-amber-300 transition-colors">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="hover:text-amber-300 transition-colors">Explore</Link>
        <span className="text-stone-600">/</span>
        <span className="text-amber-400">Languages</span>
      </nav>

      {/* Header */}
      <div className="border border-stone-800 bg-[#14100c] p-6 sm:p-8 space-y-2">
        <div className="inline-block px-2.5 py-1 text-[11px] font-sans font-medium tracking-wider uppercase bg-amber-500/10 text-amber-300 border border-amber-500/30">
          Indian Linguistic Catalog
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-medium text-stone-100 tracking-tight">
          Indian Music by Language
        </h1>
        <p className="text-xs sm:text-sm font-sans text-stone-400 max-w-2xl leading-relaxed">
          From Hindi Bollywood blockbusters and soulful South Indian compositions across Telugu, Tamil, Malayalam, and Kannada, to regional Odia gems, festive Marathi beats, Punjabi folk, and classical Sanskrit hymns — explore the rich multilingual fabric of Bachelor Baithak.
        </p>
      </div>

      {/* Languages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {languages.map((lang) => (
          <Link
            key={lang.slug}
            href={`/explore/languages/${lang.slug}`}
            className="group flex flex-col justify-between p-6 border border-stone-800 bg-[#14100c] hover:border-amber-500/50 hover:bg-[#1c1815] transition-all duration-200"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-sans text-stone-400">
                  <strong className="font-mono text-amber-400 font-normal">{lang.songCount}</strong> {lang.songCount === 1 ? 'Track' : 'Tracks'}
                </span>
                <span className="text-xs font-sans text-stone-400 group-hover:text-amber-300 group-hover:translate-x-0.5 transition-all">
                  Browse →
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
              <span>Language Catalogue</span>
              <span className="text-amber-400 font-medium">View Songs</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};
