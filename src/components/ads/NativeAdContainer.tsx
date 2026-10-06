import React, { useEffect, useRef } from 'react';

interface NativeAdContainerProps {
  className?: string;
  showLabel?: boolean;
}

export const NativeAdContainer: React.FC<NativeAdContainerProps> = ({
  className = '',
  showLabel = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Only load if not already injected
    const scriptId = 'native-ad-script-0a176d3b8cf8ca03774ba58bdd806918';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://pl31685651.profitableratecpmnetwork.com/0a176d3b8cf8ca03774ba58bdd806918/invoke.js';
      script.async = true;
      script.setAttribute('data-cfasync', 'false');
      document.body.appendChild(script);
    }

    return () => {
      // If navigating to home, ensure script is cleaned up
      if (window.location.pathname === '/') {
        const s = document.getElementById(scriptId);
        if (s) s.remove();
      }
    };
  }, []);

  return (
    <div
      className={`w-full max-w-full my-6 text-center select-none overflow-hidden ${className}`}
      aria-label="Sponsored Content"
    >
      {showLabel && (
        <div className="text-[9px] sm:text-[10px] tracking-widest uppercase font-mono text-stone-600 mb-2 select-none">
          Sponsored Recommendations
        </div>
      )}
      <div
        id="container-0a176d3b8cf8ca03774ba58bdd806918"
        ref={containerRef}
        className="min-h-[90px] w-full flex justify-center items-center overflow-hidden border border-stone-800/60 bg-stone-900/30 p-2"
      />
    </div>
  );
};
