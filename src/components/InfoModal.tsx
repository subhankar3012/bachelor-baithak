import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, ChevronDown, Music, Sparkles, Sliders, ShieldCheck, Heart, Radio } from 'lucide-react';

export type InfoModalTab = 'about' | 'faq' | null;

interface InfoModalProps {
  activeTab: InfoModalTab;
  onClose: () => void;
  onSelectTab: (tab: InfoModalTab) => void;
}

interface FaqItem {
  id: string;
  q: string;
  a: string;
}

const FAQS: FaqItem[] = [
  {
    id: 'what-is-bb',
    q: 'What is Bachelor Baithak?',
    a: 'It is a small, cozy place on the internet — a digital baithak where anyone can drop in, listen to curated music, soak in the room atmosphere, and hang out. There are no algorithms, no feeds, no ads, and no sign-ups.',
  },
  {
    id: 'is-late-night-only',
    q: 'Is Bachelor Baithak only for late nights?',
    a: 'No. While the room illustration captures the quiet mood of a night flat, the baithak is open 24/7. It is designed for morning chai, afternoon work sessions, evening breaks, and late nights alike.',
  },
  {
    id: 'account-required',
    q: 'Do I need an account or sign-up?',
    a: 'No. There are no accounts, passwords, emails, or user profiles. You simply open the link and you are immediately inside the room.',
  },
  {
    id: 'how-music-works',
    q: 'How does the music library work here?',
    a: 'Bachelor Baithak features a curated library of 273 Indian songs that play sequentially in a continuous loop or on shuffle. Beyond the live room, you can explore the entire catalog under Explore — with full search across songs, singers, soundtracks, and languages, plus handpicked playlists for late-night listening.',
  },
  {
    id: 'languages-genres',
    q: 'What languages and genres are available?',
    a: 'The collection features 273 tracks across 9 Indian languages — predominantly Hindi, alongside Odia, Telugu, Tamil, Malayalam, Kannada, Punjabi, Marathi, and sacred Sanskrit devotional songs. You will find Bollywood soundtracks, nostalgic 2000s melodies, acoustic ballads, highway road-trip hits, and festive Ganpati aartis.',
  },
  {
    id: 'playback-memory',
    q: 'Will my music keep playing or save if I reload?',
    a: 'Yes. Your current track, exact playback position (in seconds), volume level, and mute state are automatically saved in your browser local storage. When you reload or return later, playback resumes right where you left off.',
  },
  {
    id: 'keyboard-shortcuts',
    q: 'Are there keyboard shortcuts?',
    a: 'Yes. You can control playback easily from your keyboard: Spacebar (Play / Pause), Left / Right Arrows (Seek 10s backward / forward), Up / Down Arrows (Volume up / down), M (Mute / Unmute), N (Next track), and P (Previous track).',
  },
  {
    id: 'floating-player',
    q: 'How does the desktop Floating Player work?',
    a: 'On desktop screens, clicking the Floating Player button detaches a compact, always-on-top window using the Document Picture-in-Picture API so you can control playback while working in other apps. On browsers without native PiP support, an in-page corner overlay appears instead. (This feature is desktop-only and hidden on mobile phones.)',
  },
  {
    id: 'online-indicator',
    q: 'What does the "● X online" indicator mean?',
    a: 'It shows the number of visitors currently connected to the baithak in real time. It is completely anonymous — there is no tracking, no user profiles, and opening multiple tabs on the same device counts as just one person.',
  },
  {
    id: 'live-chat-status',
    q: 'Can I send messages in Live Chat?',
    a: 'Not yet — Live Chat is currently under construction. When you open the chat drawer, you will see a scripted preview from the developer. Real-time messaging will be rolled out in a future update.',
  },
  {
    id: 'song-requests',
    q: 'Can I request or suggest a song?',
    a: 'Yes! While the active room queue is curated, you can submit song recommendations directly through the Music Suggestion modal in the room. You can also search the full 273-song catalog under Explore to discover existing tracks, singers, and film soundtracks already in the collection.',
  },
  {
    id: 'instagram-share',
    q: 'How does Instagram sharing work?',
    a: 'Clicking the Instagram button opens Instagram in a new tab and simultaneously copies a short, friendly invitation message containing the website link to your clipboard so you can paste it into a DM or story.',
  },
  {
    id: 'can-i-download',
    q: 'Can I download songs for offline listening?',
    a: 'Yes! Every song detail page in the Explore catalogue has a dedicated Download page where you can get the full MP3 audio file directly to your device for personal offline listening.',
  },
  {
    id: 'how-to-support',
    q: 'How can I support Bachelor Baithak?',
    a: 'Bachelor Baithak is completely free, ad-free, and independent. If you enjoy spending time here, you can support hosting costs by tapping the Support button to scan the authentic UPI QR code or copy the verified UPI ID (bachelorbaithak@ptaxis).',
  },
];

