import React, { useEffect, useRef } from 'react';
import lottie, { AnimationItem } from 'lottie-web/build/player/lottie_light';

interface ArrowLottieProps {
  direction?: 'prev' | 'next';
  triggerKey?: number; // Increment to trigger a one-shot animation
  size?: number;
  className?: string;
}

/**
 * ArrowLottie Component
 *
 * Dedicated controller for `left-arrow.json`.
 *
 * Structural JSON Keyframe Analysis:
 * - Frame Rate (fr): 25 fps
 * - Active Range: Frames 0 to 32
 * - Frame 0: Stable resting arrow pointing left
 * - Frames 0 -> 15: Nudge/pulse thrust towards the arrow tip (position x: 92.5 -> 41.5, scale: 100% -> 85%)
 * - Frames 15 -> 30: Spring-back to resting position (position x: 41.5 -> 92.5, scale: 85% -> 100%)
 * - Frame 30 / 32: Resting state (identical to frame 0)
 *
 * Direction Mapping:
 * - 'prev': Default unrotated left arrow. Thrust pulses leftward.
 * - 'next': CSS `rotate(180deg)` applied to inner visual icon only. Thrust pulses rightward.
 *
 * Guarantees:
 * - Click/tap only. Never triggers on hover.
 * - Plays once and freezes on stable frame 0.
 * - Respects prefers-reduced-motion.
 */
export const ArrowLottie: React.FC<ArrowLottieProps> = React.memo(
  ({ direction = 'prev', triggerKey = 0, size = 18, className = '' }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const animRef = useRef<AnimationItem | null>(null);
    const isLoadedRef = useRef(false);
    const prevTriggerRef = useRef(triggerKey);

    const FRAME_RESTING = 0;
    const FRAME_PULSE_END = 30;

    useEffect(() => {
      if (!containerRef.current) return;

      const anim = lottie.loadAnimation({
        container: containerRef.current,
        renderer: 'svg',
        loop: false,
        autoplay: false,
        path: '/assets/icons/player/left-arrow.json',
        rendererSettings: {
          preserveAspectRatio: 'xMidYMid meet',
          progressiveLoad: false,
          hideOnTransparent: false,
        },
      });

      animRef.current = anim;

      const handleDOMLoaded = () => {
        isLoadedRef.current = true;
        anim.goToAndStop(FRAME_RESTING, true);
      };

      const handleComplete = () => {
        anim.goToAndStop(FRAME_RESTING, true);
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
    }, []);

    // Play once on click trigger
    useEffect(() => {
      if (!isLoadedRef.current || !animRef.current) return;
      if (triggerKey === 0 || triggerKey === prevTriggerRef.current) return;

      const anim = animRef.current;
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!prefersReducedMotion) {
        anim.playSegments([FRAME_RESTING, FRAME_PULSE_END], true);
      }

      prevTriggerRef.current = triggerKey;
    }, [triggerKey]);

    return (
      <div
        className={`select-none pointer-events-none flex items-center justify-center ${className}`}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          transform: direction === 'next' ? 'rotate(180deg)' : undefined,
        }}
        aria-hidden="true"
      >
        <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      </div>
    );
  }
);
