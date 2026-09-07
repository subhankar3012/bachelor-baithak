import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import { BackgroundScene } from './components/BackgroundScene';
import { AtmosphericOverlay } from './components/AtmosphericOverlay';
import { OnlinePresence } from './components/OnlinePresence';
import { AmbientClock } from './components/AmbientClock';
import { TopNav } from './components/TopNav';
import { HeroTypography } from './components/HeroTypography';
import { SocialActions } from './components/SocialActions';
import { MusicPlayer } from './components/MusicPlayer';
import { LiveChatPanel } from './components/LiveChatPanel';
import { InfoModal, InfoModalTab } from './components/InfoModal';
import { SupportModal } from './components/SupportModal';
import { SongSuggestion } from './components/SongSuggestion';
import { SongSuggestionModal } from './components/SongSuggestionModal';
import { PlaylistModal } from './components/PlaylistModal';
import { FloatingPlayer } from './components/FloatingPlayer';
import { AudioPlayerProvider } from './contexts/AudioPlayerContext';
import { useLiveRoom } from './hooks/useLiveRoom';

const MainApp: React.FC = () => {
  const {
    onlineCount,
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
    <main
      className="relative w-screen h-[100dvh] overflow-hidden select-none bg-stone-950"
      aria-label="Bachelor Baithak — a cozy place on the internet"
    >
      {/* Layer 1: Background Scene (Responsive Desktop 16:9 & Mobile 9:16 Artworks) */}
      <BackgroundScene />

      {/* Layer 2: Atmospheric Vignette & Contrast Depth */}
      <AtmosphericOverlay />

      {/* 
        Layer 3: Top Navigation Bar
        - Fixed near top edge with consistent safe-area inset
        - Left: Live presence (● 1 online) + Ambient Clock
        - Right: About, FAQ, and highlighted ❤️ Support
      */}
      <header
        className="absolute top-0 inset-x-0 z-30 flex items-start justify-between px-3.5 xs:px-5 sm:px-6 md:px-8 pointer-events-none"
        style={{
          paddingTop: 'max(env(safe-area-inset-top, 0px), 1rem)',
        }}
      >
        <div className="flex flex-col items-start gap-1.5 xs:gap-2 select-none pointer-events-none">
          <OnlinePresence count={onlineCount} />
          <AmbientClock />
        </div>
        <TopNav
          onOpenAbout={() => setActiveInfoTab('about')}
          onOpenFaq={() => setActiveInfoTab('faq')}
          onOpenSupport={() => setIsSupportOpen(true)}
        />
      </header>

      {/* 
        Layer 4: Viewport-Anchored Canvas Composition
        The visible viewport is treated as a fixed cinematic frame/poster.
      */}

      {/* 
        4A. Central Visual Area: Bachelor Baithak + 1.5x VERY LARGE BB
        Fixed around the central optical area of the viewport (~36%–38%).
        BB is 1.5x larger and remains the dominant visual centerpiece.
      */}
      <section
        aria-label="Room Identity"
        className="absolute top-[36%] xs:top-[37%] sm:top-[38%] md:top-[38%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-full px-4 flex flex-col items-center pointer-events-none z-20"
      >
        <HeroTypography />
      </section>

      {/* 
        4B. Lower Quarter Zone: Unified Social + Player Composition
        Anchored in the upper/middle part of the bottom 25% of the viewport.
        - Sits above the floor/rug area with comfortable breathing space below it
        - NOT flush against the bottom edge
        - NOT allowed to drift downward
        - Social row sits directly above player, bridging BB and the music stick
      */}
      <section
        aria-label="Music and Social Interaction"
        className="absolute left-1/2 -translate-x-1/2 w-full max-w-[min(94vw,1260px)] px-3 sm:px-4 md:px-6 flex flex-col items-center pointer-events-auto z-20 bottom-[max(env(safe-area-inset-bottom,0px),12vh)] sm:bottom-[13vh] md:bottom-[14vh]"
      >
        {/* Social Row: WhatsApp | Live Chat | Instagram */}
        <div className="mb-2.5 xs:mb-3 sm:mb-3.5">
          <SocialActions
            onOpenChat={() => setIsChatOpen((prev) => !prev)}
            isChatOpen={isChatOpen}
            unreadCount={unreadCount}
          />
        </div>

        {/* Music Player Stick */}
        <MusicPlayer
          isPlaylistOpen={isPlaylistOpen}
          onOpenPlaylist={() => setIsPlaylistOpen(true)}
        />

        {/* Song Suggestion Trigger */}
        <SongSuggestion onOpenSuggest={() => setIsSuggestOpen(true)} />
      </section>

      {/* Layer 5: Floating Live Chat Panel & Modals */}
      <AnimatePresence>
        {isChatOpen && (
          <LiveChatPanel
            isOpen={isChatOpen}
            onClose={() => setIsChatOpen(false)}
            messages={messages}
            onlineCount={onlineCount}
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
  );
};

export const App: React.FC = () => {
  return (
    <AudioPlayerProvider>
      <MainApp />
    </AudioPlayerProvider>
  );
};

export default App;
