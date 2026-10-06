import React, { useEffect } from 'react';
import { useRouter } from '../../router/Router';

export const AdNetworkScripts: React.FC = () => {
  const { path } = useRouter();

  useEffect(() => {
    // Sacred rule: Never run ad network scripts on homepage ('/')
    if (path === '/') {
      const s1 = document.getElementById('bb-ad-net-1');
      if (s1) s1.remove();
      const s2 = document.getElementById('bb-ad-net-2');
      if (s2) s2.remove();
      return;
    }

    // On non-homepage routes, dynamically inject the 2 ad network scripts
    const script1Id = 'bb-ad-net-1';
    let s1 = document.getElementById(script1Id) as HTMLScriptElement | null;
    if (!s1) {
      s1 = document.createElement('script');
      s1.id = script1Id;
      s1.src = 'https://pl31685650.profitableratecpmnetwork.com/79/4c/c5/794cc5158c29e59c71abec664a679450.js';
      s1.async = true;
      document.body.appendChild(s1);
    }

    const script2Id = 'bb-ad-net-2';
    let s2 = document.getElementById(script2Id) as HTMLScriptElement | null;
    if (!s2) {
      s2 = document.createElement('script');
      s2.id = script2Id;
      s2.src = 'https://pl31685649.profitableratecpmnetwork.com/ad/b5/a6/adb5a6bdf5ddf4eae59173f5b43b3000.js';
      s2.async = true;
      document.body.appendChild(s2);
    }

    return () => {
      // If navigating to home, remove scripts immediately
      if (window.location.pathname === '/') {
        const script1 = document.getElementById(script1Id);
        if (script1) script1.remove();
        const script2 = document.getElementById(script2Id);
        if (script2) script2.remove();
      }
    };
  }, [path]);

  return null;
};
