import React, { useState, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Radio, Search as SearchIcon, Menu, X, ArrowUpRight } from 'lucide-react';
import { Link, useRouter } from '../../router/Router';
import { useAudio } from '../../contexts/AudioPlayerContext';
import { SongSuggestionModal } from '../SongSuggestionModal';
import { AdBanner, NativeAdContainer, AdNetworkScripts } from '../ads';

interface ExploreLayoutProps {
  children: React.ReactNode;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const ExploreLayout: React.FC<ExploreLayoutProps> = ({ children }) => {
  const { path } = useRouter();

  // Ensure document-level scrolling is enabled while Explore is mounted
  useEffect(() => {
    document.documentElement.classList.add('explore-active');
    document.body.classList.add('explore-active');
    document.body.classList.remove('overflow-hidden', 'select-none');

    return () => {
      document.documentElement.classList.remove('explore-active');
      document.body.classList.remove('explore-active');
      document.body.classList.add('overflow-hidden', 'select-none');
    };
  }, []);

  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
    nextTrack,
    prevTrack,
  } = useAudio();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [isSuggestModalOpen, setIsSuggestModalOpen] = useState(false);

  const effectiveVolume = isMuted ? 0 : volume;
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const navLinks = [
    { label: 'Explore', href: '/explore' },
    { label: 'Songs', href: '/explore/songs' },
    { label: 'Artists', href: '/explore/artists' },
    { label: 'Movies', href: '/explore/movies' },
    { label: 'Playlists', href: '/explore/playlists' },
    { label: 'Genres', href: '/explore/genres' },
    { label: 'Languages', href: '/explore/languages' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0a09] text-[#eae1da] font-sans antialiased selection:bg-[#f59e0b]/30 selection:text-[#ffc174]">
      {/* Dynamic Network Scripts (Strictly non-homepage routes) */}
      <AdNetworkScripts />

      {/* ─── Top Header (Boxed & Editorial, Sticky) ─── */}
      <header className="sticky top-0 z-40 bg-[#110e0a]/95 backdrop-blur-md border-b border-stone-800">
        <div className="max-w-7xl xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-4">
          {/* Mobile Header Layout (< md): [☰] [Logo + Bachelor Baithak] [Search] */}
          <div className="flex md:hidden items-center justify-between w-full">
            {/* Left: Hamburger Button (Three-line icon, min 44px touch target) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2 text-stone-300 hover:text-white active:scale-95 border border-stone-800 bg-stone-900/70 transition-all cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5 text-amber-400" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Center: Brand Logo + Title (Links to /) */}
            <Link
              href="/"
              className="flex items-center gap-1.5 xs:gap-2 px-1.5 py-1 focus:outline-none min-w-0 max-w-[calc(100%-104px)] justify-center"
              aria-label="Bachelor Baithak Home"
            >
              <picture className="shrink-0">
                <source srcSet="/assets/bb_initials.webp" type="image/webp" />
                <img
                  src="/assets/bb_initials.png"
                  alt="Bachelor Baithak"
                  className="h-5 xs:h-6 w-auto object-contain"
                  width={32}
                  height={24}
                />
              </picture>
              <span className="font-display uppercase text-xs xs:text-sm font-semibold tracking-[0.14em] xs:tracking-[0.18em] text-[#ffc174] hover:text-amber-300 transition-colors truncate">
                Bachelor Baithak
              </span>
            </Link>

            {/* Right: Search Link (min 44px touch target) */}
            <Link
              href="/explore/search"
              aria-label="Search music catalog"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2 text-stone-300 hover:text-[#ffc174] active:scale-95 border border-stone-800 bg-stone-900/70 transition-all cursor-pointer"
            >
              <SearchIcon className="w-4 h-4" />
            </Link>
          </div>

          {/* Desktop Header Layout (>= md): Full Brand, Navigation & Actions */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <Link href="/" className="group flex items-center gap-2.5" aria-label="Bachelor Baithak Home">
              <picture className="shrink-0">
                <source srcSet="/assets/bb_initials.webp" type="image/webp" />
                <img
                  src="/assets/bb_initials.png"
                  alt="Bachelor Baithak"
                  className="h-7 w-auto object-contain transition-transform group-hover:scale-105"
                  width={37}
                  height={28}
                />
              </picture>
              <span className="font-display uppercase text-sm sm:text-base font-semibold tracking-[0.2em] text-[#ffc174] group-hover:text-amber-400 transition-colors">
                Bachelor Baithak
              </span>
            </Link>
            <span className="text-stone-700">/</span>
            <Link
              href="/explore"
              className="text-[11px] font-sans tracking-wider uppercase px-2 py-0.5 border border-amber-500/30 bg-amber-500/10 text-amber-300 font-medium hover:border-amber-400 transition-colors"
            >
              Explore
            </Link>
          </div>

          {/* Desktop Nav Links (>= md) */}
          <nav className="hidden md:flex items-center gap-1.5 lg:gap-2.5 text-[13px] font-sans font-medium tracking-normal">
            {navLinks.map((link) => {
              const isActive = path === link.href || (link.href !== '/explore' && path.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-2.5 py-1 transition-colors ${
                    isActive
                      ? 'text-[#ffc174] border-b border-[#f59e0b] font-medium'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Action Buttons (>= md) */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {/* Search link */}
            <Link
              href="/explore/search"
              aria-label="Search music catalog"
              className="p-1.5 text-stone-400 hover:text-[#ffc174] border border-stone-800 hover:border-stone-700 bg-stone-900/60 transition-colors"
            >
              <SearchIcon className="w-4 h-4" />
            </Link>

            {/* "Open Baithak" Sacred Homepage Return */}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#f59e0b]/50 bg-[#f59e0b]/15 hover:bg-[#f59e0b]/25 text-[#ffc174] text-xs font-sans font-medium tracking-normal transition-all shadow-[0_0_12px_rgba(245,158,11,0.15)]"
            >
              <Radio className="w-3.5 h-3.5 text-[#f59e0b] animate-pulse" />
              <span>Open Baithak</span>
            </Link>
          </div>
        </div>

        {/* ─── Mobile Navigation Drawer (< md) ─── */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-800 bg-[#16120e] px-4 py-3 space-y-1.5 text-[13px] font-sans animate-in fade-in slide-in-from-top-2 duration-150 shadow-2xl">
            {navLinks.map((link) => {
              const isActive = path === link.href || (link.href !== '/explore' && path.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`min-h-[44px] flex items-center px-3 py-2 border-l-2 transition-colors ${
                    isActive
                      ? 'border-[#f59e0b] text-[#ffc174] bg-[#f59e0b]/10 font-semibold'
                      : 'border-transparent text-stone-300 hover:text-white hover:bg-stone-900/40'
                  }`}
                >
                  <span>{link.label}</span>
                </Link>
              );
            })}

            {/* Dedicated Search Route */}
            <Link
              href="/explore/search"
              onClick={() => setMobileMenuOpen(false)}
              className={`min-h-[44px] flex items-center gap-2 px-3 py-2 border-l-2 transition-colors ${
                path === '/explore/search'
                  ? 'border-[#f59e0b] text-[#ffc174] bg-[#f59e0b]/10 font-semibold'
                  : 'border-transparent text-stone-300 hover:text-white hover:bg-stone-900/40'
              }`}
            >
              <SearchIcon className="w-4 h-4 text-amber-400" />
              <span>Search</span>
            </Link>

            {/* Sacred Homepage Return: "Open Baithak" */}
            <div className="pt-2 border-t border-stone-800/80 mt-2">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] flex items-center justify-between px-3 py-2.5 border border-[#f59e0b]/40 bg-[#f59e0b]/15 text-[#ffc174] hover:bg-[#f59e0b]/25 transition-all font-semibold"
              >
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-[#f59e0b] animate-pulse" />
                  <span>Open Baithak</span>
                </div>
                <span className="text-[10px] text-stone-400 font-normal">Live Room →</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ─── Top Responsive Advertisement Placement (728x90 Desktop / 320x50 Mobile) ─── */}
      <div className="w-full bg-[#0a0806] border-b border-stone-800/60 py-2 sm:py-2.5 px-2 flex justify-center items-center overflow-hidden">
        {/* Desktop Leaderboard: 728x90 */}
        <div className="hidden md:flex justify-center w-full">
          <AdBanner format="728x90" />
        </div>
        {/* Mobile Banner: 320x50 */}
        <div className="flex md:hidden justify-center w-full">
          <AdBanner format="320x50" />
        </div>
      </div>

      {/* ─── Main Content Container (Zero Horizontal Overflow, Safe Bottom Padding) ─── */}
      <main className="flex-1 max-w-7xl xl:max-w-[1440px] w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 pb-36 sm:pb-32 overflow-x-hidden">
        {children}

        {/* ─── Bottom Ad Placements (728x90 Desktop / 300x250 Mobile + Native Container) ─── */}
        <section aria-label="Sponsored Content" className="mt-12 pt-6 border-t border-stone-800/80 space-y-6">
          <div className="flex justify-center items-center w-full overflow-hidden">
            <div className="hidden md:flex justify-center w-full">
              <AdBanner format="728x90" showLabel={true} />
            </div>
            <div className="flex md:hidden justify-center w-full">
              <AdBanner format="300x250" showLabel={true} />
            </div>
          </div>

          <NativeAdContainer showLabel={true} />
        </section>
      </main>

      {/* ─── Sticky Bottom Audio Player Stick (Compact & Touch-Friendly) ─── */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-[#14100c]/98 backdrop-blur-xl border-t border-stone-800 shadow-[0_-10px_30px_rgba(0,0,0,0.85)]">
        {/* Scrubber line */}
        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = (e.clientX - rect.left) / rect.width;
            seek(ratio * (duration || 100));
          }}
          className="relative w-full h-1.5 sm:h-1 bg-stone-800 cursor-pointer group/seek"
          role="slider"
          aria-label="Seek progress"
          aria-valuemin={0}
          aria-valuemax={duration || 100}
          aria-valuenow={Math.round(currentTime)}
        >
          <div
            className="h-full bg-gradient-to-r from-amber-600 to-[#f59e0b] transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="max-w-7xl xl:max-w-[1440px] mx-auto px-2.5 xs:px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-3 text-xs">
          {/* Current track info */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 max-w-[170px] xs:max-w-[210px] sm:max-w-xs md:max-w-sm">
            <div className="w-9 h-9 sm:w-10 sm:h-10 border border-stone-800 bg-stone-900 overflow-hidden shrink-0">
              <img
                src={currentTrack?.cover || '/assets/room-desktop.webp'}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-medium text-stone-100 truncate text-xs sm:text-[13px]">
                {currentTrack?.title || 'Bachelor Baithak'}
              </div>
              <div className="text-[10px] sm:text-[11px] text-stone-400 truncate">
                {currentTrack?.artist || 'Late Night Curated Music'}
                {currentTrack?.movie ? ` • ${currentTrack.movie}` : ''}
              </div>
            </div>
          </div>

          {/* Central Controls (Touch Friendly min 40px) */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={prevTrack}
              aria-label="Previous track"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center p-1.5 text-stone-400 hover:text-white border border-transparent hover:border-stone-700 active:scale-95 transition-all cursor-pointer"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="min-w-[40px] min-h-[40px] w-10 h-10 flex items-center justify-center border border-[#f59e0b] bg-[#f59e0b] hover:bg-amber-400 active:scale-95 text-stone-950 transition-all cursor-pointer shadow-sm"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 ml-0.5 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={nextTrack}
              aria-label="Next track"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center p-1.5 text-stone-400 hover:text-white border border-transparent hover:border-stone-700 active:scale-95 transition-all cursor-pointer"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>

            {/* Time readout */}
            <div className="hidden sm:inline-block font-mono text-[11px] text-stone-500 ml-2">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </div>
          </div>

          {/* Volume & Room Quick Switch (Desktop) */}
          <div className="hidden sm:flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Volume Toggle */}
            <div className="relative flex items-center">
              <button
                type="button"
                onClick={toggleMute}
                onMouseEnter={() => setShowVolumeSlider(true)}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="p-1.5 text-stone-400 hover:text-white"
              >
                {effectiveVolume === 0 || isMuted ? (
                  <VolumeX className="w-4 h-4 text-stone-500" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              {showVolumeSlider && (
                <div
                  onMouseLeave={() => setShowVolumeSlider(false)}
                  className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 p-2 border border-stone-800 bg-stone-900 shadow-xl flex items-center"
                >
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.02"
                    value={effectiveVolume}
                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                    aria-label="Volume"
                    className="w-20 accent-[#f59e0b]"
                  />
                </div>
              )}
            </div>

            {/* Listen in Baithak */}
            <Link
              href="/"
              title="Return to the cozy 1-room visual baithak"
              className="inline-flex items-center gap-1 text-xs font-sans font-medium text-stone-400 hover:text-amber-300 transition-colors border border-stone-800 px-2 py-1"
            >
              <span>Room View</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* ─── Editorial Footer (Mobile Grouped Stack / Desktop Clean Row) ─── */}
      <footer className="border-t border-stone-900 bg-[#090706] text-stone-500 text-xs font-sans pt-8 pb-32 sm:pb-28 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl xl:max-w-[1440px] mx-auto space-y-6">
          {/* Natural Brand Mission Statement with Logo */}
          <div className="pb-5 border-b border-stone-900/80 flex flex-col items-start gap-3">
            <Link href="/" className="inline-flex items-center gap-2.5 group focus:outline-none" aria-label="Bachelor Baithak Home">
              <picture className="shrink-0">
                <source srcSet="/assets/bb_initials.webp" type="image/webp" />
                <img
                  src="/assets/bb_initials.png"
                  alt="Bachelor Baithak"
                  className="h-8 w-auto object-contain transition-transform group-hover:scale-105"
                  width={42}
                  height={32}
                />
              </picture>
              <span className="font-display uppercase text-sm sm:text-base font-semibold tracking-[0.2em] text-[#ffc174] group-hover:text-amber-300 transition-colors">
                Bachelor Baithak
              </span>
            </Link>
            <p className="text-xs text-stone-400 font-sans leading-relaxed max-w-3xl">
              Bachelor Baithak is a cozy Indian music listening and discovery space featuring Hindi songs, regional Indian music, movie soundtracks and curated playlists.
            </p>
          </div>

          {/* Grouped Link Grid (Clean 3-section vertical stack on mobile) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-6 border-b border-stone-900">
            {/* 1. Explore Section */}
            <div className="space-y-2">
              <div className="text-xs font-sans uppercase tracking-wider text-amber-400/90 font-semibold">
                Explore Music
              </div>
              <ul className="space-y-1.5 text-stone-400">
                <li>
                  <Link href="/explore" className="hover:text-amber-300 transition-colors block py-1">
                    Explore Home
                  </Link>
                </li>
                <li>
                  <Link href="/explore/songs" className="hover:text-amber-300 transition-colors block py-1">
                    All Songs
                  </Link>
                </li>
                <li>
                  <Link href="/explore/playlists" className="hover:text-amber-300 transition-colors block py-1">
                    Playlists
                  </Link>
                </li>
              </ul>
            </div>

            {/* 2. Music Section */}
            <div className="space-y-2">
              <div className="text-xs font-sans uppercase tracking-wider text-amber-400/90 font-semibold">
                Artists & Soundtracks
              </div>
              <ul className="space-y-1.5 text-stone-400">
                <li>
                  <Link href="/explore/artists" className="hover:text-amber-300 transition-colors block py-1">
                    Singers & Artists
                  </Link>
                </li>
                <li>
                  <Link href="/explore/movies" className="hover:text-amber-300 transition-colors block py-1">
                    Movies & Soundtracks
                  </Link>
                </li>
                <li>
                  <Link href="/explore/genres" className="hover:text-amber-300 transition-colors block py-1">
                    Genres
                  </Link>
                </li>
                <li>
                  <Link href="/explore/languages" className="hover:text-amber-300 transition-colors block py-1">
                    Languages
                  </Link>
                </li>
              </ul>
            </div>

            {/* 3. Bachelor Baithak Section */}
            <div className="space-y-2">
              <div className="text-xs font-sans uppercase tracking-wider text-amber-400/90 font-semibold">
                Bachelor Baithak
              </div>
              <ul className="space-y-1.5 text-stone-400">
                <li>
                  <Link href="/" className="hover:text-amber-300 transition-colors block py-1">
                    Live Baithak Room
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-amber-300 transition-colors block py-1">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="hover:text-amber-300 transition-colors block py-1">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link href="/explore/search" className="hover:text-amber-300 transition-colors block py-1">
                    Search Songs
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setIsSuggestModalOpen(true)}
                    className="hover:text-amber-300 transition-colors block py-1 text-left cursor-pointer text-xs"
                  >
                    Suggest a Song
                  </button>
                </li>
                <li>
                  <Link href="/cookies" className="hover:text-stone-300 text-stone-500 transition-colors block py-1 text-[11px]">
                    Cookie Preferences
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright & Credit */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-stone-500 text-[11px]">
            <div>
              <span className="text-stone-300 font-semibold">Bachelor Baithak</span> — Indian Music & Late Night Vibes
            </div>
            <div className="text-stone-600">
              © {new Date().getFullYear()} Bachelor Baithak. All rights reserved.
            </div>
          </div>
        </div>
      </footer>

      {/* Suggestion Modal */}
      <SongSuggestionModal
        isOpen={isSuggestModalOpen}
        onClose={() => setIsSuggestModalOpen(false)}
      />
    </div>
  );
};
