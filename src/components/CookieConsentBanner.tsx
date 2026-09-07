import React, { useState, useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { Link, useRouter } from '../router/Router';

export const CookieConsentBanner: React.FC = () => {
  const { path, navigate } = useRouter();
  const [isVisible, setIsVisible] = useState<boolean>(false);

  useEffect(() => {
    // If user is already on /cookies page, hide banner
    if (path === '/cookies') {
      setIsVisible(false);
      return;
    }

    try {
      const consent = localStorage.getItem('bb_cookie_consent');
      if (!consent) {
        // Delay slightly for natural entrance
        const timer = setTimeout(() => {
          setIsVisible(true);
        }, 800);
        return () => clearTimeout(timer);
      }
    } catch {
      // Storage access blocked
    }
  }, [path]);

  const handleAccept = () => {
    try {
      localStorage.setItem('bb_cookie_consent', 'accepted');
    } catch {
      // Ignore
    }
    setIsVisible(false);
  };

  const handleManage = () => {
    setIsVisible(false);
    navigate('/cookies');
  };

  if (!isVisible) return null;

  return (
    <aside
      aria-label="Cookies and Privacy Notice"
      role="region"
      className="fixed bottom-20 sm:bottom-4 inset-x-3 sm:inset-x-auto sm:right-4 sm:max-w-md z-50 pointer-events-auto"
    >
      <div className="border border-stone-800 bg-[#16120e]/95 backdrop-blur-md p-4 sm:p-4.5 shadow-[0_16px_40px_rgba(0,0,0,0.9)] text-[#eae1da] space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-stone-800/80 pb-2">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-sans font-medium uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Cookies &amp; Privacy</span>
          </div>
          <button
            type="button"
            onClick={() => setIsVisible(false)}
            aria-label="Dismiss notice"
            className="text-stone-400 hover:text-stone-200 transition-colors p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <p className="text-[11.5px] xs:text-xs text-stone-300 font-sans leading-relaxed">
          Bachelor Baithak uses browser local storage to preserve your player volume, track position, and room preferences. We do not use third-party advertising or tracking cookies.
        </p>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={handleManage}
            className="text-xs font-sans text-stone-400 hover:text-amber-300 underline underline-offset-2 transition-colors cursor-pointer"
          >
            Manage Preferences
          </button>

          <button
            type="button"
            onClick={handleAccept}
            className="px-3.5 py-1.5 bg-[#f59e0b] hover:bg-amber-400 text-stone-950 text-xs font-sans font-medium transition-colors cursor-pointer"
          >
            Accept
          </button>
        </div>
      </div>
    </aside>
  );
};

export default CookieConsentBanner;
