import { useState, useEffect, useRef, useCallback } from 'react';
import { TRACKS, Track } from '../data/tracks';

export const STORAGE_KEY = 'bb_music_playback';

export interface PlaybackMemory {
  trackId: string;
  position: number;
  updatedAt: number;
  volume?: number;
  muted?: boolean;
}

interface InitialPlaybackState {
  initialIndex: number;
  initialTime: number;
  initialVolume: number;
  initialMuted: boolean;
}

function getInitialPlayback(): InitialPlaybackState {
  const fallback: InitialPlaybackState = {
    initialIndex: 0,
    initialTime: 0,
    initialVolume: 0.8,
    initialMuted: false,
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const data: Partial<PlaybackMemory> = JSON.parse(raw);
    if (!data || typeof data !== 'object') return fallback;

    // Validate trackId exists in current playlist
    const foundIdx = TRACKS.findIndex((t) => t.id === data.trackId);
    if (foundIdx === -1) {
      return fallback;
    }

    const track = TRACKS[foundIdx];
    const dur = track.duration || 210;
    let pos = typeof data.position === 'number' && isFinite(data.position) ? data.position : 0;

    // Position validation
    if (pos < 0 || isNaN(pos)) {
      pos = 0;
    } else if (pos >= Math.max(0, dur - 2.0)) {
      // Extremely close to the end -> advance to next track at position 0
      const nextIdx = (foundIdx + 1) % TRACKS.length;
      return {
        initialIndex: nextIdx,
        initialTime: 0,
        initialVolume: typeof data.volume === 'number' && data.volume >= 0 && data.volume <= 1 ? data.volume : 0.8,
        initialMuted: typeof data.muted === 'boolean' ? data.muted : false,
      };
    }

    return {
      initialIndex: foundIdx,
      initialTime: Math.max(0, Math.min(pos, dur)),
      initialVolume: typeof data.volume === 'number' && data.volume >= 0 && data.volume <= 1 ? data.volume : 0.8,
      initialMuted: typeof data.muted === 'boolean' ? data.muted : false,
    };
  } catch {
    // Malformed JSON or storage access blocked
    return fallback;
  }
}

