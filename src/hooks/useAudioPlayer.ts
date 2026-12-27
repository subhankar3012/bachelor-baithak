import { useState, useEffect, useRef, useCallback } from 'react';
import { TRACKS, Track } from '../data/tracks';

export const STORAGE_KEY = 'bb_music_playback';

export interface PlaybackMemory {
  libraryVersion?: number;
  trackId: string;
  position: number;
  updatedAt: number;
  volume?: number;
  muted?: boolean;
  queue?: number[];
  queueIndex?: number;
  queueContext?: string;
  isRandom?: boolean;
  canonicalQueue?: number[];
}

interface InitialPlaybackState {
  initialIndex: number;
  initialTime: number;
  initialVolume: number;
  initialMuted: boolean;
  initialQueue: number[];
  initialQueueIndex: number;
  initialQueueContext: string;
  initialIsRandom: boolean;
  initialCanonicalQueue: number[];
}

// Fisher-Yates shuffle generator with optional first-track avoidance for seamless looping
function generateShuffledQueue(length: number, avoidFirstTrack?: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  return shuffleArray(arr, avoidFirstTrack);
}

function shuffleArray(arr: number[], avoidFirst?: number): number[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  if (avoidFirst !== undefined && result.length > 1 && result[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(Math.random() * (result.length - 1));
    [result[0], result[swapIdx]] = [result[swapIdx], result[0]];
  }
  return result;
}

function isValidQueue(q: unknown, maxTrackCount: number): q is number[] {
  if (!Array.isArray(q) || q.length === 0 || q.length > maxTrackCount) return false;
  const seen = new Set<number>();
  for (const item of q) {
    if (typeof item !== 'number' || item < 0 || item >= maxTrackCount || seen.has(item)) {
      return false;
    }
    seen.add(item);
  }
  return true;
}

// Canonical indices for normal Bachelor Baithak library (strictly excludes restricted collections)
export const NORMAL_TRACK_INDICES: number[] = TRACKS.map((t, idx) => (t.isGaneshPuja ? -1 : idx)).filter((i) => i !== -1);
export const GANESH_PUJA_INDICES: number[] = TRACKS.map((t, idx) => (t.isGaneshPuja ? idx : -1)).filter((i) => i !== -1);

function getInitialPlayback(): InitialPlaybackState {
  // RANDOM OFF BY DEFAULT: Use deterministic canonical library order
  const defaultQueue = [...NORMAL_TRACK_INDICES];
  const fallback: InitialPlaybackState = {
    initialIndex: defaultQueue[0],
    initialTime: 0,
    initialVolume: 0.8,
    initialMuted: false,
    initialQueue: defaultQueue,
    initialQueueIndex: 0,
    initialQueueContext: 'All Songs',
    initialIsRandom: false,
    initialCanonicalQueue: defaultQueue,
  };

  if (typeof window === 'undefined') return fallback;

  // Support deep link ?song=25 -> loads that song paused (no autoplay!)
  try {
    const params = new URLSearchParams(window.location.search);
    const rawSong = params.get('song');
    if (rawSong) {
      const num = parseInt(rawSong, 10);
      const deepIdx = Number.isFinite(num) ? TRACKS.findIndex((t) => t.order === num) : -1;
      if (deepIdx !== -1) {
        const isGanesh = !!TRACKS[deepIdx].isGaneshPuja;
        const q = isGanesh ? [...GANESH_PUJA_INDICES] : [...NORMAL_TRACK_INDICES];
        const qIdx = Math.max(0, q.indexOf(deepIdx));
        return {
          ...fallback,
          initialIndex: deepIdx,
          initialTime: 0,
          initialQueue: q,
          initialQueueIndex: qIdx,
          initialQueueContext: isGanesh ? 'Ganesh Puja' : 'All Songs',
          initialCanonicalQueue: q,
        };
      }
    }
  } catch {
    // ignore URL parsing issues
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const data: Partial<PlaybackMemory> = JSON.parse(raw);
    if (!data || typeof data !== 'object') return fallback;

    // Queues saved before the popularity reorder used the original bb-NNN indices.
    if (data.libraryVersion !== 2 && !data.queueContext?.includes('Ganesh')) {
      const byId = new Map(TRACKS.map((t,i)=>[t.id,i]));
      const remap = (indices?: number[]) => Array.isArray(indices)
        ? indices.map(i=>byId.get('bb-'+String(i+1).padStart(3,'0')) ?? -1)
        : undefined;
      const full = !data.queueContext || data.queueContext === 'All Songs';
      data.canonicalQueue = full ? [...NORMAL_TRACK_INDICES] : remap(data.canonicalQueue);
      data.queue = full && !data.isRandom ? [...NORMAL_TRACK_INDICES] : remap(data.queue);
    }

    // Validate trackId exists in current playlist
    const foundIdx = TRACKS.findIndex((t) => t.id === data.trackId);
    if (foundIdx === -1) {
      return fallback;
    }

    const isGaneshTrack = !!TRACKS[foundIdx].isGaneshPuja;
    const queueContext = typeof data.queueContext === 'string' && data.queueContext ? data.queueContext : 'All Songs';
    const isGaneshContext = queueContext.includes('Ganesh');

    // Strict zero-leakage guard: if restored track is Ganesh Puja, but context was NOT Ganesh Puja, revert to fallback
    if (!isGaneshContext && isGaneshTrack) {
      return fallback;
    }

    // Restore isRandom: strictly defaults to false unless explicitly saved as true
    const isRandom = typeof data.isRandom === 'boolean' ? data.isRandom : false;

    let queue = isValidQueue(data.queue, TRACKS.length) ? [...data.queue] : null;
    let queueIdx = 0;

    let canonicalQueue = isValidQueue(data.canonicalQueue, TRACKS.length)
      ? [...data.canonicalQueue]
      : (isGaneshContext ? [...GANESH_PUJA_INDICES] : [...NORMAL_TRACK_INDICES]);

    if (!isGaneshContext) {
      canonicalQueue = canonicalQueue.filter((idx) => !TRACKS[idx]?.isGaneshPuja);
      if (canonicalQueue.length === 0) {
        canonicalQueue = [...NORMAL_TRACK_INDICES];
      }
    }

    if (queue) {
      // If normal queue context, strip any restricted tracks that might have entered
      if (!isGaneshContext) {
        queue = queue.filter((idx) => !TRACKS[idx]?.isGaneshPuja);
        if (queue.length === 0) {
          queue = isRandom ? shuffleArray(NORMAL_TRACK_INDICES) : [...NORMAL_TRACK_INDICES];
        }
      }

      if (typeof data.queueIndex === 'number' && data.queueIndex >= 0 && data.queueIndex < queue.length) {
        queueIdx = data.queueIndex;
      }
      // Check if queue[queueIdx] matches foundIdx
      if (queue[queueIdx] !== foundIdx) {
        const actualPos = queue.indexOf(foundIdx);
        if (actualPos !== -1) {
          queueIdx = actualPos;
        } else {
          queue[queueIdx] = foundIdx;
        }
      }
    } else {
      if (isRandom) {
        queue = isGaneshContext ? shuffleArray(GANESH_PUJA_INDICES) : shuffleArray(NORMAL_TRACK_INDICES);
        const targetPos = queue.indexOf(foundIdx);
        if (targetPos !== -1 && targetPos !== 0) {
          [queue[0], queue[targetPos]] = [queue[targetPos], queue[0]];
        }
        queueIdx = 0;
      } else {
        queue = isGaneshContext ? [...GANESH_PUJA_INDICES] : [...NORMAL_TRACK_INDICES];
        const targetPos = queue.indexOf(foundIdx);
        queueIdx = targetPos !== -1 ? targetPos : 0;
      }
    }

    const track = TRACKS[foundIdx];
    const dur = track.duration || 210;
    let pos = typeof data.position === 'number' && isFinite(data.position) ? data.position : 0;

    // Position validation
    if (pos < 0 || isNaN(pos)) {
      pos = 0;
    } else if (pos >= Math.max(0, dur - 2.0)) {
      // Extremely close to the end -> advance to next track in queue at position 0
      queueIdx = (queueIdx + 1) % queue.length;
      const nextIdx = queue[queueIdx];
      return {
        initialIndex: nextIdx,
        initialTime: 0,
        initialVolume: typeof data.volume === 'number' && data.volume >= 0 && data.volume <= 1 ? data.volume : 0.8,
        initialMuted: typeof data.muted === 'boolean' ? data.muted : false,
        initialQueue: queue,
        initialQueueIndex: queueIdx,
        initialQueueContext: queueContext,
        initialIsRandom: isRandom,
        initialCanonicalQueue: canonicalQueue,
      };
    }

    return {
      initialIndex: foundIdx,
      initialTime: Math.max(0, Math.min(pos, dur)),
      initialVolume: typeof data.volume === 'number' && data.volume >= 0 && data.volume <= 1 ? data.volume : 0.8,
      initialMuted: typeof data.muted === 'boolean' ? data.muted : false,
      initialQueue: queue,
      initialQueueIndex: queueIdx,
      initialQueueContext: queueContext,
      initialIsRandom: isRandom,
      initialCanonicalQueue: canonicalQueue,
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
  const [playbackQueue, setPlaybackQueue] = useState<number[]>(initial.initialQueue);
  const [queueIndex, setQueueIndex] = useState<number>(initial.initialQueueIndex);
  const [queueContext, setQueueContext] = useState<string>(initial.initialQueueContext || 'All Songs');
  const [isRandom, setIsRandomState] = useState<boolean>(initial.initialIsRandom);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(initial.initialTime);
  const [audioStatus, setAudioStatus] = useState<'loading'|'buffering'|'ready'|'failed'>('loading');
  const [volume, setVolumeState] = useState(initial.initialVolume);
  const [isMuted, setIsMuted] = useState(initial.initialMuted);
  const [isGaneshPujaMode, setIsGaneshPujaMode] = useState<boolean>(() => {
    return (initial.initialQueueContext || '').includes('Ganesh') || !!TRACKS[initial.initialIndex]?.isGaneshPuja;
  });
  const isGaneshPujaModeRef = useRef(isGaneshPujaMode);
  useEffect(() => {
    isGaneshPujaModeRef.current = isGaneshPujaMode;
  }, [isGaneshPujaMode]);

  // Dual-audio references for ping-pong continuous playback
  const audioRefA = useRef<HTMLAudioElement | null>(null);
  const audioRefB = useRef<HTMLAudioElement | null>(null);
  const activeAudioRoleRef = useRef<'A' | 'B'>('A');

  // Preloader safety guard: tracks which playlist index is currently buffered/loading
  const preloadedTrackIndexRef = useRef<number | null>(null);

  // Keep refs for state to avoid stale closures in event listeners
  const currentTrackIndexRef = useRef(initial.initialIndex);
  const playbackQueueRef = useRef<number[]>(initial.initialQueue);
  const canonicalQueueRef = useRef<number[]>(initial.initialCanonicalQueue);
  const queueIndexRef = useRef<number>(initial.initialQueueIndex);
  const queueContextRef = useRef<string>(initial.initialQueueContext || 'All Songs');
  const isRandomRef = useRef<boolean>(initial.initialIsRandom);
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
    playbackQueueRef.current = playbackQueue;
  }, [playbackQueue]);

  useEffect(() => {
    queueIndexRef.current = queueIndex;
  }, [queueIndex]);

  useEffect(() => {
    queueContextRef.current = queueContext;
  }, [queueContext]);

  useEffect(() => {
    isRandomRef.current = isRandom;
  }, [isRandom]);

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

  // Centralized throttled persistence mechanism with queue state & randomness
  const savePlaybackState = useCallback((
    trackIdx: number,
    pos: number,
    force = false,
    qIdx?: number,
    qArr?: number[],
    qCtx?: string,
    isRnd?: boolean,
    cArr?: number[]
  ) => {
    if (typeof window === 'undefined') return;

    const now = Date.now();
    // Throttled periodic write: limit periodic saves to once every 3 seconds unless forced
    if (!force && now - lastSavedTimeRef.current < 3000 && Math.abs(pos - lastSavedPosRef.current) < 2) {
      return;
    }

    const track = TRACKS[trackIdx];
    if (!track) return;

    const currentQ = qArr || playbackQueueRef.current;
    const currentQIdx = qIdx !== undefined ? qIdx : queueIndexRef.current;
    const currentCtx = qCtx !== undefined ? qCtx : queueContextRef.current;
    const currentRnd = isRnd !== undefined ? isRnd : isRandomRef.current;
    const currentCanonical = cArr || canonicalQueueRef.current;

    try {
      const payload: PlaybackMemory = {
        libraryVersion: 2,
        trackId: track.id,
        position: Math.max(0, Math.round(pos * 100) / 100),
        updatedAt: now,
        volume: volumeRef.current,
        muted: isMutedRef.current,
        queue: currentQ,
        queueIndex: currentQIdx,
        queueContext: currentCtx,
        isRandom: currentRnd,
        canonicalQueue: currentCanonical,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      lastSavedTimeRef.current = now;
      lastSavedPosRef.current = pos;
    } catch {
      // LocalStorage quota or restricted mode
    }
  }, []);

  // Compute next queue target (sequential order when Random OFF, new cycle avoiding last played when Random ON)
  const getNextQueueTarget = useCallback(() => {
    const q = playbackQueueRef.current;
    const qIdx = queueIndexRef.current;
    if (qIdx + 1 < q.length) {
      return {
        nextQueueIndex: qIdx + 1,
        nextTrackIndex: q[qIdx + 1],
        newQueue: q,
      };
    } else {
      if (isRandomRef.current) {
        // Active shuffled queue cycle complete, generate new cycle of active queue avoiding last track played
        const lastTrack = q[qIdx];
        const newQ = shuffleArray(q, lastTrack);
        return {
          nextQueueIndex: 0,
          nextTrackIndex: newQ[0],
          newQueue: newQ,
        };
      } else {
        // Random OFF: deterministic loop back to the first song in the sequential queue without reshuffling
        return {
          nextQueueIndex: 0,
          nextTrackIndex: q[0],
          newQueue: q,
        };
      }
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

  // Advance to next track in the randomized shuffle queue
  const advanceToNext = useCallback((isAutomatic = false) => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;

    const { nextQueueIndex, nextTrackIndex, newQueue } = getNextQueueTarget();
    const nextTrackData = TRACKS[nextTrackIndex];

    if (newQueue !== playbackQueueRef.current) {
      setPlaybackQueue(newQueue);
      playbackQueueRef.current = newQueue;
    }
    setQueueIndex(nextQueueIndex);
    queueIndexRef.current = nextQueueIndex;

    const currentActive = getActiveAudio();
    const currentStandby = getStandbyAudio();

    if (currentActive) {
      currentActive.pause();
    }

    const wasPreloaded = preloadedTrackIndexRef.current === nextTrackIndex && currentStandby && currentStandby.src.includes(encodeURI(nextTrackData.src).split('/').pop() || nextTrackData.src);

    if (wasPreloaded && currentStandby) {
      // Standby is already primed: switch roles!
      activeAudioRoleRef.current = activeAudioRoleRef.current === 'A' ? 'B' : 'A';
      preloadedTrackIndexRef.current = null;

      currentStandby.volume = isMutedRef.current ? 0 : volumeRef.current;
      setCurrentTrackIndex(nextTrackIndex);
      currentTrackIndexRef.current = nextTrackIndex;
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

        setCurrentTrackIndex(nextTrackIndex);
        currentTrackIndexRef.current = nextTrackIndex;
        setCurrentTime(0);
        setDuration(nextTrackData.duration || 210);

        if (isPlayingRef.current || isAutomatic) {
          setIsPlaying(true);
          currentActive.play().catch(() => {});
        }
      }
    }

    // Persist new track position immediately at 0
    savePlaybackState(nextTrackIndex, 0, true, nextQueueIndex, newQueue, undefined, isRandomRef.current, canonicalQueueRef.current);

    setTimeout(() => {
      isTransitioningRef.current = false;
    }, 150);
  }, [getActiveAudio, getNextQueueTarget, getStandbyAudio, savePlaybackState]);

  // Go to previous track: if played > 3s, replay current song; otherwise previous song in active queue
  const goToPrev = useCallback(() => {
    if (isTransitioningRef.current) return;

    const active = getActiveAudio();
    const currentPos = active && isFinite(active.currentTime) ? active.currentTime : currentTimeRef.current;

    // If current track has played for > 3 seconds, replay current song from beginning
    if (currentPos > 3.0) {
      if (active) {
        active.currentTime = 0;
      }
      setCurrentTime(0);
      currentTimeRef.current = 0;
      savePlaybackState(currentTrackIndexRef.current, 0, true, undefined, undefined, undefined, isRandomRef.current, canonicalQueueRef.current);
      return;
    }

    isTransitioningRef.current = true;

    // Otherwise go to previous song in active queue
    const q = playbackQueueRef.current;
    const qIdx = queueIndexRef.current;
    const prevQueueIndex = (qIdx - 1 + q.length) % q.length;
    const prevTrackIndex = q[prevQueueIndex];
    const prevTrackData = TRACKS[prevTrackIndex];

    setQueueIndex(prevQueueIndex);
    queueIndexRef.current = prevQueueIndex;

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

      setCurrentTrackIndex(prevTrackIndex);
      currentTrackIndexRef.current = prevTrackIndex;
      setCurrentTime(0);
      setDuration(prevTrackData.duration || 210);

      if (isPlayingRef.current) {
        currentActive.play().catch(() => {});
      }
    }

    savePlaybackState(prevTrackIndex, 0, true, prevQueueIndex, q, undefined, isRandomRef.current, canonicalQueueRef.current);

    setTimeout(() => {
      isTransitioningRef.current = false;
    }, 150);
  }, [getActiveAudio, getStandbyAudio, savePlaybackState]);

  // Play specific track by index or track ID (respecting Random OFF/ON mode)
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

    const currentQ = playbackQueueRef.current;
    const targetQPos = currentQ.indexOf(targetIndex);

    let nextQ = [...currentQ];
    let nextQIdx = 0;
    let nextCtx = queueContextRef.current;
    let nextCanonical = [...canonicalQueueRef.current];

    if (targetQPos !== -1) {
      if (isRandomRef.current) {
        // Random ON: place targetIndex at current queue position
        const currentQIdx = queueIndexRef.current;
        [nextQ[currentQIdx], nextQ[targetQPos]] = [nextQ[targetQPos], nextQ[currentQIdx]];
        nextQIdx = currentQIdx;
      } else {
        // Random OFF: move pointer to targetIndex in deterministic queue
        nextQIdx = targetQPos;
      }
    } else {
      // User picked a track outside the active category queue:
      const isTargetGanesh = !!TRACKS[targetIndex].isGaneshPuja;
      if (isTargetGanesh) {
        nextCanonical = [...GANESH_PUJA_INDICES];
        nextCtx = 'Ganesh Puja';
        setQueueContext('Ganesh Puja');
        queueContextRef.current = 'Ganesh Puja';
        setIsGaneshPujaMode(true);
      } else {
        nextCanonical = [...NORMAL_TRACK_INDICES];
        nextCtx = 'All Songs';
        setQueueContext('All Songs');
        queueContextRef.current = 'All Songs';
        setIsGaneshPujaMode(false);
      }
      canonicalQueueRef.current = nextCanonical;

      if (isRandomRef.current) {
        nextQ = shuffleArray(nextCanonical);
        const pos = nextQ.indexOf(targetIndex);
        if (pos !== -1 && pos !== 0) {
          [nextQ[0], nextQ[pos]] = [nextQ[pos], nextQ[0]];
        }
        nextQIdx = 0;
      } else {
        nextQ = [...nextCanonical];
        const pos = nextQ.indexOf(targetIndex);
        nextQIdx = pos !== -1 ? pos : 0;
      }
    }

    setPlaybackQueue(nextQ);
    playbackQueueRef.current = nextQ;
    setQueueIndex(nextQIdx);
    queueIndexRef.current = nextQIdx;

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
    savePlaybackState(targetIndex, 0, true, nextQIdx, nextQ, nextCtx, isRandomRef.current, nextCanonical);

    setTimeout(() => {
      isTransitioningRef.current = false;
    }, 150);
  }, [getActiveAudio, getStandbyAudio, savePlaybackState]);

  // Play a specific subset of tracks (category, language, year, or search results)
  // Respects Random OFF (sequential) vs Random ON (shuffled)
  const playCustomQueue = useCallback((indices: number[], startTrackIndex?: number, contextName = 'All Songs', enableGaneshMode?: boolean) => {
    if (!indices || indices.length === 0) return;

    // Filter valid unique track indices preserving canonical deterministic order
    const uniqueValid: number[] = [];
    const seen = new Set<number>();
    for (const idx of indices) {
      if (idx >= 0 && idx < TRACKS.length && !seen.has(idx)) {
        seen.add(idx);
        uniqueValid.push(idx);
      }
    }
    if (uniqueValid.length === 0) return;

    // Update Ganesh Puja mode:
    const isGaneshContext = enableGaneshMode !== undefined
      ? enableGaneshMode
      : (contextName.includes('Ganesh') || uniqueValid.every((idx) => TRACKS[idx]?.isGaneshPuja));

    // Only turn off Ganesh mode if explicitly leaving Ganesh mode (not in neutral search context)
    if (!contextName.startsWith('Search:') && !isGaneshContext) {
      setIsGaneshPujaMode(false);
    } else if (isGaneshContext) {
      setIsGaneshPujaMode(true);
    }

    // Record canonical deterministic queue order
    canonicalQueueRef.current = [...uniqueValid];

    let newQ: number[];
    let newQIdx = 0;
    let firstTrackIndex: number;

    if (isRandomRef.current) {
      // Random ON: Shuffle subset once using Fisher-Yates
      newQ = shuffleArray(uniqueValid);
      if (startTrackIndex !== undefined && startTrackIndex >= 0 && startTrackIndex < TRACKS.length) {
        const pos = newQ.indexOf(startTrackIndex);
        if (pos !== -1 && pos !== 0) {
          [newQ[0], newQ[pos]] = [newQ[pos], newQ[0]];
        } else if (pos === -1) {
          newQ.unshift(startTrackIndex);
        }
      }
      firstTrackIndex = newQ[0];
      newQIdx = 0;
    } else {
      // Random OFF: Exact deterministic category order
      newQ = [...uniqueValid];
      if (startTrackIndex !== undefined && startTrackIndex >= 0 && startTrackIndex < TRACKS.length) {
        const pos = newQ.indexOf(startTrackIndex);
        if (pos !== -1) {
          newQIdx = pos;
          firstTrackIndex = startTrackIndex;
        } else {
          newQ.unshift(startTrackIndex);
          newQIdx = 0;
          firstTrackIndex = startTrackIndex;
        }
      } else {
        newQIdx = 0;
        firstTrackIndex = newQ[0];
      }
    }

    const firstTrackData = TRACKS[firstTrackIndex];
    if (!firstTrackData) return;

    setPlaybackQueue(newQ);
    playbackQueueRef.current = newQ;
    setQueueIndex(newQIdx);
    queueIndexRef.current = newQIdx;
    setQueueContext(contextName);
    queueContextRef.current = contextName;

    // Transition audio
    const currentActive = getActiveAudio();
    const currentStandby = getStandbyAudio();

    if (currentStandby) {
      currentStandby.pause();
      currentStandby.removeAttribute('src');
      currentStandby.load();
    }
    preloadedTrackIndexRef.current = null;

    if (currentActive) {
      currentActive.pause();
      currentActive.src = firstTrackData.src;
      currentActive.currentTime = 0;
      currentActive.volume = isMutedRef.current ? 0 : volumeRef.current;
      currentActive.load();

      setCurrentTrackIndex(firstTrackIndex);
      currentTrackIndexRef.current = firstTrackIndex;
      setCurrentTime(0);
      setDuration(firstTrackData.duration || 210);

      userInteractedRef.current = true;
      setIsPlaying(true);
      isPlayingRef.current = true;
      currentActive.play().catch(() => {});
    }

    savePlaybackState(firstTrackIndex, 0, true, newQIdx, newQ, contextName, isRandomRef.current, uniqueValid);
  }, [getActiveAudio, getStandbyAudio, savePlaybackState]);

  // Toggle Random/Shuffle Mode (OFF <-> ON)
  // CRITICAL: NEVER restarts currently playing song, NEVER resets currentTime, NEVER interrupts audio!
  const toggleRandom = useCallback(() => {
    setIsRandomState((prev) => {
      const nextRandom = !prev;
      isRandomRef.current = nextRandom;

      const currTrackIdx = currentTrackIndexRef.current;
      const canonical = canonicalQueueRef.current && canonicalQueueRef.current.length > 0
        ? [...canonicalQueueRef.current]
        : (isGaneshPujaModeRef.current ? [...GANESH_PUJA_INDICES] : [...NORMAL_TRACK_INDICES]);

      let newQ: number[];
      let newQIdx: number;

      if (nextRandom) {
        // Random OFF -> ON:
        // Current song continues playing without interruption.
        // The remaining eligible tracks in the active category are shuffled once.
        // Current song is placed at current position (index 0).
        const others = canonical.filter((idx) => idx !== currTrackIdx);
        const shuffledOthers = shuffleArray(others);
        newQ = [currTrackIdx, ...shuffledOthers];
        newQIdx = 0;
      } else {
        // Random ON -> OFF:
        // Current song continues playing without interruption.
        // Queue restores canonical deterministic category order.
        // Next song will follow canonical deterministic order after current finishes.
        newQ = [...canonical];
        const targetPos = newQ.indexOf(currTrackIdx);
        newQIdx = targetPos !== -1 ? targetPos : 0;
      }

      setPlaybackQueue(newQ);
      playbackQueueRef.current = newQ;
      setQueueIndex(newQIdx);
      queueIndexRef.current = newQIdx;

      // Cancel in-flight standby preload since upcoming sequence changed
      const standby = getStandbyAudio();
      if (standby) {
        standby.pause();
        standby.removeAttribute('src');
        standby.load();
      }
      preloadedTrackIndexRef.current = null;

      // Save updated randomness immediately
      const active = getActiveAudio();
      const pos = active && isFinite(active.currentTime) ? active.currentTime : currentTimeRef.current;
      savePlaybackState(currTrackIdx, pos, true, newQIdx, newQ, queueContextRef.current, nextRandom, canonical);

      return nextRandom;
    });
  }, [getActiveAudio, getStandbyAudio, savePlaybackState]);

  const setRandom = useCallback((val: boolean) => {
    if (isRandomRef.current === val) return;
    toggleRandom();
  }, [toggleRandom]);

  // Initialize dual-audio elements on mount
  useEffect(() => {
    const audioA = new Audio();
    const audioB = new Audio();

    audioA.preload = 'metadata';
    audioB.preload = 'none';

    audioA.volume = isMutedRef.current ? 0 : volumeRef.current;
    audioB.volume = volumeRef.current;

    audioRefA.current = audioA;
    audioRefB.current = audioB;

    // Load initial/restored track on audio A
    const restoredTrack = TRACKS[currentTrackIndexRef.current] || TRACKS[0];
    const initialLoad=requestAnimationFrame(()=>{
      if (!audioA.src) audioA.src = restoredTrack.src;
    });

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
            const { nextTrackIndex } = getNextQueueTarget();
            prepareNextTrack(nextTrackIndex);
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
          setAudioStatus('failed');
          setIsPlaying(false);
        }
      };

      const events = new AbortController();
      const listen = (event: string, status: typeof audioStatus) =>
        audio.addEventListener(event, () => {
          if (activeAudioRoleRef.current !== role) return;
          setAudioStatus(status);
          if (event === 'playing') setIsPlaying(true);
          if (event === 'pause') setIsPlaying(false);
        }, {signal: events.signal});
      listen('loadstart','loading');
      listen('waiting','buffering');
      listen('loadedmetadata','ready');
      listen('canplay','ready');
      listen('playing','ready');
      listen('pause','ready');
      audio.addEventListener('loadedmetadata', onLoadedMetadata);
      audio.addEventListener('durationchange', onDurationChange);
      audio.addEventListener('timeupdate', onTimeUpdate);
      audio.addEventListener('ended', onEnded);
      audio.addEventListener('error', onError);

      return () => {
        events.abort();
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
      cancelAnimationFrame(initialLoad);
      cleanupA();
      cleanupB();
      audioA.pause();
      audioA.removeAttribute('src');
      audioB.pause();
      audioB.removeAttribute('src');
      audioRefA.current = null;
      audioRefB.current = null;
    };
  }, [prepareNextTrack, advanceToNext, savePlaybackState, getNextQueueTarget]);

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

      if (active.error) active.load();
      active.play().then(() => {
        setIsPlaying(true);
      }).catch((err) => {
        if(err.name==='AbortError') return;
        setAudioStatus('failed');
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
        const { nextTrackIndex } = getNextQueueTarget();
        prepareNextTrack(nextTrackIndex);
      }

      // Save persisted position when user finishes dragging or clicks
      if (!isDragging) {
        savePlaybackState(currentTrackIndexRef.current, clamped, true);
      }
    },
    [duration, currentTrack.duration, getActiveAudio, cancelPreloadIfFar, prepareNextTrack, getNextQueueTarget, savePlaybackState]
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

      savePlaybackState(currentTrackIndexRef.current, currentTimeRef.current, true);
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
      savePlaybackState(currentTrackIndexRef.current, currentTimeRef.current, true);
      return next;
    });
  }, [savePlaybackState]);

  // Keyboard navigation (disabled on '/' where Mini OS handles all shortcuts + Hold lock!)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (window.location.pathname === '/') return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;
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
      ['seekforward', d => seek(currentTimeRef.current+(d.seekOffset||5))],
      ['seekbackward', d => seek(currentTimeRef.current-(d.seekOffset||5))],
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
    currentTrack, audioStatus,
    currentTrackIndex,
    queueIndex,
    queuePosition: queueIndex + 1,
    queueTotal: playbackQueue.length,
    queueContext,
    playbackQueue,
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
    playCustomQueue,
    isRandom,
    toggleRandom,
    setRandom,
    isShuffle: isRandom,
    toggleShuffle: toggleRandom,
    isGaneshPujaMode,
    setIsGaneshPujaMode,
  };
}
