import React, { useEffect, useRef } from 'react';
import lottie, { AnimationItem } from 'lottie-web/build/player/lottie_light';

interface PlayPauseMorphProps {
  isPlaying: boolean;
  size?: number;
  className?: string;
}

/**
 * PlayPauseMorph Component
 *
 * Dedicated controller for `system-outline-3096-pause-morph-play.json`.
 *
 * Structural JSON Keyframe Analysis:
 * - Frame Rate (fr): 60 fps
 * - Active Range: Frames 0 to 60 (1.0s)
 * - Frame 30: Stable PLAY icon (equilateral triangle pointing right)
 * - Frame 0 & Frame 60: Stable PAUSE icon (two vertical bars)
 *
 * Transitions:
 * - Play icon -> Pause icon: Segment [30, 60]
 * - Pause icon -> Play icon: Segment [0, 30]
 *
 * State Mapping (Audio State <-> Icon State <-> Button Label):
 * - Audio Paused: Button displays PLAY icon (frame 30).
 *   On click -> starts playing -> plays Play -> Pause segment [30, 60] -> freezes on Pause (frame 60 / 0).
 * - Audio Playing: Button displays PAUSE icon (frame 0 / 60).
 *   On click -> pauses -> plays Pause -> Play segment [0, 30] -> freezes on Play (frame 30).
 */
export const PlayPauseMorph: React.FC<PlayPauseMorphProps> = React.memo(
  ({ isPlaying, size = 18, className = '' }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const animRef = useRef<AnimationItem | null>(null);
    const isLoadedRef = useRef(false);
    const prevIsPlayingRef = useRef<boolean | null>(null);

    // Exact frame markers from Lottie JSON analysis
    const FRAME_PAUSE_START = 0;
    const FRAME_PLAY_STABLE = 30;
    const FRAME_PAUSE_END = 60;

    useEffect(() => {
      if (!containerRef.current) return;

      const anim = lottie.loadAnimation({
        container: containerRef.current,
        renderer: 'svg',
        loop: false,
        autoplay: false,
        path: '/assets/icons/player/system-outline-3096-pause-morph-play.json',
        rendererSettings: {
          preserveAspectRatio: 'xMidYMid meet',
          progressiveLoad: false,
          hideOnTransparent: false,
        },
      });

      animRef.current = anim;

      const handleDOMLoaded = () => {
        isLoadedRef.current = true;
        // On initial render: set the correct resting state without playing transition
        // If audio is playing -> show Pause icon (frame 0)
        // If audio is paused -> show Play icon (frame 30)
        const initialFrame = isPlaying ? FRAME_PAUSE_START : FRAME_PLAY_STABLE;
        anim.goToAndStop(initialFrame, true);
        prevIsPlayingRef.current = isPlaying;
      };

      const handleComplete = () => {
        // When Play -> Pause transition [30, 60] completes, normalize frame 60 to frame 0
        if (anim.currentFrame >= FRAME_PAUSE_END - 0.5) {
          anim.goToAndStop(FRAME_PAUSE_START, true);
        }
      };

      anim.addEventListener('DOMLoaded', handleDOMLoaded);
      anim.addEventListener('complete', handleComplete);

      return () => {
        anim.removeEventListener('DOMLoaded', handleDOMLoaded);
        anim.removeEventListener('complete', handleComplete);
        anim.destroy();
        animRef.current = null;
        isLoadedRef.current = false;
      };
    }, []); // Run once on mount

    // Trigger state transitions strictly when isPlaying changes
    useEffect(() => {
      if (!isLoadedRef.current || !animRef.current) return;
      if (prevIsPlayingRef.current === isPlaying) return;

      const anim = animRef.current;
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (isPlaying) {
        // Audio started playing:
        // Transition from Play icon (frame 30) -> Pause icon (frame 60)
        if (prefersReducedMotion) {
          anim.goToAndStop(FRAME_PAUSE_START, true);
        } else {
          anim.playSegments([FRAME_PLAY_STABLE, FRAME_PAUSE_END], true);
        }
      } else {
        // Audio paused:
        // Transition from Pause icon (frame 0) -> Play icon (frame 30)
        if (prefersReducedMotion) {
          anim.goToAndStop(FRAME_PLAY_STABLE, true);
        } else {
          anim.playSegments([FRAME_PAUSE_START, FRAME_PLAY_STABLE], true);
        }
      }

      prevIsPlayingRef.current = isPlaying;
    }, [isPlaying]);

    return (
      <div
        ref={containerRef}
        className={`select-none pointer-events-none flex items-center justify-center ${className}`}
        style={{
          width: `${size}px`,
          height: `${size}px`,
        }}
        aria-hidden="true"
      />
    );
  }
);