export const InfoModal: React.FC<InfoModalProps> = ({ activeTab, onClose, onSelectTab }) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Accessible Escape key handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeTab) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, onClose]);

  if (!activeTab) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={activeTab === 'about' ? 'About Bachelor Baithak' : 'Frequently Asked Questions'}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 select-none"
    >
      {/* Backdrop: translucent dark blur, room remains visible behind */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />

      {/* Modal Surface: warm bronze/stone card matching room visual identity */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-lg max-h-[86vh] flex flex-col rounded-3xl overflow-hidden pointer-events-auto bg-[#1c1815]/96 border border-[#f59e0b]/25 shadow-[0_25px_60px_rgba(0,0,0,0.95)] backdrop-blur-2xl text-[#eae1da]"
      >
        {/* Sticky Header with Tab Switcher & Close Button */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/[0.08] bg-[#1c1815]/90 flex-shrink-0">
          <div className="flex items-center gap-6" role="tablist" aria-label="Information categories">
            <button
              role="tab"
              aria-selected={activeTab === 'about'}
              aria-controls="panel-about"
              id="tab-about"
              onClick={() => onSelectTab('about')}
              className={`text-xs font-mono tracking-widest uppercase transition-all pb-1 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60 ${
                activeTab === 'about'
                  ? 'text-[#ffc174] font-semibold border-b-2 border-[#f59e0b]'
                  : 'text-[#d8c3ad]/70 hover:text-[#eae1da] border-b-2 border-transparent'
              }`}
            >
              About
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'faq'}
              aria-controls="panel-faq"
              id="tab-faq"
              onClick={() => onSelectTab('faq')}
              className={`text-xs font-mono tracking-widest uppercase transition-all pb-1 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60 ${
                activeTab === 'faq'
                  ? 'text-[#ffc174] font-semibold border-b-2 border-[#f59e0b]'
                  : 'text-[#d8c3ad]/70 hover:text-[#eae1da] border-b-2 border-transparent'
              }`}
            >
              FAQ
            </button>
          </div>

          <button
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#d8c3ad] hover:text-white bg-white/[0.04] hover:bg-white/[0.1] transition-all active:scale-90 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-5 sm:p-7 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#534434_transparent] space-y-6">
          {/* ════════════════════ ABOUT TAB ════════════════════ */}
          {activeTab === 'about' && (
            <div
              id="panel-about"
              role="tabpanel"
              aria-labelledby="tab-about"
              className="space-y-6 text-[#d8c3ad] text-[13.5px] font-sans leading-relaxed"
            >
              {/* Header block */}
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10.5px] font-mono uppercase tracking-wider text-[#ffc174] bg-[#f59e0b]/15 px-2.5 py-0.5 rounded-full border border-[#f59e0b]/30 mb-2.5">
                  <Radio className="w-3 h-3 text-[#ffc174]" />
                  <span>Digital Baithak</span>
                  <span className="text-[#a08e7a]">·</span>
                  <span className="text-[#ffbbbe]">Always Open</span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl text-[#eae1da] font-medium tracking-tight">
                  Bachelor Baithak
                </h3>
                <p className="mt-1.5 text-[#ffc174] font-serif italic text-sm sm:text-base">
                  &ldquo;Chai, music playing quietly, and no reason to rush.&rdquo;
                </p>
              </div>

              {/* Semantic About Bachelor Baithak Section */}
              <section
                aria-labelledby="about-heading"
                className="space-y-3 bg-[#110e0a]/60 border border-[#534434]/40 rounded-2xl p-4 sm:p-5"
              >
                <h2
                  id="about-heading"
                  className="font-display text-lg sm:text-xl text-[#eae1da] font-medium tracking-tight"
                >
                  About Bachelor Baithak
                </h2>
                <p className="text-[#d8c3ad]/90 leading-relaxed text-[13.5px]">
                  Bachelor Baithak is a simple and immersive space to listen to music online and enjoy Indian music, Hindi songs, nostalgic tracks, playlists and late-night favourites. Whether you usually listen on YouTube, Spotify, JioSaavn, Gaana or other music streaming platforms, Bachelor Baithak brings a curated listening experience into one relaxed digital baithak—made for songs, conversations, memories and those long late-night sessions with friends.
                </p>
              </section>

              {/* What can you do here? */}
              <div className="space-y-3.5">
                <h4 className="font-mono text-xs text-[#ffc174] uppercase tracking-wider font-semibold">
                  What can you do here?
                </h4>
                <ul className="space-y-2.5 text-[13px]">
                  <li className="flex items-start gap-2.5">
                    <Music className="w-4 h-4 text-[#f59e0b] flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#eae1da] font-medium">Listen to curated music:</strong>{' '}
                      273 handpicked Indian songs playing in a continuous loop or on shuffle — from nostalgic Bollywood melodies to regional acoustics and late-night ballads.
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Sliders className="w-4 h-4 text-[#f59e0b] flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#eae1da] font-medium">Full playback controls:</strong>{' '}
                      Play, pause, scrub through songs, skip tracks, and adjust volume using on-screen controls or keyboard shortcuts.
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-[#f59e0b] flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#eae1da] font-medium">Listening memory:</strong>{' '}
                      Your track and exact playback position are saved locally in your browser so you can refresh or return anytime without losing your place.
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Radio className="w-4 h-4 text-[#f59e0b] flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#eae1da] font-medium">Desktop floating player:</strong>{' '}
                      Pop the player out into a compact Picture-in-Picture window on desktop so your music stays accessible while you work.
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#f59e0b] flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#eae1da] font-medium">Quiet live presence:</strong>{' '}
                      A minimal counter shows how many people are currently sitting in the baithak with you. Completely anonymous with zero tracking.
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Heart className="w-4 h-4 text-[#ffbbbe] flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[#eae1da] font-medium">Share and support:</strong>{' '}
                      Invite friends via WhatsApp or Instagram, or support server costs through voluntary UPI (<span className="font-mono text-xs text-[#ffc174]">bachelorbaithak@ptaxis</span>).
                    </div>
                  </li>
                </ul>
              </div>

              {/* Why "Baithak"? */}
              <div className="space-y-2 border-t border-white/[0.08] pt-4">
                <h4 className="font-mono text-xs text-[#ffc174] uppercase tracking-wider font-semibold">
                  Why &ldquo;Baithak&rdquo;?
                </h4>
                <p className="text-[#d8c3ad]/85 leading-relaxed text-[13px]">
                  In Indian homes and flats, a <em className="text-[#eae1da] not-italic font-medium">baithak</em> is an informal gathering spot where people sit together without an agenda — to drink chai, listen to songs, talk about everything or nothing, and let time pass comfortably. Bachelor Baithak brings that quiet, unhurried feeling to the internet.
                </p>
              </div>

              {/* An anytime room */}
              <div className="space-y-2 border-t border-white/[0.08] pt-4">
                <h4 className="font-mono text-xs text-[#ffc174] uppercase tracking-wider font-semibold">
                  A place, whenever you feel like it
                </h4>
                <p className="text-[#d8c3ad]/85 leading-relaxed text-[13px]">
                  While the room illustration captures the quiet magic of a night flat, Bachelor Baithak is an all-hour space. Whether you drop in at 9:00 AM with your morning chai, during a quiet afternoon work session, on an evening break, or late at night when the world is asleep — the baithak is always open.
                </p>
              </div>
            </div>
          )}

          {/* ════════════════════ FAQ TAB ════════════════════ */}
          {activeTab === 'faq' && (
            <div
              id="panel-faq"
              role="tabpanel"
              aria-labelledby="tab-faq"
              className="space-y-2.5"
            >
              <div className="mb-3">
                <h4 className="font-display text-xl text-[#eae1da] font-medium tracking-tight">
                  Frequently Asked Questions
                </h4>
                <p className="text-xs font-sans text-[#d8c3ad]/70 mt-0.5">
                  Everything you might wonder about how Bachelor Baithak works.
                </p>
              </div>

              {FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.id}
                    className="border border-[#534434]/40 rounded-2xl overflow-hidden bg-[#110e0a]/60 transition-colors"
                  >
                    <button
                      type="button"
                      id={`faq-btn-${item.id}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-answer-${item.id}`}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full px-4 py-3.5 flex items-center justify-between text-left text-xs sm:text-[13px] font-sans font-medium text-[#eae1da] hover:text-[#ffc174] transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60"
                    >
                      <span className="pr-3 leading-snug">{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#a08e7a] transition-transform duration-200 flex-shrink-0 ${
                          isOpen ? 'rotate-180 text-[#f59e0b]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div
                        id={`faq-answer-${item.id}`}
                        role="region"
                        aria-labelledby={`faq-btn-${item.id}`}
                        className="px-4 pb-3.5 text-xs sm:text-[12.5px] font-sans text-[#d8c3ad]/85 leading-relaxed border-t border-white/[0.04] pt-2.5"
                      >
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
