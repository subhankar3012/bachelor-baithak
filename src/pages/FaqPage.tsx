import React, { useState, useEffect } from 'react';
import { ChevronDown, HelpCircle, Music, Search, Radio, Sparkles } from 'lucide-react';
import { Link } from '../router/Router';
import { updateSeo } from '../utils/seo';
import { SongSuggestionModal } from '../components/SongSuggestionModal';
import { AdBanner } from '../components/ads';

interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

const FAQ_LIST: FaqEntry[] = [
  {
    id: 'what-is-bb',
    question: 'What is Bachelor Baithak?',
    answer:
      'Bachelor Baithak is an independent, cozy Indian music listening room and music discovery archive. It is designed to evoke the quiet warmth of late-night gatherings where tea brews and timeless Indian melodies drift through the air — free of algorithms, advertisements, and social media clutter.',
  },
  {
    id: 'how-music-library-works',
    question: 'How does the song library work?',
    answer:
      'The catalogue currently features over 273 curated tracks across 9 Indian languages (Hindi, Odia, Telugu, Tamil, Malayalam, Kannada, Punjabi, Marathi, and Sanskrit hymns). In the Live Room, tracks play in continuous sequential order. In the Explore section, you can discover individual tracks, playback singers, movie soundtracks, and curated mood playlists.',
  },
  {
    id: 'can-i-search',
    question: 'Can I search for songs, singers, and movies?',
    answer:
      'Yes! Use the Explore Search (/explore/search) to find any song title, playback artist (such as Arijit Singh or Shilpa Rao), movie soundtrack (such as Dhurandhar or Stree 2), release year, or language. Search delivers instant autocomplete suggestions as you type.',
  },
  {
    id: 'how-player-works',
    question: 'How does the music player work?',
    answer:
      'The custom audio player runs continuously across page navigation. You can Play, Pause, Skip forward/backward, and adjust volume or mute. Your volume level, mute state, active track, and exact playback position in seconds are remembered in your browser’s local storage so playback resumes seamlessly when you return.',
  },
  {
    id: 'random-play',
    question: 'Can I play songs randomly or shuffle?',
    answer:
      'Yes. In the Live Room, you can toggle the Shuffle button on the player stick. Across playlist, genre, and language pages in Explore, you will also find a "Shuffle" button to randomize playback across that specific selection.',
  },
  {
    id: 'explore-section',
    question: 'What is the Explore section?',
    answer:
      'Explore (/explore) is Bachelor Baithak’s music discovery hub. It organizes the 273-song collection into searchable categories: All Songs, Artists & Singers, Movie Soundtracks, Curated Playlists, Musical Genres, and Indian Languages, complete with detailed track metadata.',
  },
  {
    id: 'suggest-song',
    question: 'Can I suggest a song that is missing?',
    answer:
      'Yes! We actively welcome community recommendations. Tap the "Suggest a Song" button anywhere in the room or on the Explore pages to open our editorial suggestion form. If a recommended track fits the baithak mood, it will be added to the library.',
  },
  {
    id: 'song-not-found',
    question: 'What happens when a song is not found?',
    answer:
      'If your search does not match any existing song in our library, our Search page presents a zero-results helper card with an immediate option to suggest that exact song directly to our curators using our community Google Form.',
  },
  {
    id: 'can-i-download',
    question: 'Can I download songs for offline personal listening?',
    answer:
      'Yes. Every canonical song detail page has a dedicated Download page (/explore/music/{language}/{movie}/{song}/download) where you can download the high-quality MP3 audio file directly to your device for personal listening.',
  },
  {
    id: 'mobile-use',
    question: 'Can I use Bachelor Baithak on mobile phones?',
    answer:
      'Yes. Bachelor Baithak is fully mobile-first and responsive. The Live Room features an illustrated vertical artwork tuned for 9:16 mobile viewports, and the entire Explore ecosystem features touch-friendly 44px buttons, swipeable layouts, and a dedicated mobile navigation drawer.',
  },
  {
    id: 'what-is-live-room',
    question: 'What is the Live Room on the homepage?',
    answer:
      'The Live Room at "/" is a visual listening sanctuary featuring an atmospheric flat illustration, an ambient real-time clock, continuous sequential audio, and an anonymous online presence indicator showing how many listeners are hanging out with you in real time.',
  },
  {
    id: 'privacy-tracking',
    question: 'Does Bachelor Baithak track me or require an account?',
    answer:
      'No. There are zero accounts, no passwords, no email collection, no advertising trackers, and no third-party analytics cookies. All stored data is strictly client-side local storage used solely to remember your player state and room preferences.',
  },
];

