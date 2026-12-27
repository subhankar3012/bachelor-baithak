import '@fontsource-variable/plus-jakarta-sans/index.css';
import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import { BackgroundScene } from './components/BackgroundScene';
import './components/clay-player/radio.css';
import { OnlinePresence } from './components/OnlinePresence';
import { AmbientClock } from './components/AmbientClock';
import { TopNav } from './components/TopNav';
import { HeroTypography } from './components/HeroTypography';
import { SocialActions } from './components/SocialActions';
import { MusicPlayer } from './components/MusicPlayer';
import { ClayPlayerExperience } from './components/clay-player/ClayPlayerExperience';
import { ClayMiniPlayer } from './components/clay-player/ClayMiniPlayer';
import { LiveChatPanel } from './components/LiveChatPanel';
import { InfoModal, InfoModalTab } from './components/InfoModal';
import { SupportModal } from './components/SupportModal';
import { SongSuggestion } from './components/SongSuggestion';
import { SongSuggestionModal } from './components/SongSuggestionModal';
import { PlaylistModal } from './components/PlaylistModal';
import { FloatingPlayer } from './components/FloatingPlayer';
import { AudioPlayerProvider } from './contexts/AudioPlayerContext';
import { useLiveRoom } from './hooks/useLiveRoom';
import { RouterProvider, useRouter, Link } from './router/Router';
import { ExploreLayout } from './components/explore/ExploreLayout';
import { ExploreLandingPage } from './pages/explore/ExploreLandingPage';
import { SongsIndexPage } from './pages/explore/SongsIndexPage';
import { SongDetailPage } from './pages/explore/SongDetailPage';
import { SongDownloadPage } from './pages/explore/SongDownloadPage';
import { ArtistsIndexPage } from './pages/explore/ArtistsIndexPage';
import { ArtistDetailPage } from './pages/explore/ArtistDetailPage';
import { MoviesIndexPage } from './pages/explore/MoviesIndexPage';
import { MovieDetailPage } from './pages/explore/MovieDetailPage';
import { PlaylistsIndexPage } from './pages/explore/PlaylistsIndexPage';
import { PlaylistDetailPage } from './pages/explore/PlaylistDetailPage';
import { GenresIndexPage } from './pages/explore/GenresIndexPage';
import { GenreDetailPage } from './pages/explore/GenreDetailPage';
import { LanguagesIndexPage } from './pages/explore/LanguagesIndexPage';
import { LanguageDetailPage } from './pages/explore/LanguageDetailPage';
import { SearchPage } from './pages/explore/SearchPage';
import { AboutPage } from './pages/AboutPage';
import { FaqPage } from './pages/FaqPage';
import { CookiePreferencesPage } from './pages/CookiePreferencesPage';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { updateSeo } from './utils/seo';

const ExploreNotFound: React.FC = () => {
  useEffect(() => {
    updateSeo({
      title: 'Page Not Found | Bachelor Baithak',
      description: 'The requested section was not found in Bachelor Baithak.',
      noIndex: true,
    });
  }, []);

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
      <h1 className="font-display text-2xl text-stone-100">Page Not Found</h1>
      <p className="text-xs font-sans text-stone-400">
        The requested music section could not be found in Bachelor Baithak.
      </p>
      <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/explore"
          className="inline-block px-5 py-2.5 bg-amber-500 text-stone-950 font-sans font-medium text-xs hover:bg-amber-400 transition-colors"
        >
          ← Return to Music Discovery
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
};

