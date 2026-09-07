import React, { useState, useEffect } from 'react';
import { ShieldCheck, Database, Check, RefreshCw } from 'lucide-react';
import { Link } from '../router/Router';
import { updateSeo } from '../utils/seo';

export const CookiePreferencesPage: React.FC = () => {
  const [hasConsented, setHasConsented] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    updateSeo({
      title: 'Cookie Preferences & Privacy | Bachelor Baithak',
      description: 'Manage browser local storage and privacy settings on Bachelor Baithak.',
      path: '/cookies',
      canonicalPath: '/cookies',
      noIndex: true, // Non-landing utility page
    });

    try {
      const consent = localStorage.getItem('bb_cookie_consent');
      if (consent === 'accepted' || consent === 'customized') {
        setHasConsented(true);
      }
    } catch {
      // Storage access restricted
    }
  }, []);

  const handleAcceptAll = () => {
    try {
      localStorage.setItem('bb_cookie_consent', 'accepted');
      setHasConsented(true);
      showToast('All browser preferences and functional storage accepted.');
    } catch {
      showToast('Unable to write to local storage (cookies may be disabled in your browser).');
    }
  };

  const handleSavePreferences = () => {
    try {
      localStorage.setItem('bb_cookie_consent', 'customized');
      setHasConsented(true);
      showToast('Preferences saved successfully.');
    } catch {
      showToast('Unable to save preferences.');
    }
  };

  const handleClearNonEssential = () => {
    try {
      sessionStorage.removeItem('bb_last_featured_spin');
      showToast('Session caches cleared.');
    } catch {
      showToast('Storage clear failed.');
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      {/* ─── Breadcrumbs ─── */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-amber-300 transition-colors">
          Home
        </Link>
        <span className="text-stone-600">/</span>
        <span className="text-amber-400 font-medium">Cookie Preferences</span>
      </nav>

      {/* ─── Header ─── */}
      <div className="border border-stone-800 bg-[#14100c] p-6 xs:p-8 sm:p-10 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 border border-amber-500/30 bg-amber-500/10 text-amber-300 text-[11px] font-sans font-medium uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>Privacy Transparency</span>
          </div>

          <span
            className={`text-xs font-sans px-2.5 py-0.5 border ${
              hasConsented
                ? 'border-emerald-700/60 bg-emerald-950/40 text-emerald-400'
                : 'border-amber-700/60 bg-amber-950/40 text-amber-400'
            }`}
          >
            {hasConsented ? 'Consent Active' : 'Default Functional'}
          </span>
        </div>

        <h1 className="font-display text-2xl xs:text-3xl sm:text-4xl font-medium text-stone-100">
          Cookie &amp; Local Storage Preferences
        </h1>
        <p className="text-stone-400 text-xs sm:text-sm font-sans leading-relaxed max-w-2xl">
          Bachelor Baithak does not run commercial advertising networks, marketing pixels, or third-party behavioral tracking. We only use essential browser storage necessary for uninterrupted audio playback and room state.
        </p>
      </div>

      {/* ─── Storage Breakdown ─── */}
      <div className="space-y-4">
        {/* Category 1: Essential & Functional Player Storage */}
        <div className="border border-stone-800 bg-[#14100c] p-5 xs:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Database className="w-4 h-4 text-amber-400" />
              <h2 className="font-display text-base font-medium text-stone-100">
                1. Functional &amp; Audio Memory (Always Active)
              </h2>
            </div>
            <span className="text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 bg-stone-800 text-stone-300 border border-stone-700">
              Required
            </span>
          </div>

          <p className="text-xs text-stone-400 font-sans leading-relaxed">
            These first-party items allow the music player to function smoothly as you navigate between pages or reload the website.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs font-sans text-stone-300">
            <div className="border border-stone-800/80 bg-stone-900/40 p-3 space-y-1">
              <div className="font-mono text-[11px] text-amber-300 font-medium">Player State</div>
              <div className="text-stone-400 text-[11px]">
                Remembers volume, mute state, active track index, and playback position so your music never resets abruptly.
              </div>
            </div>

            <div className="border border-stone-800/80 bg-stone-900/40 p-3 space-y-1">
              <div className="font-mono text-[11px] text-amber-300 font-medium">bb_presence_id</div>
              <div className="text-stone-400 text-[11px]">
                An anonymous non-PII token so that opening multiple tabs on the same device counts as one listener in the room count.
              </div>
            </div>
          </div>
        </div>

        {/* Category 2: Third-Party & Analytics Disclosure */}
        <div className="border border-stone-800 bg-[#14100c] p-5 xs:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-medium text-stone-100">
              2. Third-Party Advertising &amp; Tracking
            </h2>
            <span className="text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 bg-stone-900 text-emerald-400 border border-emerald-800/60">
              None Used
            </span>
          </div>

          <p className="text-xs text-stone-400 font-sans leading-relaxed">
            Bachelor Baithak is an independent, non-commercial listening project. We do <strong>not</strong> install Google Analytics, Meta/Facebook Pixels, marketing cookies, or tracking beacons. We do not sell or monetize personal data in any way.
          </p>
        </div>

        {/* Category 3: Consent Preference Storage */}
        <div className="border border-stone-800 bg-[#14100c] p-5 xs:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-medium text-stone-100">
              3. Consent Preference Memory
            </h2>
            <span className="text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 bg-stone-800 text-stone-300 border border-stone-700">
              LocalStorage
            </span>
          </div>

          <p className="text-xs text-stone-400 font-sans leading-relaxed">
            Stores a single flag (<code className="font-mono text-amber-300">bb_cookie_consent</code>) in your browser so the bottom consent banner does not appear on every page visit once acknowledged.
          </p>
        </div>
      </div>

      {/* ─── Actions Bar ─── */}
      <div className="border border-stone-800 bg-[#16120e] p-5 xs:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs font-sans text-stone-400 text-center sm:text-left">
          {toastMessage ? (
            <span className="text-emerald-400 flex items-center gap-1.5 justify-center sm:justify-start">
              <Check className="w-3.5 h-3.5" />
              {toastMessage}
            </span>
          ) : (
            <span>Your preference is stored directly in this browser.</span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleClearNonEssential}
            className="px-3.5 py-2 border border-stone-700 text-stone-300 hover:text-white text-xs font-sans transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reset Cache</span>
          </button>
          <button
            type="button"
            onClick={handleSavePreferences}
            className="px-4 py-2 border border-amber-500/50 text-amber-300 hover:bg-amber-500/10 text-xs font-sans font-medium transition-colors cursor-pointer"
          >
            Save Preferences
          </button>
          <button
            type="button"
            onClick={handleAcceptAll}
            className="px-4 py-2 bg-[#f59e0b] hover:bg-amber-400 text-stone-950 text-xs font-sans font-medium transition-colors cursor-pointer"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookiePreferencesPage;