export const FaqPage: React.FC = () => {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    'what-is-bb': true,
    'can-i-search': true,
  });
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);

  useEffect(() => {
    const faqSchemaItems = FAQ_LIST.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    }));

    updateSeo({
      title: 'Frequently Asked Questions | Bachelor Baithak',
      description:
        'Find answers about Bachelor Baithak — searching songs, audio player controls, suggesting missing tracks, playlist discovery, and listening offline.',
      path: '/faq',
      type: 'website',
      schema: [
        {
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
              name: 'FAQ',
              item: 'https://bachelorbaithak.netlify.app/faq',
            },
          ],
        },
        {
          '@type': 'FAQPage',
          mainEntity: faqSchemaItems,
        },
      ],
    });
  }, []);

  const toggleAccordion = (id: string) => {
    setOpenIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 sm:space-y-12 pb-12">
      {/* ─── Breadcrumb ─── */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-amber-300 transition-colors">
          Home
        </Link>
        <span className="text-stone-600">/</span>
        <span className="text-amber-400 font-medium">FAQ</span>
      </nav>

      {/* ─── Header ─── */}
      <div className="border border-stone-800 bg-[#14100c] p-6 xs:p-8 sm:p-10 space-y-4">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 border border-amber-500/30 bg-amber-500/10 text-amber-300 text-[11px] font-sans font-medium uppercase tracking-wider">
          <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
          <span>Knowledge & Help</span>
        </div>
        <h1 className="font-display text-2xl xs:text-3xl sm:text-4xl font-medium text-stone-100">
          Frequently Asked Questions
        </h1>
        <p className="text-stone-400 text-xs sm:text-sm font-sans leading-relaxed max-w-2xl">
          Everything you need to know about using Bachelor Baithak, discovering Indian music, controlling the player, and submitting song recommendations.
        </p>
      </div>

      {/* ─── Accordion List ─── */}
      <div className="space-y-3" role="region" aria-label="Frequently Asked Questions Accordion">
        {FAQ_LIST.map((faq, idx) => {
          const isOpen = Boolean(openIds[faq.id]);
          return (
            <React.Fragment key={faq.id}>
              {(idx === 4 || idx === 8) && (
                <div className="py-2 flex justify-center items-center overflow-hidden">
                  <div className="hidden md:flex justify-center w-full">
                    <AdBanner format="728x90" showLabel={true} />
                  </div>
                  <div className="flex md:hidden justify-center w-full">
                    <AdBanner format="300x250" showLabel={true} />
                  </div>
                </div>
              )}
              <div
                className="border border-stone-800 bg-[#14100c] transition-colors"
              >
              <button
                type="button"
                id={`faq-btn-${faq.id}`}
                aria-expanded={isOpen}
                aria-controls={`faq-ans-${faq.id}`}
                onClick={() => toggleAccordion(faq.id)}
                className="w-full flex items-center justify-between gap-4 p-4 xs:p-5 text-left hover:bg-stone-900/40 transition-colors cursor-pointer group focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60"
              >
                <span className="font-display text-sm xs:text-base font-medium text-stone-100 group-hover:text-[#ffc174] transition-colors">
                  {faq.question}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-stone-400 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-amber-400' : 'group-hover:text-stone-200'
                  }`}
                />
              </button>

              {isOpen && (
                <div
                  id={`faq-ans-${faq.id}`}
                  role="region"
                  aria-labelledby={`faq-btn-${faq.id}`}
                  className="px-4 xs:px-5 pb-5 pt-1 text-xs xs:text-sm text-stone-300 font-sans leading-relaxed border-t border-stone-800/60 space-y-2"
                >
                  <p>{faq.answer}</p>
                </div>
              )}
            </div>
          </React.Fragment>
        );
      })}
      </div>

      {/* ─── Still have questions / Missing Song Callout ─── */}
      <div className="border border-stone-800 bg-[#16120e] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-sans font-semibold uppercase tracking-wider">
            <Music className="w-3.5 h-3.5" />
            <span>Missing a Favourite?</span>
          </div>
          <h2 className="font-display text-base font-medium text-stone-100">
            Suggest a song for Bachelor Baithak
          </h2>
          <p className="text-xs text-stone-400 font-sans leading-relaxed max-w-xl">
            Our library is curated manually. If your favourite Hindi, Odia, Telugu, Tamil, or regional track is missing, drop it in our recommendation box.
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

      {/* Suggest Song Modal */}
      {isSuggestOpen && (
        <SongSuggestionModal isOpen={isSuggestOpen} onClose={() => setIsSuggestOpen(false)} />
      )}
    </div>
  );
};

export default FaqPage;