const MainApp: React.FC = () => {
  const {
    onlineCount, isPresenceConnected,
    messages,
    nickname,
    setNickname,
    sendMessage,
    isSending,
    sendError,
  } = useLiveRoom();

  const [activeInfoTab, setActiveInfoTab] = useState<InfoModalTab>(null);
  const [isSupportOpen, setIsSupportOpen] = useState<boolean>(false);
  const [isSuggestOpen, setIsSuggestOpen] = useState<boolean>(false);
  const [isPlaylistOpen, setIsPlaylistOpen] = useState<boolean>(false);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [lastReadCount, setLastReadCount] = useState<number>(messages.length);

  // Track unread messages when chat is closed
  useEffect(() => {
    if (isChatOpen) {
      setLastReadCount(messages.length);
    }
  }, [isChatOpen, messages.length]);

  const unreadCount = isChatOpen ? 0 : Math.max(0, messages.length - lastReadCount);

  return (
    <div className="room-scroll">
    <main
      className="radio-room relative w-screen h-[100dvh] overflow-hidden select-none bg-stone-950"
      aria-label="Bachelor Baithak — a cozy place on the internet"
    >
      {/* Layer 1: Background Scene (Responsive Desktop 16:9 & Mobile 9:16 Artworks) */}
      <BackgroundScene />

      <div className="room-light" />
      <header>
        <div className="local-time">
          <AmbientClock />
          {isPresenceConnected && onlineCount > 0 && <OnlinePresence count={onlineCount} />}
        </div>
        <TopNav
          onOpenAbout={() => setActiveInfoTab('about')}
          onOpenFaq={() => setActiveInfoTab('faq')}
          onOpenSupport={() => setIsSupportOpen(true)}
        />
      </header>

      <ClayPlayerExperience
        onOpenChat={() => setIsChatOpen((prev) => !prev)}
        onOpenAbout={() => setActiveInfoTab('about')}
        onOpenFaq={() => setActiveInfoTab('faq')}
      />

      <section aria-label="Room Identity" className="room-brand">
        <HeroTypography />
        <div className="desktop-links">
          <SocialActions
            onOpenChat={() => setIsChatOpen((prev) => !prev)}
            isChatOpen={isChatOpen}
            unreadCount={unreadCount}
          />
        </div>
      </section>

      {/* Mobile bottom social keys */}
      <div className="mobile-links">
        <SocialActions
          onOpenChat={() => setIsChatOpen((prev) => !prev)}
          isChatOpen={isChatOpen}
          unreadCount={unreadCount}
        />
      </div>

      {/* Layer 5: Floating Live Chat Panel & Modals */}
      <AnimatePresence>
        {isChatOpen && (
          <LiveChatPanel
            isOpen={isChatOpen}
            onClose={() => setIsChatOpen(false)}
            messages={messages}
            onlineCount={isPresenceConnected?onlineCount:0}
            nickname={nickname}
            onSetNickname={setNickname}
            onSendMessage={sendMessage}
            isSending={isSending}
            sendError={sendError}
          />
        )}

        {activeInfoTab && (
          <InfoModal
            activeTab={activeInfoTab}
            onClose={() => setActiveInfoTab(null)}
            onSelectTab={(tab) => setActiveInfoTab(tab)}
          />
        )}

        {isSupportOpen && (
          <SupportModal
            isOpen={isSupportOpen}
            onClose={() => setIsSupportOpen(false)}
          />
        )}

        {isSuggestOpen && (
          <SongSuggestionModal
            isOpen={isSuggestOpen}
            onClose={() => setIsSuggestOpen(false)}
          />
        )}

        {isPlaylistOpen && (
          <PlaylistModal
            isOpen={isPlaylistOpen}
            onClose={() => setIsPlaylistOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Floating Mini-Player (Native Document PiP or In-Browser Overlay) */}
      <FloatingPlayer />
    </main>
    <section className="room-info"><h1>Listen to Hindi songs online</h1><p>Bachelor Baithak is a music room on the web. Press play, choose a song from the playlist and keep it on while you study, cook or relax.</p><p>Koi gaana sunna hai? Suggest a Song se batayiye.</p><nav><a href="/songs/">All songs</a> <a href="/playlists/">Hindi playlists</a> <a href="/movies/">Movies</a> <a href="/artists/">Singers &amp; artists</a> <a href="/moods/">Moods</a> <a href="/languages/">Languages</a> <a href="/about/">About</a> <a href="/faq/">FAQ</a> <a href="/contact/">Contact</a> <a href="/copyright/">Copyright and takedown</a></nav></section></div>
  );
};

const AppContent: React.FC = () => {
  const { path } = useRouter();

  // Conditionally manage document scrolling:
  // - Homepage ("/"): Strict cinematic viewport lock preserved (overflow-hidden, select-none)
  // - Explore ("/explore/*"): Normal unconstrained vertical document scrolling enabled
  useEffect(() => {
    const isEditorialPage = path.startsWith('/explore') || ['/about', '/faq', '/cookies'].includes(path);
    if(path==='/') updateSeo({title:'Listen to Hindi Songs Online | Bachelor Baithak', description:'Play Hindi songs online at Bachelor Baithak. Pick a track, sit back and enjoy a cosy bachelor-room music player. Suggest your favourite song too.', path:'/',schema:{'@type':'WebSite',name:'Bachelor Baithak',alternateName:'BB',url:'https://bachelorbaithak.netlify.app/',inLanguage:['en-IN','hi-IN']}});
    if (isEditorialPage) {
      document.documentElement.classList.add('explore-active');
      document.body.classList.add('explore-active');
      document.body.classList.remove('overflow-hidden', 'select-none');
    } else {
      document.documentElement.classList.remove('explore-active');
      document.body.classList.remove('explore-active');
      document.body.classList.add('overflow-hidden', 'select-none');
      // Ensure landing page ('/') is completely free of any ad network scripts
      ['bb-ad-net-1', 'bb-ad-net-2', 'native-ad-script-0a176d3b8cf8ca03774ba58bdd806918'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.remove();
      });
    }
  }, [path]);

  // Sacred homepage rule: render MainApp untouched on "/"
  if (path === '/') {
    return <MainApp />;
  }

  // Standalone Editorial Pages
  if (path === '/about') {
    return (
      <>
        <ExploreLayout>
          <AboutPage />
        </ExploreLayout>
        <ClayMiniPlayer visible={true} />
      </>
    );
  }

  if (path === '/faq') {
    return (
      <>
        <ExploreLayout>
          <FaqPage />
        </ExploreLayout>
        <ClayMiniPlayer visible={true} />
      </>
    );
  }

  if (path === '/cookies') {
    return (
      <>
        <ExploreLayout>
          <CookiePreferencesPage />
        </ExploreLayout>
        <ClayMiniPlayer visible={true} />
      </>
    );
  }

  // Handle all /explore routes
  if (path.startsWith('/explore')) {
    const cleanPath = path.replace(/\/+$/, '') || '/explore';

    let content: React.ReactNode;

    if (cleanPath === '/explore') {
      content = <ExploreLandingPage />;
    } else if (cleanPath === '/explore/songs') {
      content = <SongsIndexPage />;
    } else if (cleanPath.startsWith('/explore/music/')) {
      const sub = cleanPath.slice('/explore/music/'.length);
      const parts = sub.split('/');
      if (parts.length === 4 && parts[3] === 'download') {
        content = (
          <SongDownloadPage
            language={decodeURIComponent(parts[0])}
            movie={decodeURIComponent(parts[1])}
            song={decodeURIComponent(parts[2])}
          />
        );
      } else if (parts.length === 3) {
        content = (
          <SongDetailPage
            language={decodeURIComponent(parts[0])}
            movie={decodeURIComponent(parts[1])}
            song={decodeURIComponent(parts[2])}
          />
        );
      } else {
        content = <SongsIndexPage />;
      }
    } else if (cleanPath.startsWith('/explore/songs/')) {
      const slug = cleanPath.slice('/explore/songs/'.length);
      content = <SongDetailPage legacySlug={decodeURIComponent(slug)} />;
    } else if (cleanPath === '/explore/artists') {
      content = <ArtistsIndexPage />;
    } else if (cleanPath.startsWith('/explore/artists/')) {
      const slug = cleanPath.slice('/explore/artists/'.length);
      content = <ArtistDetailPage slug={decodeURIComponent(slug)} />;
    } else if (cleanPath === '/explore/movies') {
      content = <MoviesIndexPage />;
    } else if (cleanPath.startsWith('/explore/movies/')) {
      const slug = cleanPath.slice('/explore/movies/'.length);
      content = <MovieDetailPage slug={decodeURIComponent(slug)} />;
    } else if (cleanPath.startsWith('/explore/soundtracks/')) {
      // Alias for soundtracks
      const slug = cleanPath.slice('/explore/soundtracks/'.length);
      content = <MovieDetailPage slug={decodeURIComponent(slug)} />;
    } else if (cleanPath === '/explore/soundtracks') {
      content = <MoviesIndexPage />;
    } else if (cleanPath === '/explore/playlists') {
      content = <PlaylistsIndexPage />;
    } else if (cleanPath.startsWith('/explore/playlists/')) {
      const slug = cleanPath.slice('/explore/playlists/'.length);
      content = <PlaylistDetailPage slug={decodeURIComponent(slug)} />;
    } else if (cleanPath === '/explore/genres') {
      content = <GenresIndexPage />;
    } else if (cleanPath.startsWith('/explore/genres/')) {
      const slug = cleanPath.slice('/explore/genres/'.length);
      content = <GenreDetailPage slug={decodeURIComponent(slug)} />;
    } else if (cleanPath === '/explore/languages') {
      content = <LanguagesIndexPage />;
    } else if (cleanPath.startsWith('/explore/languages/')) {
      const slug = cleanPath.slice('/explore/languages/'.length);
      content = <LanguageDetailPage slug={decodeURIComponent(slug)} />;
    } else if (cleanPath === '/explore/search') {
      content = <SearchPage />;
    } else {
      content = <ExploreNotFound />;
    }

    return (
      <>
        <ExploreLayout>{content}</ExploreLayout>
        <ClayMiniPlayer visible={true} />
      </>
    );
  }

  // Fallback for non-explore unknown paths: default to MainApp
  return <MainApp />;
};

export const App: React.FC = () => {
  return (
    <AudioPlayerProvider>
      <RouterProvider>
        <AppContent />
        <CookieConsentBanner />
      </RouterProvider>
    </AudioPlayerProvider>
  );
};

export default App;