export function useAudioPlayer() {
  const initialRef = useRef<InitialPlaybackState | null>(null);
  if (!initialRef.current) {
    initialRef.current = getInitialPlayback();
  }
  const initial = initialRef.current;

  const [currentTrackIndex, setCurrentTrackIndex] = useState(initial.initialIndex);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(initial.initialTime);
  const [volume, setVolumeState] = useState(initial.initialVolume);
  const [isMuted, setIsMuted] = useState(initial.initialMuted);

  // Dual-audio references for ping-pong continuous playback
  const audioRefA = useRef<HTMLAudioElement | null>(null);
  const audioRefB = useRef<HTMLAudioElement | null>(null);
  const activeAudioRoleRef = useRef<'A' | 'B'>('A');

  // Preloader safety guard: tracks which playlist index is currently buffered/loading
  const preloadedTrackIndexRef = useRef<number | null>(null);

  // Keep refs for state to avoid stale closures in event listeners
  const currentTrackIndexRef = useRef(initial.initialIndex);
  const currentTimeRef = useRef(initial.initialTime);
  const isPlayingRef = useRef(false);
  const volumeRef = useRef(initial.initialVolume);
  const isMutedRef = useRef(initial.initialMuted);
  const isDraggingRef = useRef(false);
  const userInteractedRef = useRef(false);
  const isTransitioningRef = useRef(false);
  const initialSeekAppliedRef = useRef(false);

  // Throttled persistence tracking
  const lastSavedTimeRef = useRef<number>(0);
  const lastSavedPosRef = useRef<number>(initial.initialTime);

  const currentTrack: Track = TRACKS[currentTrackIndex] || TRACKS[0];
  const [duration, setDuration] = useState<number>(currentTrack.duration || 210);

  // Sync ref values
  useEffect(() => {
    currentTrackIndexRef.current = currentTrackIndex;
  }, [currentTrackIndex]);

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // Helper getters for active and standby audio elements
  const getActiveAudio = useCallback((): HTMLAudioElement | null => {
    return activeAudioRoleRef.current === 'A' ? audioRefA.current : audioRefB.current;
  }, []);

  const getStandbyAudio = useCallback((): HTMLAudioElement | null => {
    return activeAudioRoleRef.current === 'A' ? audioRefB.current : audioRefA.current;
  }, []);

  // Centralized throttled persistence mechanism
  const savePlaybackState = useCallback((trackIdx: number, pos: number, force = false) => {
    if (typeof window === 'undefined') return;

    const now = Date.now();
    // Throttled periodic write: limit periodic saves to once every 3 seconds unless forced
    if (!force && now - lastSavedTimeRef.current < 3000 && Math.abs(pos - lastSavedPosRef.current) < 2) {
      return;
    }

    const track = TRACKS[trackIdx];
    if (!track) return;

    try {
      const payload: PlaybackMemory = {
        trackId: track.id,
        position: Math.max(0, Math.round(pos * 100) / 100),
        updatedAt: now,
        volume: volumeRef.current,
        muted: isMutedRef.current,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      lastSavedTimeRef.current = now;
      lastSavedPosRef.current = pos;
    } catch {
      // LocalStorage quota or restricted mode
    }
  }, []);

  // Preload next track (~3.5s lead time)
  const prepareNextTrack = useCallback((targetIndex: number) => {
    // Guard: do not re-trigger if already preloaded/preloading this index
    if (preloadedTrackIndexRef.current === targetIndex) return;

    const nextTrackData = TRACKS[targetIndex];
    if (!nextTrackData) return;

    const standby = getStandbyAudio();
    if (!standby) return;

    preloadedTrackIndexRef.current = targetIndex;
    standby.src = nextTrackData.src;
    standby.preload = 'auto';
    standby.volume = isMutedRef.current ? 0 : volumeRef.current;
    standby.currentTime = 0;
    standby.load();

    // Preload next track's cover image so it is cached ahead of time
    if (nextTrackData.cover && typeof window !== 'undefined') {
      const img = new window.Image();
      img.src = nextTrackData.cover;
    }
  }, [getStandbyAudio]);

  // Cancel preloading if user seeks backward far from the end
  const cancelPreloadIfFar = useCallback((currTime: number, totalDuration: number) => {
    const remaining = totalDuration - currTime;
    if (remaining > 5.0 && preloadedTrackIndexRef.current !== null) {
      const standby = getStandbyAudio();
      if (standby) {
        standby.pause();
        standby.removeAttribute('src');
        standby.load();
      }
      preloadedTrackIndexRef.current = null;
    }
  }, [getStandbyAudio]);

  // Advance to next track (seamlessly swapping audio elements if preloaded)
  const advanceToNext = useCallback((isAutomatic = false) => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;

    const currentIdx = currentTrackIndexRef.current;
    const nextIdx = (currentIdx + 1) % TRACKS.length;
    const nextTrackData = TRACKS[nextIdx];

    const currentActive = getActiveAudio();
    const currentStandby = getStandbyAudio();

    if (currentActive) {
      currentActive.pause();
    }

    const wasPreloaded = preloadedTrackIndexRef.current === nextIdx && currentStandby && currentStandby.src.includes(encodeURI(nextTrackData.src).split('/').pop() || nextTrackData.src);

    if (wasPreloaded && currentStandby) {
      // Standby is already primed: switch roles!
      activeAudioRoleRef.current = activeAudioRoleRef.current === 'A' ? 'B' : 'A';
      preloadedTrackIndexRef.current = null;

      currentStandby.volume = isMutedRef.current ? 0 : volumeRef.current;
      setCurrentTrackIndex(nextIdx);
      currentTrackIndexRef.current = nextIdx;
      setCurrentTime(0);

      if (isFinite(currentStandby.duration) && currentStandby.duration > 0) {
        setDuration(currentStandby.duration);
      } else {
        setDuration(nextTrackData.duration || 210);
      }

      if (isPlayingRef.current || isAutomatic) {
        setIsPlaying(true);
        currentStandby.play().catch(() => {});
      }

      // Clean up previous active element
      if (currentActive) {
        currentActive.removeAttribute('src');
        currentActive.load();
      }
    } else {
      // Standby was not ready: load directly on active audio
      preloadedTrackIndexRef.current = null;
      if (currentStandby) {
        currentStandby.removeAttribute('src');
        currentStandby.load();
      }

      if (currentActive) {
        currentActive.src = nextTrackData.src;
        currentActive.currentTime = 0;
        currentActive.volume = isMutedRef.current ? 0 : volumeRef.current;
        currentActive.load();

        setCurrentTrackIndex(nextIdx);
        currentTrackIndexRef.current = nextIdx;
        setCurrentTime(0);
        setDuration(nextTrackData.duration || 210);

        if (isPlayingRef.current || isAutomatic) {
          setIsPlaying(true);
          currentActive.play().catch(() => {});
        }
      }
    }

    // Persist new track position immediately at 0
    savePlaybackState(nextIdx, 0, true);

    setTimeout(() => {
      isTransitioningRef.current = false;
    }, 150);
  }, [getActiveAudio, getStandbyAudio, savePlaybackState]);

  // Go to previous track
  const goToPrev = useCallback(() => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;

    const currentIdx = currentTrackIndexRef.current;
    const prevIdx = (currentIdx - 1 + TRACKS.length) % TRACKS.length;
    const prevTrackData = TRACKS[prevIdx];

    const currentActive = getActiveAudio();
    const currentStandby = getStandbyAudio();

    // Cancel any in-flight preload
    if (currentStandby) {
      currentStandby.pause();
      currentStandby.removeAttribute('src');
      currentStandby.load();
    }
    preloadedTrackIndexRef.current = null;

    if (currentActive) {
      currentActive.pause();
      currentActive.src = prevTrackData.src;
      currentActive.currentTime = 0;
      currentActive.volume = isMutedRef.current ? 0 : volumeRef.current;
      currentActive.load();

      setCurrentTrackIndex(prevIdx);
      currentTrackIndexRef.current = prevIdx;
      setCurrentTime(0);
      setDuration(prevTrackData.duration || 210);

      if (isPlayingRef.current) {
        currentActive.play().catch(() => {});
      }
    }

    // Persist new track position immediately at 0
    savePlaybackState(prevIdx, 0, true);

    setTimeout(() => {
      isTransitioningRef.current = false;
    }, 150);
  }, [getActiveAudio, getStandbyAudio, savePlaybackState]);

  // Play specific track by index or track ID
  const playTrack = useCallback((target: number | string) => {
    const targetIndex = typeof target === 'number'
      ? target
      : TRACKS.findIndex((t) => t.id === target);

    if (targetIndex < 0 || targetIndex >= TRACKS.length) return;

    // If user clicked the currently selected track:
    if (targetIndex === currentTrackIndexRef.current) {
      if (!isPlayingRef.current) {
        const currentActive = getActiveAudio();
        if (currentActive) {
          userInteractedRef.current = true;
          setIsPlaying(true);
          isPlayingRef.current = true;
          currentActive.play().catch(() => {});
        }
      }
      return;
    }

    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;

    const nextTrackData = TRACKS[targetIndex];
    const currentActive = getActiveAudio();
    const currentStandby = getStandbyAudio();

    // Cancel in-flight standby preload
    if (currentStandby) {
      currentStandby.pause();
      currentStandby.removeAttribute('src');
      currentStandby.load();
    }
    preloadedTrackIndexRef.current = null;

    if (currentActive) {
      currentActive.pause();
      currentActive.src = nextTrackData.src;
      currentActive.currentTime = 0;
      currentActive.volume = isMutedRef.current ? 0 : volumeRef.current;
      currentActive.load();

      setCurrentTrackIndex(targetIndex);
      currentTrackIndexRef.current = targetIndex;
      setCurrentTime(0);
      setDuration(nextTrackData.duration || 210);

      userInteractedRef.current = true;
      setIsPlaying(true);
      isPlayingRef.current = true;
      currentActive.play().catch(() => {});
    }

    // Persist new track position immediately at 0
    savePlaybackState(targetIndex, 0, true);

    setTimeout(() => {
      isTransitioningRef.current = false;
    }, 150);
  }, [getActiveAudio, getStandbyAudio, savePlaybackState]);

  // Initialize dual-audio elements on mount
  useEffect(() => {
    const audioA = new Audio();
    const audioB = new Audio();

    audioA.preload = 'metadata';
    audioB.preload = 'none';

    audioA.volume = volumeRef.current;
    audioB.volume = volumeRef.current;

    audioRefA.current = audioA;
    audioRefB.current = audioB;

    // Load initial/restored track on audio A
    const restoredTrack = TRACKS[currentTrackIndexRef.current] || TRACKS[0];
    audioA.src = restoredTrack.src;

    // Event handlers for Audio elements
    const setupListeners = (audio: HTMLAudioElement, role: 'A' | 'B') => {
      const onLoadedMetadata = () => {
        if (activeAudioRoleRef.current === role) {
          if (isFinite(audio.duration) && audio.duration > 0) {
            setDuration(audio.duration);
          }

          // Apply restored position on initial load if pending
          if (!initialSeekAppliedRef.current && currentTimeRef.current > 0) {
            initialSeekAppliedRef.current = true;
            try {
              audio.currentTime = Math.min(currentTimeRef.current, (audio.duration || 210) - 1);
            } catch {
              // Safe fallback
            }
          }
        }
      };

      const onDurationChange = () => {
        if (activeAudioRoleRef.current === role) {
          if (isFinite(audio.duration) && audio.duration > 0) {
            setDuration(audio.duration);
          }
        }
      };

      const onTimeUpdate = () => {
        if (activeAudioRoleRef.current === role) {
          if (!isDraggingRef.current) {
            setCurrentTime(audio.currentTime);
          }

          const dur = (isFinite(audio.duration) && audio.duration > 0) ? audio.duration : TRACKS[currentTrackIndexRef.current].duration;
          const remaining = dur - audio.currentTime;

          // Target ~3.5s lead time for next-track preloading
          if (remaining <= 3.5 && remaining > 0 && isPlayingRef.current) {
            const nextIdx = (currentTrackIndexRef.current + 1) % TRACKS.length;
            prepareNextTrack(nextIdx);
          }

          // Throttled periodic save while playing
          if (isPlayingRef.current) {
            savePlaybackState(currentTrackIndexRef.current, audio.currentTime, false);
          }
        }
      };

      const onEnded = () => {
        if (activeAudioRoleRef.current === role) {
          advanceToNext(true);
        }
      };

      const onError = () => {
        if (activeAudioRoleRef.current === role) {
          console.warn(`Audio error on element ${role}, attempting recovery...`);
        }
      };

      audio.addEventListener('loadedmetadata', onLoadedMetadata);
      audio.addEventListener('durationchange', onDurationChange);
      audio.addEventListener('timeupdate', onTimeUpdate);
      audio.addEventListener('ended', onEnded);
      audio.addEventListener('error', onError);

      return () => {
        audio.removeEventListener('loadedmetadata', onLoadedMetadata);
        audio.removeEventListener('durationchange', onDurationChange);
        audio.removeEventListener('timeupdate', onTimeUpdate);
        audio.removeEventListener('ended', onEnded);
        audio.removeEventListener('error', onError);
      };
    };

    const cleanupA = setupListeners(audioA, 'A');
    const cleanupB = setupListeners(audioB, 'B');

    return () => {
      cleanupA();
      cleanupB();
      audioA.pause();
      audioA.removeAttribute('src');
      audioB.pause();
      audioB.removeAttribute('src');
      audioRefA.current = null;
      audioRefB.current = null;
    };
  }, [prepareNextTrack, advanceToNext, savePlaybackState]);

  // Page lifecycle persistence: save before unload and when page becomes hidden
  useEffect(() => {
    const handleSaveImmediate = () => {
      // Only overwrite on page unload if the user actually interacted or played in this session
      if (!userInteractedRef.current && !isPlayingRef.current) {
        return;
      }
      const active = getActiveAudio();
      const pos = active && isFinite(active.currentTime) ? active.currentTime : currentTimeRef.current;
      savePlaybackState(currentTrackIndexRef.current, pos, true);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        handleSaveImmediate();
      }
    };

    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleSaveImmediate);
    window.addEventListener('beforeunload', handleSaveImmediate);

    return () => {
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleSaveImmediate);
      window.removeEventListener('beforeunload', handleSaveImmediate);
    };
  }, [getActiveAudio, savePlaybackState]);

  // Handle Play / Pause Toggle
  const togglePlay = useCallback(() => {
    userInteractedRef.current = true;
    const active = getActiveAudio();
    if (!active) return;

    if (isPlaying) {
      active.pause();
      setIsPlaying(false);
      // Persist immediately on pause
      savePlaybackState(currentTrackIndexRef.current, active.currentTime, true);
    } else {
      // Ensure restored position is respected if play is pressed before metadata fired
      if (!initialSeekAppliedRef.current && currentTimeRef.current > 0) {
        initialSeekAppliedRef.current = true;
        try {
          active.currentTime = currentTimeRef.current;
        } catch {
          // Safe fallback
        }
      }

      active.play().then(() => {
        setIsPlaying(true);
      }).catch((err) => {
        console.warn('Playback request prevented or blocked:', err);
        setIsPlaying(false);
      });
    }
  }, [isPlaying, getActiveAudio, savePlaybackState]);

  // Dedicated Seek Function: STRICTLY within current track, NEVER triggers track switch
  const seek = useCallback(
    (time: number, isDragging = false) => {
      isDraggingRef.current = isDragging;
      const active = getActiveAudio();
      const dur = duration > 0 ? duration : (currentTrack.duration || 210);
      const clamped = Math.max(0, Math.min(time, dur));

      setCurrentTime(clamped);
      currentTimeRef.current = clamped;

      if (active && isFinite(active.duration) && active.duration > 0) {
        try {
          active.currentTime = clamped;
        } catch {
          // Safe fallback for unseekable state
        }
      }

      // Check preloader conditions on seek
      cancelPreloadIfFar(clamped, dur);

      const remaining = dur - clamped;
      if (remaining <= 3.5 && isPlayingRef.current) {
        const nextIdx = (currentTrackIndexRef.current + 1) % TRACKS.length;
        prepareNextTrack(nextIdx);
      }

      // Save persisted position when user finishes dragging or clicks
      if (!isDragging) {
        savePlaybackState(currentTrackIndexRef.current, clamped, true);
      }
    },
    [duration, currentTrack.duration, getActiveAudio, cancelPreloadIfFar, prepareNextTrack, savePlaybackState]
  );

  // Volume control
  const setVolume = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(1, val));
      setVolumeState(clamped);
      volumeRef.current = clamped;

      if (clamped > 0 && isMuted) {
        setIsMuted(false);
        isMutedRef.current = false;
      }

      const effective = isMutedRef.current ? 0 : clamped;
      if (audioRefA.current) audioRefA.current.volume = effective;
      if (audioRefB.current) audioRefB.current.volume = effective;

      savePlaybackState(currentTrackIndexRef.current, currentTimeRef.current, false);
    },
    [isMuted, savePlaybackState]
  );

  // Mute control
  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      const effective = next ? 0 : volumeRef.current;
      if (audioRefA.current) audioRefA.current.volume = effective;
      if (audioRefB.current) audioRefB.current.volume = effective;
      savePlaybackState(currentTrackIndexRef.current, currentTimeRef.current, false);
      return next;
    });
  }, [savePlaybackState]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const tag = target.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.getAttribute('role') === 'slider'
      ) {
        return;
      }

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowRight':
          e.preventDefault();
          seek(currentTime + 10);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          seek(Math.max(0, currentTime - 10));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setVolume(Math.min(1, volume + 0.1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setVolume(Math.max(0, volume - 0.1));
          break;
        case 'KeyM':
          e.preventDefault();
          toggleMute();
          break;
        case 'KeyN':
          e.preventDefault();
          advanceToNext(false);
          break;
        case 'KeyP':
          e.preventDefault();
          goToPrev();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, seek, setVolume, toggleMute, advanceToNext, goToPrev, currentTime, volume]);

  // MediaSession API Integration (OS lockscreen, media keys, bluetooth controls)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    try {
      const coverArt = currentTrack.cover || currentTrack.artwork || '/favicon-512x512.png';
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.movie ? `${currentTrack.movie} (${currentTrack.year || 'Bachelor Baithak'})` : 'Bachelor Baithak',
        artwork: [
          { src: coverArt, sizes: '512x512', type: 'image/png' },
        ],
      });
    } catch {
      // Safe fallback
    }
  }, [currentTrack]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    } catch {
      // Safe fallback
    }
  }, [isPlaying]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    const actionHandlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ['play', () => { if (!isPlayingRef.current) togglePlay(); }],
      ['pause', () => { if (isPlayingRef.current) togglePlay(); }],
      ['previoustrack', () => goToPrev()],
      ['nexttrack', () => advanceToNext(false)],
      ['seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          seek(details.seekTime);
        }
      }],
    ];

    actionHandlers.forEach(([action, handler]) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Action might not be supported on this browser
      }
    });

    return () => {
      actionHandlers.forEach(([action]) => {
        try {
          navigator.mediaSession.setActionHandler(action, null);
        } catch {
          // ignore
        }
      });
    };
  }, [togglePlay, goToPrev, advanceToNext, seek]);

  return {
    currentTrack,
    currentTrackIndex,
    totalTracks: TRACKS.length,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
    nextTrack: () => advanceToNext(false),
    prevTrack: goToPrev,
    playTrack,
  };
}
