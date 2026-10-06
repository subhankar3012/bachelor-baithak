import React, { useEffect, useState } from 'react';
import { Compass, Music, Radio, Sparkles, Heart, Search, Disc, Globe } from 'lucide-react';
import { Link } from '../router/Router';
import { updateSeo } from '../utils/seo';
import { SongSuggestionModal } from '../components/SongSuggestionModal';
import { AdBanner } from '../components/ads';

export const AboutPage: React.FC = () => {
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);

  useEffect(() => {
    updateSeo({
      title: 'About Bachelor Baithak — Indian Music & Discovery | Bachelor Baithak',
      description:
        'Learn about Bachelor Baithak — a cozy digital sanctuary for Indian music listening and discovery, featuring curated Hindi, Odia, Telugu, Tamil, and regional tracks.',
      path: '/about',
      type: 'website',
      schema: {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://bachelorbaithak.netlify.app/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'About',
            item: 'https://bachelorbaithak.netlify.app/about',
          },
        ],
      },
    });
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-8 sm:space-y-12 pb-12">
      {/* ─── Breadcrumb ─── */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-amber-300 transition-colors">
          Home
        </Link>
        <span className="text-stone-600">/</span>
        <span className="text-amber-400 font-medium">About</span>
      </nav>

      {/* ─── Header & Hero ─── */}
      <div className="border border-stone-800 bg-[#14100c] p-6 xs:p-8 sm:p-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-stone-800/80">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 border border-amber-500/30 bg-amber-500/10 text-amber-300 text-[11px] font-sans font-medium uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>The Story Behind The Space</span>
            </div>
            <h1 className="font-display text-2xl xs:text-3xl sm:text-4xl font-medium text-stone-100 leading-tight">
              About Bachelor Baithak
            </h1>
            <p className="text-stone-400 text-xs sm:text-sm font-sans leading-relaxed max-w-2xl">
              A quiet, atmospheric corner of the internet built for late-night listening, thoughtful discovery, and genuine connection with Indian music.
            </p>
          </div>

          <Link
            href="/"
            className="shrink-0 flex items-center justify-center p-4 border border-stone-800 bg-stone-900/60 hover:border-amber-500/40 transition-colors group"
            aria-label="Visit Bachelor Baithak Live Room"
          >
            <picture>
              <source srcSet="/assets/bb_initials.webp" type="image/webp" />
              <img
                src="/assets/bb_initials.png"
                alt="Bachelor Baithak"
                className="h-14 sm:h-16 w-auto object-contain transition-transform group-hover:scale-105"
                width={70}
                height={52}
              />
            </picture>
          </Link>
        </div>

        {/* ─── Section 1: What is Bachelor Baithak ─── */}
        <section className="space-y-3 text-stone-300 text-xs sm:text-sm font-sans leading-relaxed">
          <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
            What is Bachelor Baithak?
          </h2>
          <p>
            In Indian culture, a <em>baithak</em> is an intimate gathering space — a room where friends sit together without pretension, share hot cups of chai, talk about life, and listen to music drifting through the air.
          </p>
          <p>
            <strong>Bachelor Baithak</strong> translates that feeling into a digital sanctuary. It is a slow, relaxed web experience where you can step away from endless algorithmic feeds, loud notifications, and engagement-driven noise. There are no user accounts to create, no ads interrupting songs, and no algorithms judging your taste. You simply open the room, press play, and let the atmosphere take over.
          </p>
        </section>

        {/* ─── Section 2: Two Ways to Listen ─── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
          <div className="border border-stone-800/80 bg-stone-900/30 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-sans font-semibold uppercase tracking-wider">
              <Radio className="w-4 h-4" />
              <span>The Live Room</span>
            </div>
            <h3 className="font-display text-base font-medium text-stone-100">
              Atmospheric & Uninterrupted
            </h3>
            <p className="text-xs text-stone-400 font-sans leading-relaxed">
              The main room on the homepage represents a cozy late-night flat. Music plays continuously in an uninterrupted sequence with live presence indicators and ambient clock. It’s designed to run in a background tab during work, study, or late-night chai.
            </p>
            <div className="pt-2">
              <Link
                href="/"
                className="text-xs font-sans font-medium text-[#ffc174] hover:text-amber-300 transition-colors inline-flex items-center gap-1"
              >
                Open Live Room →
              </Link>
            </div>
          </div>

          <div className="border border-stone-800/80 bg-stone-900/30 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-sans font-semibold uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              <span>Explore Archive</span>
            </div>
            <h3 className="font-display text-base font-medium text-stone-100">
              Discovery & Catalog
            </h3>
            <p className="text-xs text-stone-400 font-sans leading-relaxed">
              When you want to look deeper, the Explore section provides structured access to the entire 273-track music catalogue. Browse playback singers, film soundtracks, curated mood playlists, language archives, or use instant search.
            </p>
            <div className="pt-2">
              <Link
                href="/explore"
                className="text-xs font-sans font-medium text-[#ffc174] hover:text-amber-300 transition-colors inline-flex items-center gap-1"
              >
                Enter Explore Archive →
              </Link>
            </div>
          </div>
        </div>

        {/* ─── In-Between Ad: Between About Sections ─── */}
        <div className="flex justify-center items-center w-full py-2 overflow-hidden">
          <div className="hidden md:flex justify-center w-full">
            <AdBanner format="728x90" showLabel={true} />
          </div>
          <div className="flex md:hidden justify-center w-full">
            <AdBanner format="300x250" showLabel={true} />
          </div>
        </div>

        {/* ─── Section 3: The Music ─── */}
        <section className="space-y-3 pt-4 border-t border-stone-800/80 text-stone-300 text-xs sm:text-sm font-sans leading-relaxed">
          <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100 flex items-center gap-2">
            <Globe className="w-4 h-4 text-amber-400" />
            <span>The Music & Represented Traditions</span>
          </h2>
          <p>
            The collection contains over <strong>273 curated tracks</strong> spanning multiple decades and Indian linguistic regions. The catalogue is intentionally diverse:
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-sans text-stone-400 pt-1">
            <li className="flex items-start gap-2">
              <span className="text-amber-400 mt-0.5">•</span>
              <span><strong>Hindi Cinema & Classics:</strong> Iconic Bollywood soundtracks, 2000s nostalgic favourites, and modern soulful compositions.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-400 mt-0.5">•</span>
              <span><strong>South Indian Cinema:</strong> Celebrated Telugu, Tamil, Malayalam, and Kannada melodies from visionary music directors.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-400 mt-0.5">•</span>
              <span><strong>Regional Heritage:</strong> Soul-stirring Odia folk and contemporary melodies, energetic Punjabi rhythms, and Marathi gems.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-400 mt-0.5">•</span>
              <span><strong>Devotional & Sacred:</strong> Reverent Sanskrit stotrams and celebratory Ganesh Puja hymns that honor spiritual tradition.</span>
            </li>
          </ul>
        </section>

        {/* ─── Section 4: Suggest a Song Callout ─── */}
        <div className="border border-stone-800 bg-[#16120e] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-sans font-semibold uppercase tracking-wider">
              <Music className="w-3.5 h-3.5" />
              <span>Community Suggestions</span>
            </div>
            <h3 className="font-display text-base font-medium text-stone-100">
              Notice a song we&apos;re missing?
            </h3>
            <p className="text-xs text-stone-400 font-sans leading-relaxed max-w-xl">
              Bachelor Baithak grows through listener recommendations. If there’s a song, singer, or soundtrack you love that belongs in the baithak, submit it to our editorial queue.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsSuggestOpen(true)}
            className="shrink-0 px-4 py-2.5 bg-[#f59e0b] hover:bg-amber-400 text-stone-950 font-sans font-medium text-xs transition-colors cursor-pointer"
          >
            Suggest a Song →
          </button>
        </div>

        {/* ─── Section 5: Helpful Navigation ─── */}
        <div className="pt-6 border-t border-stone-800/80 flex flex-wrap items-center justify-between gap-4 text-xs font-sans text-stone-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-stone-500 font-medium">Quick Navigation:</span>
            <Link href="/explore" className="hover:text-amber-300 transition-colors">
              Explore
            </Link>
            <span className="text-stone-700">·</span>
            <Link href="/explore/songs" className="hover:text-amber-300 transition-colors">
              All Songs
            </Link>
            <span className="text-stone-700">·</span>
            <Link href="/explore/search" className="hover:text-amber-300 transition-colors">
              Search
            </Link>
            <span className="text-stone-700">·</span>
            <Link href="/faq" className="hover:text-amber-300 transition-colors">
              FAQ
            </Link>
          </div>

          <div className="text-stone-500">
            Crafted with care for Indian music lovers.
          </div>
        </div>
      </div>

      {/* Suggest Song Modal */}
      {isSuggestOpen && (
        <SongSuggestionModal isOpen={isSuggestOpen} onClose={() => setIsSuggestOpen(false)} />
      )}
    </div>
  );
};

export default AboutPage;
