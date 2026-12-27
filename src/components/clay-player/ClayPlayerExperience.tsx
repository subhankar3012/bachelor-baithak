import { Keyboard, Minimize2, Send } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { TRACKS } from '../../data/tracks';
import type { ActiveButton } from './ClayDevice3D';
const ClayDevice3D=React.lazy(()=>import('./ClayDevice3D').then(m=>({default:m.ClayDevice3D})));
import { ClayMiniPlayer } from './ClayMiniPlayer';
import { ClayScreen, MENU_ITEMS, ScreenView } from './ClayScreen';

interface ClayPlayerExperienceProps {
  onOpenChat: () => void;
  onOpenAbout: () => void;
  onOpenFaq: () => void;
}

/** Tiny optional Web Audio clay tick (off by default). */
function playWheelTick() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 520;
    gain.gain.setValueAtTime(0.035, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.025);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.03);
    osc.onended = () => ctx.close().catch(() => {});
  } catch {
    // ignore
  }
}

export const ClayPlayerExperience: React.FC<ClayPlayerExperienceProps> = ({
  onOpenChat,
  onOpenAbout,
  onOpenFaq,
}) => {
  const {
    currentTrack,
    currentTrackIndex,
    queuePosition,
    queueTotal: totalTracks, audioStatus,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    togglePlay,
    seek,
    setVolume: setAudioVolume,
    toggleMute: toggleAudioMute,
    nextTrack,
    prevTrack,
    playTrack,
  } = useAudio();

  const [view, setView] = useState<ScreenView>('now-playing');
  const [menuCursor, setMenuCursor] = useState(0);
  const [playlistCursor, setPlaylistCursor] = useState(currentTrackIndex);
  const [searchCursor, setSearchCursor] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isHoldLocked, setIsHoldLocked] = useState(false);
  const [isPluggedIn, setIsPluggedIn] = useState(true);
  const [wasPlayingBeforeUnplug, setWasPlayingBeforeUnplug] = useState(false);
  const [activeButton, setActiveButton] = useState<ActiveButton>(null);
  const [volumeToast, setVolumeToast] = useState<string | null>(null);
  const [jumpBuffer, setJumpBuffer] = useState('');
  const [isMiniMode, setIsMiniMode] = useState(false);
  const [wheelSoundEnabled, setWheelSoundEnabled] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const playbackError = audioStatus === 'failed' ? 'Unable to play this song.' : null;
  const isLoading = audioStatus==='loading';
  const isBuffering = audioStatus==='buffering';
  const [srAnnouncement, setSrAnnouncement] = useState('');

  const btnTimerRef = useRef<number | null>(null);
  const volToastTimerRef = useRef<number | null>(null);
  const jumpTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const suggestInputRef = useRef<HTMLInputElement>(null);
  const appliedUrlSongRef = useRef(false);

  const filteredSearch = useMemo(() => {
    const q = searchQuery.trim().replace(/^#/, '').toLowerCase();
    if (!q) return TRACKS.map((t, idx) => ({ track: t, idx }));
    return TRACKS.map((t, idx) => ({ track: t, idx })).filter(
      ({ track }) =>
        track.title.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        track.movie.toLowerCase().includes(q) ||
        track.language.toLowerCase().includes(q) ||
        String(track.order).padStart(3, '0').includes(q) ||
        String(track.order) === q
    );
  }, [searchQuery]);

  // Sync playlist cursor on initial ?song=N load
  useEffect(() => {
    if (appliedUrlSongRef.current) return;
    appliedUrlSongRef.current = true;
    setPlaylistCursor(currentTrackIndex);
  }, [currentTrackIndex]);

  // Screen-reader announcement whenever song changes
  useEffect(() => {
    if (!currentTrack) return;
    setSrAnnouncement(
      `Song #${String(currentTrack.order).padStart(3, '0')}: ${currentTrack.title} by ${currentTrack.artist}`
    );
  }, [currentTrack?.id]);

  // Visual physical button sink helper (~160ms bounce)
  const flashButton = useCallback((btn: ActiveButton) => {
    setActiveButton(btn);
    if (btnTimerRef.current) window.clearTimeout(btnTimerRef.current);
    btnTimerRef.current = window.setTimeout(() => setActiveButton(null), 160);
  }, []);

  const showVolumeToast = useCallback((val: number, muted: boolean) => {
    setVolumeToast(muted || val === 0 ? 'Muted' : `Volume ${Math.round(val * 100)}%`);
    if (volToastTimerRef.current) window.clearTimeout(volToastTimerRef.current);
    volToastTimerRef.current = window.setTimeout(() => setVolumeToast(null), 950);
  }, []);

  // Online / offline detection
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // ── SECTION 2: ONE SOURCE OF TRUTH ACTION API ──
  const play = useCallback(() => {
    if (!isPluggedIn) setIsPluggedIn(true);
    if (!isPlaying) togglePlay();
  }, [isPluggedIn, isPlaying, togglePlay]);

  const pause = useCallback(() => {
    if (isPlaying) togglePlay();
  }, [isPlaying, togglePlay]);

  const handleTogglePlay = useCallback(() => {
    if (!isPluggedIn && !isPlaying) setIsPluggedIn(true);
    togglePlay();
  }, [isPluggedIn, isPlaying, togglePlay]);

  const seekTo = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(duration || currentTrack?.duration || 0, time));
      seek(clamped);
    },
    [duration, currentTrack, seek]
  );

  const seekBy = useCallback(
    (delta: number) => {
      seekTo(currentTime + delta);
    },
    [currentTime, seekTo]
  );

  const next = useCallback(() => {
    nextTrack();
  }, [nextTrack]);

  // Left wheel rule: restart if past 3 seconds, otherwise previous!
  const previous = useCallback(() => {
    if (currentTime > 3) {
      seekTo(0);
    } else {
      prevTrack();
    }
  }, [currentTime, seekTo, prevTrack]);

  const setVolume = useCallback(
    (v: number) => {
      const clamped = Math.max(0, Math.min(1, v));
      setAudioVolume(clamped);
      showVolumeToast(clamped, clamped === 0);
    },
    [setAudioVolume, showVolumeToast]
  );

  const toggleMute = useCallback(() => {
    toggleAudioMute();
    showVolumeToast(volume, !isMuted);
    setSrAnnouncement(!isMuted ? 'Audio muted' : 'Audio unmuted');
  }, [toggleAudioMute, volume, isMuted, showVolumeToast]);

  const playSong = useCallback(
    (index: number) => {
      if (index < 0 || index >= TRACKS.length) return;
      if (!isPluggedIn) setIsPluggedIn(true);
      playTrack(index);
      setPlaylistCursor(index);
    },
    [isPluggedIn, playTrack]
  );

  const openScreen = useCallback(
    (nextView: ScreenView) => {
      setView(nextView);
      if (nextView === 'playlist') {
        setPlaylistCursor(currentTrackIndex);
      } else if (nextView === 'search') {
        setSearchCursor(0);
        window.setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 60);
      } else if (nextView === 'suggest') {
        window.setTimeout(() => suggestInputRef.current?.focus(), 60);
      }
    },
    [currentTrackIndex]
  );

  const back = useCallback(() => {
    if (isMiniMode) {
      setIsMiniMode(false);
      return;
    }
    setView((cur) => {
      if (cur === 'now-playing') return 'now-playing';
      if (cur === 'menu') return 'now-playing';
      return 'menu'; // sub-screens return one level up to Menu!
    });
  }, [isMiniMode]);

  const toggleHold = useCallback(() => {
    setSrAnnouncement(isHoldLocked ? 'Hold switch unlocked' : 'Hold switch locked');
    setIsHoldLocked(!isHoldLocked);
  }, [isHoldLocked]);

  // Pull headphone plug out -> pause; plug back in -> resume!
  const handleTogglePlug = useCallback(() => {
    if (isPluggedIn) {
      setIsPluggedIn(false);
      setWasPlayingBeforeUnplug(isPlaying);
      if (isPlaying) pause();
      setSrAnnouncement('Headphone cable unplugged, paused');
    } else {
      setIsPluggedIn(true);
      if (wasPlayingBeforeUnplug && !isPlaying) play();
      setSrAnnouncement('Headphone cable plugged in');
    }
  }, [isPluggedIn, isPlaying, wasPlayingBeforeUnplug, pause, play]);

  const handleSelectMenuItem = useCallback(
    (id: (typeof MENU_ITEMS)[number]['id']) => {
      switch (id) {
        case 'now-playing':
          openScreen('now-playing');
          break;
        case 'playlist':
          openScreen('playlist');
          break;
        case 'search':
          openScreen('search');
          break;
        case 'suggest':
          openScreen('suggest');
          break;
        case 'shortcuts':
          openScreen('shortcuts');
          break;
        case 'mini': openScreen('now-playing'); setIsMiniMode(true); break;
        case 'chat':
          onOpenChat();
          break;
        case 'about':
          onOpenAbout();
          break;
        case 'faq':
          onOpenFaq();
          break;
      }
    },
    [openScreen, onOpenChat, onOpenAbout, onOpenFaq]
  );

  // Move highlight cursor helper for lists
  const moveListCursor = useCallback(
    (dir: 1 | -1) => {
      if (view === 'menu') {
        setMenuCursor((c) => (c + dir + MENU_ITEMS.length) % MENU_ITEMS.length);
      } else if (view === 'playlist') {
        setPlaylistCursor((c) => Math.max(0, Math.min(TRACKS.length - 1, c + dir)));
      } else if(view==='shortcuts'||view==='suggest'){
        document.querySelector('.radio-screen .overflow-y-auto')?.scrollBy({top:dir*50});
      } else if (view === 'search') {
        setSearchCursor((c) => Math.max(0, Math.min(Math.max(0, filteredSearch.length - 1), c + dir)));
      }
    },
    [view, filteredSearch.length]
  );

  const selectCurrentHighlight = useCallback(() => {
    if (view === 'menu') {
      handleSelectMenuItem(MENU_ITEMS[menuCursor].id);
    } else if (view === 'playlist') {
      playSong(playlistCursor);
      openScreen('now-playing');
    } else if (view === 'search') {
      const hit = filteredSearch[searchCursor];
      if (hit) {
        playSong(hit.idx);
        openScreen('now-playing');
      }
    } else if (view === 'now-playing') {
      handleTogglePlay();
    }
  }, [view, menuCursor, playlistCursor, searchCursor, filteredSearch, handleSelectMenuItem, playSong, openScreen, handleTogglePlay]);

  // Unified button handler (wheel buttons + 4 tactile keys + side volume rocker)
  const handlePressButton = useCallback(
    (
      btn:
        | 'menu'
        | 'prev'
        | 'next'
        | 'play'
        | 'center'
        | 'seek-back'
        | 'mute'
        | 'list'
        | 'seek-fwd'
        | 'vol-up'
        | 'vol-down'
    ) => {
      if (isHoldLocked) return;
      flashButton(btn);
      switch (btn) {
        case 'menu':
          if (view === 'now-playing') openScreen('menu');
          else back();
          break;
        case 'prev':
          previous();
          break;
        case 'next':
          next();
          break;
        case 'play':
          handleTogglePlay();
          break;
        case 'center':
          selectCurrentHighlight();
          break;
        case 'seek-back':
          seekBy(-5);
          break;
        case 'seek-fwd':
          seekBy(5);
          break;
        case 'mute':
          toggleMute();
          break;
        case 'list':
          openScreen('playlist');
          break;
        case 'vol-up':
          setVolume(volume + 0.05);
          break;
        case 'vol-down':
          setVolume(volume - 0.05);
          break;
      }
    },
    [
      isHoldLocked,
      flashButton,
      view,
      openScreen,
      back,
      previous,
      next,
      handleTogglePlay,
      selectCurrentHighlight,
      seekBy,
      toggleMute,
      setVolume,
      volume,
    ]
  );

  // One step per 24° on the amber click wheel
  const latestVolume=useRef(volume);
  latestVolume.current=volume;
  const handleWheelStep = useCallback(
    (dir: 1 | -1) => {
      if (isHoldLocked) return;
      if (wheelSoundEnabled) {
        playWheelTick();
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(8);
          } catch {
            // ignore
          }
        }
      }
      if (view === 'now-playing') {
        latestVolume.current=Math.max(0,Math.min(1,latestVolume.current+dir*.05));
        setVolume(latestVolume.current); // volume in steps of 5%!
      } else {
        moveListCursor(dir);
      }
    },
    [isHoldLocked, wheelSoundEnabled, view, volume, setVolume, moveListCursor]
  );

  // ── SECTION 6: FULL KEYBOARD SHORTCUTS ──
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || document.querySelector('[role="dialog"]')) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName || '';
      const isTyping =
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!target?.isContentEditable;

      const k = e.key.toLowerCase();

      // H always toggles Hold lock (unless typing)
      if (!isTyping && !isMiniMode && k === 'h') {
        toggleHold();
        return;
      }

      // Esc navigates back / exits mini mode (even when focused in search/suggest)
      if (e.key === 'Escape') {
        if (isHoldLocked) return;
        back();
        flashButton('menu');
        return;
      }

      // Hold lock blocks all remaining shortcuts
      if (isHoldLocked) return;

      // Allow ArrowUp/ArrowDown/Enter inside Search input to select songs smoothly
      if (isTyping) {
        if (view === 'search' && target === searchInputRef.current) {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            moveListCursor(1);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            moveListCursor(-1);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            selectCurrentHighlight();
          }
        }
        return;
      }

      // Do NOT override Space or Enter on focused link or button outside the player!
      if ((tag==='A'||tag==='BUTTON') && (e.key===' ' || e.key==='Enter') && !jumpBuffer) return;
      if(isMiniMode && !['i','k','n','p','m',' ','arrowright','arrowleft','arrowup','arrowdown'].includes(k)) setIsMiniMode(false);

      // Digits -> jump buffer ("Go to 25"), clears after 2s!
      if (/^[0-9]$/.test(e.key)) {
        setJumpBuffer((prev) => (prev + e.key).slice(0, 3));
        if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
        jumpTimerRef.current = window.setTimeout(() => setJumpBuffer(''), 2000);
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (jumpBuffer) {
          const num = parseInt(jumpBuffer, 10);
          const idx = TRACKS.findIndex((t) => t.order === num);
          if (idx !== -1) {
            playSong(idx);
            openScreen('now-playing');
            flashButton('center');
          }
          setJumpBuffer('');
          return;
        }
        selectCurrentHighlight();
        flashButton('center');
        return;
      }

      if (e.key === ' ' || k === 'k') {
        e.preventDefault();
        handlePressButton('play');
      } else if (e.shiftKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePressButton('prev');
      } else if (e.shiftKey && e.key === 'ArrowRight') {
        e.preventDefault();
        handlePressButton('next');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePressButton('seek-back');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handlePressButton('seek-fwd');
      } else if (k === 'p') {
        handlePressButton('prev');
      } else if (k === 'n') {
        handlePressButton('next');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (view === 'now-playing') handlePressButton('vol-up');
        else moveListCursor(-1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (view === 'now-playing') handlePressButton('vol-down');
        else moveListCursor(1);
      } else if (k === 'm') {
        handlePressButton('mute');
      } else if (k === 'l') {
        handlePressButton('list');
      } else if (e.key === '/') {
        e.preventDefault();
        openScreen('search');
      } else if (k === 's') {
        openScreen('suggest');
      } else if (k === 'i') {
        setIsMiniMode((prev) => !prev);
      } else if (e.key === '?') {
        openScreen(view === 'shortcuts' ? 'now-playing' : 'shortcuts');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isHoldLocked, isMiniMode,
    view,
    jumpBuffer,
    toggleHold,
    back,
    flashButton,
    moveListCursor,
    selectCurrentHighlight,
    playSong,
    openScreen,
    handlePressButton,
  ]);

  const [painted,setPainted]=useState(false);
  useEffect(()=>{
    const id=requestAnimationFrame(()=>requestAnimationFrame(()=>setPainted(true)));
    return ()=>cancelAnimationFrame(id);
  },[]);
  if(!painted)return null;
  if (isMiniMode) {
    return (
      <>
        <div role="status" aria-live="polite" className="sr-only">
          {srAnnouncement}
        </div>
        <ClayMiniPlayer visible={true} onExpand={() => setIsMiniMode(false)} />
      </>
    );
  }

  return (
    <>
      <div role="status" aria-live="polite" className="sr-only">
        {srAnnouncement}
      </div>
      <div className="radio-actions">
        <button disabled={isHoldLocked} onClick={()=>openScreen('shortcuts')}><Keyboard/> Shortcuts</button>
        <button disabled={isHoldLocked} onClick={()=>setIsMiniMode(true)}><Minimize2/> Mini player</button>
        <button disabled={isHoldLocked} onClick={()=>openScreen('suggest')}><Send/> Suggest a song</button>
      </div>
      <React.Suspense fallback={null}><ClayDevice3D volume={volume}
        isPlaying={isPlaying}
        isMuted={isMuted}
        isHoldLocked={isHoldLocked}
        isPluggedIn={isPluggedIn}
        onTogglePlug={handleTogglePlug}
        onToggleHold={toggleHold}
        onPressButton={handlePressButton}
        onWheelStep={handleWheelStep}
        onFastSeekStep={seekBy}
        activeButton={activeButton}
      >
        <ClayScreen
          view={view}
          tracks={TRACKS}
          currentTrack={currentTrack || null}
          currentTrackIndex={currentTrackIndex}
          queuePosition={queuePosition}
          totalTracks={totalTracks}
          isPlaying={isPlaying}
          isLoading={isLoading}
          isBuffering={isBuffering}
          playbackError={playbackError}
          isOffline={isOffline}
          isHoldLocked={isHoldLocked}
          isPluggedIn={isPluggedIn}
          currentTime={currentTime}
          duration={duration}
          volume={volume}
          isMuted={isMuted}
          menuCursor={menuCursor}
          playlistCursor={playlistCursor}
          searchCursor={searchCursor}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          onSetMenuCursor={setMenuCursor}
          onSetPlaylistCursor={setPlaylistCursor}
          onSetSearchCursor={setSearchCursor}
          onSelectMenuItem={handleSelectMenuItem}
          onPlaySong={playSong}
          onTogglePlay={handleTogglePlay}
          onNext={next}
          onPrevious={previous}
          onRetry={play}
          onSeekTo={seekTo}
          onOpenScreen={openScreen}

          jumpBuffer={jumpBuffer}
          volumeToast={volumeToast}
          wheelSoundEnabled={wheelSoundEnabled}
          onToggleWheelSound={() => setWheelSoundEnabled((v) => !v)}
          searchInputRef={searchInputRef}
          suggestInputRef={suggestInputRef}
        />
      </ClayDevice3D></React.Suspense>
    </>
  );
};
