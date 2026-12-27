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
      className="privacy-strip"
    >
      <ShieldCheck size={17} />
      <span>We save playback preferences locally. <button onClick={handleManage}>Manage</button></span>
      <button onClick={handleAccept}>Accept</button>
      <button onClick={() => setIsVisible(false)} aria-label="Dismiss notice"><X size={16} /></button>
    </aside>
  );
};

export default CookieConsentBanner;
