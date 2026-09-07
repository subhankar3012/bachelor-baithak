import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAudioPlayer } from '../hooks/useAudioPlayer';

export type FloatingMode = 'native' | 'overlay' | null;

interface AudioPlayerContextType extends ReturnType<typeof useAudioPlayer> {
  isFloating: boolean;
  floatingMode: FloatingMode;
  pipWindow: Window | null;
  openFloatingPlayer: () => Promise<void>;
  closeFloatingPlayer: () => void;
  toggleFloatingPlayer: () => void;
  supportsNativePip: boolean;
}

const AudioPlayerContext = createContext<AudioPlayerContextType | null>(null);

// Helper to copy stylesheets from parent document to PiP window
function copyStylesToPipWindow(pipDoc: Document) {
  try {
    // Copy link elements (fonts, external css)
    document.querySelectorAll('link[rel="stylesheet"]').forEach((link) => {
      const clonedLink = link.cloneNode(true) as HTMLLinkElement;
      pipDoc.head.appendChild(clonedLink);
    });

    // Copy style elements (Tailwind, inline styles)
    document.querySelectorAll('style').forEach((style) => {
      const clonedStyle = style.cloneNode(true) as HTMLStyleElement;
      pipDoc.head.appendChild(clonedStyle);
    });

    // Copy CSS rules if accessible
    Array.from(document.styleSheets).forEach((sheet) => {
      try {
        if (sheet.cssRules) {
          const styleEl = pipDoc.createElement('style');
          const rules = Array.from(sheet.cssRules)
            .map((r) => r.cssText)
            .join('\n');
          styleEl.textContent = rules;
          pipDoc.head.appendChild(styleEl);
        }
      } catch {
        // Cross-origin stylesheet security guard
      }
    });
  } catch (err) {
    console.warn('Could not copy all styles to PiP window:', err);
  }
}

export const AudioPlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const audioState = useAudioPlayer();

  const [isFloating, setIsFloating] = useState(false);
  const [floatingMode, setFloatingMode] = useState<FloatingMode>(null);
  const [pipWindow, setPipWindow] = useState<Window | null>(null);

  const pipWindowRef = useRef<Window | null>(null);
  pipWindowRef.current = pipWindow;

  // Check if browser supports W3C Document Picture-in-Picture API
  const supportsNativePip = typeof window !== 'undefined' && 'documentPictureInPicture' in window;

  const closeFloatingPlayer = useCallback(() => {
    if (pipWindowRef.current) {
      try {
        pipWindowRef.current.close();
      } catch {
        // Window already closed
      }
      pipWindowRef.current = null;
      setPipWindow(null);
    }
    setIsFloating(false);
    setFloatingMode(null);
  }, []);

  const openFloatingPlayer = useCallback(async () => {
    // Floating player is supported on all desktop, tablet, and mobile viewports down to 360px
    if (typeof window !== 'undefined' && window.innerWidth < 360) {
      return;
    }

    if (supportsNativePip) {
      try {
        // Request a compact native always-on-top OS window
        // @ts-expect-error - documentPictureInPicture is standard in modern Chromium
        const win = await window.documentPictureInPicture.requestWindow({
          width: 480,
          height: 120,
        });

        copyStylesToPipWindow(win.document);

        win.document.title = 'Bachelor Baithak — Floating Player';
        win.document.body.className = 'm-0 p-0 overflow-hidden bg-[#110e0a] text-[#eae1da] select-none font-sans';

        // Add base styles if stylesheet copy was delayed
        const baseStyle = win.document.createElement('style');
        baseStyle.textContent = `
          * { box-sizing: border-box; }
          body { margin: 0; padding: 0; background: #110e0a; color: #eae1da; font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
          input[type=range] { -webkit-appearance: none; appearance: none; background: transparent; }
          input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; height: 12px; width: 12px; border-radius: 50%; background: #f59e0b; cursor: pointer; }
        `;
        win.document.head.appendChild(baseStyle);

        // Listen for user closing the native OS window
        win.addEventListener('pagehide', () => {
          pipWindowRef.current = null;
          setPipWindow(null);
          setIsFloating(false);
          setFloatingMode(null);
        });

        pipWindowRef.current = win;
        setPipWindow(win);
        setFloatingMode('native');
        setIsFloating(true);
        return;
      } catch (err) {
        console.warn('Native Document PiP unavailable or request rejected, falling back to in-browser floating overlay:', err);
      }
    }

    // Fallback: In-browser floating overlay
    setFloatingMode('overlay');
    setIsFloating(true);
  }, [supportsNativePip]);

  const toggleFloatingPlayer = useCallback(() => {
    if (isFloating) {
      closeFloatingPlayer();
    } else {
      openFloatingPlayer();
    }
  }, [isFloating, closeFloatingPlayer, openFloatingPlayer]);

  // Auto-dock if browser is resized below minimum supported size (< 360px)
  useEffect(() => {
    const handleResize = () => {
      if (typeof window !== 'undefined' && window.innerWidth < 360 && isFloating) {
        closeFloatingPlayer();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isFloating, closeFloatingPlayer]);

  // Clean up PiP window on page unmount
  useEffect(() => {
    return () => {
      if (pipWindowRef.current) {
        try {
          pipWindowRef.current.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const value: AudioPlayerContextType = {
    ...audioState,
    isFloating,
    floatingMode,
    pipWindow,
    openFloatingPlayer,
    closeFloatingPlayer,
    toggleFloatingPlayer,
    supportsNativePip,
  };

  return (
    <AudioPlayerContext.Provider value={value}>
      {children}
    </AudioPlayerContext.Provider>
  );
};

export function useAudio(): AudioPlayerContextType {
  const context = useContext(AudioPlayerContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioPlayerProvider');
  }
  return context;
}
