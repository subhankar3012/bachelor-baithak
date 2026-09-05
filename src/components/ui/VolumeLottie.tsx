import React, { useEffect, useRef } from 'react';
import lottie, { AnimationItem } from 'lottie-web/build/player/lottie_light';

interface VolumeLottieProps {
  isMuted: boolean;
  size?: number;
  className?: string;
}

/**
 * VolumeLottie Component
 *
 * Dedicated controller for `Volume-OnOff.json`.
 *
 * Structural JSON Keyframe Analysis:
 * - Frame Rate (fr): 30 fps
 * - Active Range: Frames 0 to 67
 * - Frame 0: Stable UNMUTED (Sound waves active, no mute strike-through)
 * - Frame 30: Stable MUTED (Diagonal mute strike-through drawn, sound waves 0% opacity)
 * - Frame 67: Stable UNMUTED (Return to sound active, identical to frame 0)
 *
 * Transitions:
 * - Unmuted -> Muted: Segment [0, 30] (1.0s at 30 fps)
 * - Muted -> Unmuted: Segment [30, 67] (1.23s at 30 fps)
 *
 * Guarantees:
 * - Click/tap only. Never triggers on hover.
 * - Zero replay on parent re-renders, audio progress ticks, or window resize.
 * - Respects prefers-reduced-motion.
 * - Initial state renders static without animation flash.
 */
export const VolumeLottie: React.FC<VolumeLottieProps> = React.memo(
  ({ isMuted, size = 18, className = '' }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const animRef = useRef<AnimationItem | null>(null);
    const isLoadedRef = useRef(false);
    const prevIsMutedRef = useRef<boolean | null>(null);

    const FRAME_UNMUTED_START = 0;
    const FRAME_MUTED_STABLE = 30;
    const FRAME_UNMUTED_END = 67;

    useEffect(() => {
      if (!containerRef.current) return;

      const anim = lottie.loadAnimation({
        container: containerRef.current,
        renderer: 'svg',
        loop: false,
        autoplay: false,
        path: '/assets/icons/player/Volume-OnOff.json',
        rendererSettings: {
          preserveAspectRatio: 'xMidYMid meet',
          progressiveLoad: false,
          hideOnTransparent: false,
        },
      });

      animRef.current = anim;

      const handleDOMLoaded = () => {
        isLoadedRef.current = true;
        // On initial render: show static resting frame corresponding to current audio state
        const initialFrame = isMuted ? FRAME_MUTED_STABLE : FRAME_UNMUTED_START;
        anim.goToAndStop(initialFrame, true);
        prevIsMutedRef.current = isMuted;
      };

      const handleComplete = () => {
        // When Muted -> Unmuted transition finishes at frame 67, normalize to frame 0
        if (anim.currentFrame >= FRAME_UNMUTED_END - 0.5) {
          anim.goToAndStop(FRAME_UNMUTED_START, true);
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

    // Trigger state transitions strictly when isMuted changes
    useEffect(() => {
      if (!isLoadedRef.current || !animRef.current) return;
      if (prevIsMutedRef.current === isMuted) return;

      const anim = animRef.current;
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (isMuted) {
        // Sound ON -> Muted:
        // Play only transition from Sound ON (frame 0) -> Muted (frame 30)
        if (prefersReducedMotion) {
          anim.goToAndStop(FRAME_MUTED_STABLE, true);
        } else {
          anim.playSegments([FRAME_UNMUTED_START, FRAME_MUTED_STABLE], true);
        }
      } else {
        // Muted -> Sound ON:
        // Play only transition from Muted (frame 30) -> Sound ON (frame 67)
        if (prefersReducedMotion) {
          anim.goToAndStop(FRAME_UNMUTED_START, true);
        } else {
          anim.playSegments([FRAME_MUTED_STABLE, FRAME_UNMUTED_END], true);
        }
      }

      prevIsMutedRef.current = isMuted;
    }, [isMuted]);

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
