import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,

  HelpCircle,
  Info,
  Keyboard,
  ListMusic, Minimize2,
  Loader2,
  Lock,
  MessageSquare,
  Music,
  Pause,
  Play,
  RefreshCw,
  Search,
  Send,
  SkipForward,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { Track } from '../../data/tracks';
import { SITE_CONFIG } from '../../config/site';

export type ScreenView =
  | 'now-playing'
  | 'menu'
  | 'playlist'
  | 'search'
  | 'suggest'
  | 'shortcuts';

export const MENU_ITEMS = [
  { id: 'now-playing', label: 'Now playing', icon: Music },
  { id: 'playlist', label: 'Playlist', icon: ListMusic },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'suggest', label: 'Suggest a song', icon: Send },
  { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
  { id:'mini', label:'Mini player', icon:Minimize2 },
  { id: 'chat', label: 'Live chat', icon: MessageSquare },
  { id: 'about', label: 'About', icon: Info },
  { id: 'faq', label: 'FAQ', icon: HelpCircle },
] as const;

interface ClayScreenProps {
  view: ScreenView;
  tracks: Track[];
  currentTrack: Track | null;
  currentTrackIndex: number;
  queuePosition: number;
  totalTracks: number;
  isPlaying: boolean;
  isLoading: boolean;
  isBuffering: boolean;
  playbackError: string | null;
  isOffline: boolean;
  isHoldLocked: boolean;
  isPluggedIn: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  menuCursor: number;
  playlistCursor: number;
  searchCursor: number;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onSetMenuCursor: (idx: number) => void;
  onSetPlaylistCursor: (idx: number) => void;
  onSetSearchCursor: (idx: number) => void;
  onSelectMenuItem: (id: (typeof MENU_ITEMS)[number]['id']) => void;
  onPlaySong: (index: number) => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onRetry: () => void;
  onSeekTo: (time: number) => void;
  onOpenScreen: (view: ScreenView) => void;

  jumpBuffer: string;
  volumeToast: string | null;
  wheelSoundEnabled: boolean;
  onToggleWheelSound: () => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
  suggestInputRef: React.RefObject<HTMLInputElement>;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export const ClayScreen: React.FC<ClayScreenProps> = ({
  view,
  tracks,
  currentTrack,
  currentTrackIndex,
  queuePosition,
  totalTracks,
  isPlaying,
  isLoading,
  isBuffering,
  playbackError,
  isOffline,
  isHoldLocked,
  isPluggedIn,
  currentTime,
  duration,
  volume,
  isMuted,
  menuCursor,
  playlistCursor,
  searchCursor,
  searchQuery,
  onSearchQueryChange,
  onSetMenuCursor,
  onSetPlaylistCursor,
  onSetSearchCursor,
  onSelectMenuItem,
  onPlaySong,
  onTogglePlay,
  onNext,
  onPrevious,
  onRetry,
  onSeekTo,
  onOpenScreen,
  jumpBuffer,
  volumeToast,
  wheelSoundEnabled,
  onToggleWheelSound,
  searchInputRef,
  suggestInputRef,
}) => {
  const [suggestSong, setSuggestSong] = useState('');
  const [suggestArtist, setSuggestArtist] = useState('');
  const [suggestStatus, setSuggestStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [isProgressDragging, setIsProgressDragging] = useState(false);

  const progressRef = useRef<HTMLDivElement>(null);
  const menuListRef = useRef<HTMLDivElement>(null);
  const playlistRef = useRef<HTMLDivElement>(null);
  const searchListRef = useRef<HTMLDivElement>(null);
  const artSwipeRef = useRef<{ x: number; y: number } | null>(null);

  const filteredSearch = useMemo(() => {
    const q = searchQuery.trim().replace(/^#/, '').toLowerCase();
    if (!q) return tracks.map((t, idx) => ({ track: t, idx }));
    return tracks
      .map((t, idx) => ({ track: t, idx }))
      .filter(
        ({ track }) =>
          track.title.toLowerCase().includes(q) ||
          track.artist.toLowerCase().includes(q) ||
          track.movie.toLowerCase().includes(q) ||
          track.language.toLowerCase().includes(q) ||
          String(track.order).padStart(3, '0').includes(q) ||
          String(track.order) === q
      );
  }, [tracks, searchQuery]);

  // Keep highlighted row in view on Menu, Playlist, and Search
  useEffect(() => {
    if (view === 'menu' && menuListRef.current) {
      const el = menuListRef.current.querySelector(`[data-idx="${menuCursor}"]`) as HTMLElement | null;
      if(el && el.parentElement){
        const list=el.parentElement;
        const row=el.offsetTop-list.offsetTop;
        if(row<list.scrollTop || row+el.offsetHeight>list.scrollTop+list.clientHeight)
          list.scrollTop=row-(list.clientHeight-el.offsetHeight)/2;
      }
    }
  }, [view, menuCursor]);

  useEffect(() => {
    if (view === 'playlist' && playlistRef.current) {
      const el = playlistRef.current.querySelector(`[data-idx="${playlistCursor}"]`) as HTMLElement | null;
      if(el && el.parentElement){
        const list=el.parentElement;
        const row=el.offsetTop-list.offsetTop;
        if(row<list.scrollTop || row+el.offsetHeight>list.scrollTop+list.clientHeight)
          list.scrollTop=row-(list.clientHeight-el.offsetHeight)/2;
      }
    }
  }, [view, playlistCursor]);

  useEffect(() => {
    if (view === 'search' && searchListRef.current) {
      const el = searchListRef.current.querySelector(`[data-idx="${searchCursor}"]`) as HTMLElement | null;
      if(el && el.parentElement){
        const list=el.parentElement;
        const row=el.offsetTop-list.offsetTop;
        if(row<list.scrollTop || row+el.offsetHeight>list.scrollTop+list.clientHeight)
          list.scrollTop=row-(list.clientHeight-el.offsetHeight)/2;
      }
    }
  }, [view, searchCursor]);

  const handleSeekPointer = (clientX: number) => {
    if (!progressRef.current || !duration || isHoldLocked) return;
    const rect = progressRef.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeekTo(pct * duration);
  };

  const handleSuggestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(isHoldLocked||suggestStatus==='sending')return;
    const songName = suggestSong.trim();
    if (!songName) {
      setSuggestError('Please enter a song name.');
      setSuggestStatus('failed');
      return;
    }
    setSuggestError(null);
    setSuggestStatus('sending');
    try {

      if (isOffline) {
        throw new Error('You appear to be offline.');
      }
      const response=await fetch('/.netlify/functions/suggest',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({song:songName,artist:suggestArtist.trim()})
      });
      if(!response.ok || !(await response.json()).sent) throw new Error('Could not confirm delivery.');

      setSuggestStatus('sent');
    } catch (err) {
      setSuggestStatus('failed');
      setSuggestError(err instanceof Error ? err.message : 'Could not send right now.');
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const orderLabel = currentTrack ? `#${String(currentTrack.order).padStart(3, '0')}` : '#000';

  return (
    <div
      className="radio-screen relative flex flex-col bg-[#0E2632] text-[#FFF9EE] overflow-hidden rounded-[14px] box-border select-none"
      style={{
        width: '341px',
        height: '245px',
        fontFamily: '"Plus Jakarta Sans Variable", ui-rounded, system-ui, -apple-system, sans-serif',
        boxShadow: 'inset 0 4px 16px rgba(0,0,0,0.85), inset 0 1px 2px rgba(0,0,0,0.9)',
      }}
    >
      {/* Thin glass reflection */}
      <div
        className="pointer-events-none absolute inset-0 z-20 rounded-[14px]"
        style={{
          background:
            'linear-gradient(128deg, rgba(255,235,205,0.08) 0%, rgba(255,235,205,0.015) 34%, transparent 35%, transparent 100%)',
        }}
      />

      {/* Top Status Bar */}
      <div className="relative z-10 flex items-center justify-between px-3 py-1.5 bg-[#081E29]/95 border-b border-[#43636F]/80 text-[14px] font-medium text-[#DAE8EB] shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          {isBuffering || isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#FF8439] shrink-0" />
          ) : isPlaying ? (
            <Play className="w-4 h-4 fill-[#FF8439] text-[#FF8439] shrink-0" />
          ) : (
            <Pause className="w-4 h-4 text-[#A5C5D0] shrink-0" />
          )}
          <span className="truncate font-semibold text-[#FFF9EE]">
            {view === 'now-playing'
              ? 'Now playing'
              : view === 'menu'
              ? 'Menu'
              : view === 'playlist'
              ? 'Playlist'
              : view === 'search'
              ? 'Search'
              : view === 'suggest'
              ? 'Suggest a song'
              : 'Shortcuts'}
          </span>
        </div>

        <div className="flex items-center gap-2 tabular-nums shrink-0">
          {view==='playlist' && <button aria-label="Search playlist" disabled={isHoldLocked} onClick={()=>onOpenScreen('search')}><Search size={19}/></button>}
          {isHoldLocked && (
            <span className="inline-flex items-center gap-0.5 text-[#FF8439]" aria-label="Hold locked">
              <Lock className="w-4 h-4" />
            </span>
          )}
          {isOffline && <WifiOff className="w-4 h-4 text-[#EF6B6B]" aria-label="Offline" />}
          {!isPluggedIn && <span className="text-[9px] font-bold text-[#FF8439]">OUT</span>}
          <span className="inline-flex items-center gap-0.5">
            {isMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4 text-[#A5C5D0]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#FF8439]" />
            )}
            <span>{isMuted ? '0' : Math.round(volume * 100)}</span>
          </span>
        </div>
      </div>

      {/* Offline Bar */}
      {isOffline && (
        <div className="absolute top-9 left-1/2 -translate-x-1/2 whitespace-nowrap z-30 px-3 py-0.5 bg-[#3D1D1A] border-b border-[#6A2D27] text-[13px] text-[#FFB8B0] flex items-center gap-1.5 shrink-0">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Offline — check connection</span>
        </div>
      )}

      {/* Jump-to-song numeric overlay ("Go to 25") */}
      {jumpBuffer && (
        <div className="absolute top-8 right-2.5 z-30 px-2.5 py-1 rounded-md bg-[#FF8439] text-[#0E2632] text-[15px] font-bold tabular-nums shadow-lg">
          Go to {jumpBuffer}
        </div>
      )}

      {/* Volume feedback toast */}
      {volumeToast && (
        <div className="absolute top-8 left-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-full bg-[#193844]/95 border border-[#FF8439]/45 text-[#FFF9EE] text-[13px] font-semibold tabular-nums shadow-lg pointer-events-none">
          {volumeToast}
        </div>
      )}

      {/* View Body */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col">
        {/* ── 1. NOW PLAYING ── */}
        {view === 'now-playing' && (
          <div className="flex-1 min-h-0 flex flex-col justify-between px-4 py-3 gap-1">
            {totalTracks === 0 || !currentTrack ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-1.5 text-[#A5C5D0]">
                <Music className="w-6 h-6 opacity-60" />
                <p className="text-[12px] font-semibold">Empty playlist</p>
                <p className="text-[13px]">Add songs to start listening.</p>
              </div>
            ) : playbackError ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 px-2">
                <AlertCircle className="w-6 h-6 text-[#EF6B6B]" />
                <p className="text-[15px] font-semibold text-[#FFD0C9] leading-snug">
                  {playbackError}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <button
                    type="button"
                    onClick={onRetry}
                    disabled={isHoldLocked}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#FF8439] text-[#0E2632] text-[15px] font-bold hover:bg-[#F5B454] cursor-pointer disabled:opacity-45"
                  >
                    <RefreshCw className="w-3 h-3" /> Retry
                  </button>
                  <button
                    type="button"
                    onClick={onNext}
                    disabled={isHoldLocked}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#2E2118] text-[#FFF9EE] text-[15px] font-semibold hover:bg-[#3A2A1F] cursor-pointer disabled:opacity-45"
                  >
                    <SkipForward className="w-3 h-3" /> Next
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {/* Album Art: tap = play/pause, horizontal swipe = next/previous */}
                  <button
                    type="button"
                    disabled={isHoldLocked}
                    onClick={e=>{if(e.detail===0) onTogglePlay()}}
                    aria-label={isPlaying ? 'Pause song' : 'Play song'}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      artSwipeRef.current = { x: e.clientX, y: e.clientY };
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      const start = artSwipeRef.current;
                      artSwipeRef.current = null;
                      if (!start || isHoldLocked) return;
                      const dx = e.clientX - start.x;
                      if (Math.abs(dx) > 36) {
                        if (dx < 0) onNext();
                        else onPrevious();
                      } else {
                        onTogglePlay();
                      }
                    }}
                    className="relative w-[116px] h-[116px] rounded-[12px] overflow-hidden bg-[#193844] border border-[#43636F] shrink-0 shadow-[0_8px_18px_rgba(0,0,0,0.55)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8439] active:scale-[0.98] transition-transform disabled:opacity-70"
                  >
                    <img
                      src={currentTrack.cover}
                      alt={`${currentTrack.title} album art`}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                    {(isBuffering || isLoading) && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                        <Loader2 className="w-6 h-6 text-[#FF8439] animate-spin" />
                      </div>
                    )}
                  </button>

                  {/* Track Meta */}
                  <div key={currentTrack.id} className="song-meta min-w-0 flex-1 flex flex-col justify-center gap-1">
                    <div className="flex items-center gap-1.5 text-[14px] font-bold text-[#FF8439] tabular-nums">
                      <span>{orderLabel}</span>
                      <span className="text-[#43636F]">•</span>
                      <span className="text-[#A5C5D0] font-semibold">
                        {queuePosition} / {totalTracks}
                      </span>
                    </div>
                    <h2 title={currentTrack.title} className="text-[23px] font-extrabold text-[#FFF6EA] leading-tight truncate">
                      {currentTrack.title}
                    </h2>
                    <p title={currentTrack.artist} className="text-[15px] text-[#DAE8EB] leading-snug truncate">
                      {currentTrack.artist}
                    </p>
                    <p className="text-[14px] text-[#A5C5D0] leading-snug truncate">
                      {currentTrack.movie && currentTrack.movie !== 'Single'
                        ? `${currentTrack.movie}${currentTrack.year ? ` · ${currentTrack.year}` : ''}`
                        : currentTrack.year || currentTrack.language}
                    </p>
                  </div>
                </div>

                {/* Progress Bar & Time */}
                <div className="flex flex-col gap-1 shrink-0">
                  <div
                    onPointerCancel={()=>setIsProgressDragging(false)}
                    ref={progressRef}
                    role="slider"
                    aria-label="Seek progress"
                    aria-valuemin={0}
                    aria-valuemax={Math.floor(duration || currentTrack.duration || 0)}
                    aria-valuenow={Math.floor(currentTime || 0)}
                    tabIndex={isHoldLocked ? -1 : 0}
                    onPointerDown={(e) => {
                      if (isHoldLocked) return;
                      e.stopPropagation();
                      setIsProgressDragging(true);
                      e.currentTarget.setPointerCapture(e.pointerId);
                      handleSeekPointer(e.clientX);
                    }}
                    onPointerMove={(e) => {
                      if (!isProgressDragging) return;
                      e.stopPropagation();
                      handleSeekPointer(e.clientX);
                    }}
                    onPointerUp={(e) => {
                      setIsProgressDragging(false);
                      e.stopPropagation();
                    }}
                    className="relative h-5 flex items-center cursor-pointer group focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF8439] rounded"
                  >
                    <div className="w-full h-1.5 rounded-full bg-[#43636F] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#FF8439] transition-[width] duration-75"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div
                      className="absolute w-3 h-3 rounded-full bg-[#FFF2DC] border-2 border-[#FF8439] shadow -ml-1.5"
                      style={{ left: `${progressPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[14px] text-[#A5C5D0] tabular-nums">
                    <span>{formatTime(currentTime)}</span>
                    <span className="text-[13px] text-[#A5C5D0]">
                      {isHoldLocked
                        ? 'Hold locked'
                        : !isPluggedIn
                        ? 'Unplugged'
                        : isBuffering
                        ? 'Buffering…'
                        : isLoading
                        ? 'Loading…'
                        : currentTrack.language}
                    </span>
                    <span>{formatTime(duration || currentTrack.duration)}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── 2. MENU ── */}
        {view === 'menu' && (
          <div
            ref={menuListRef}
            className="flex-1 min-h-0 overflow-y-auto px-1.5 py-1 flex flex-col justify-between gap-0 [scrollbar-width:thin] [scrollbar-color:#43636F_transparent]"
          >
            {MENU_ITEMS.map((item, i) => {
              const Icon = item.icon;
              const active = i === menuCursor;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-idx={i}
                  disabled={isHoldLocked}
                  onMouseMove={() => onSetMenuCursor(i)}
                  onClick={() => onSelectMenuItem(item.id)}
                  className={`w-full px-2.5 py-[3.5px] rounded-md flex items-center justify-between text-[15px] leading-tight font-semibold transition-colors cursor-pointer disabled:opacity-45 ${
                    active ? 'bg-[#FF8439] text-[#0E2632]' : 'text-[#FFF9EE] hover:bg-[#193844]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-3 h-3 shrink-0" />
                    {item.label}
                  </span>
                  <ChevronRight className="w-3 h-3 opacity-80 shrink-0" />
                </button>
              );
            })}
          </div>
        )}

        {/* ── 3. PLAYLIST ── */}
        {view === 'playlist' && (
          <div
            ref={playlistRef}
            className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#193844] [scrollbar-width:thin] [scrollbar-color:#43636F_transparent]"
          >
            {tracks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-4 text-center text-[#A5C5D0]">
                <p className="text-[15px] font-semibold">Empty playlist</p>
              </div>
            ) : (
              tracks.map((track, idx) => {
                const isSelected = idx === playlistCursor;
                const isCurrent = idx === currentTrackIndex;
                return (
                  <button
                    key={track.id}
                    type="button"
                    data-idx={idx}
                    disabled={isHoldLocked}
                    onMouseMove={() => onSetPlaylistCursor(idx)}
                    onClick={() => {
                      onPlaySong(idx);
                      onOpenScreen('now-playing');
                    }}
                    className={`w-full px-3 py-1.5 text-left flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-45 ${
                      isSelected
                        ? 'bg-[#FF8439] text-[#0E2632]'
                        : isCurrent
                        ? 'bg-[#FF8439]/15 text-[#FFF5E4]'
                        : 'text-[#DAE8EB] hover:bg-[#193844]'
                    }`}
                  >
                    <span
                      className={`text-[13px] w-8 shrink-0 tabular-nums font-bold ${
                        isSelected ? 'text-[#0E2632]' : isCurrent ? 'text-[#FF8439]' : 'text-[#A5C5D0]'
                      }`}
                    >
                      #{String(track.order).padStart(3, '0')}
                    </span>
                    <span className="text-[15px] font-semibold truncate flex-1">{track.title}</span>
                    {isCurrent && (
                      <span
                        aria-label={isPlaying ? 'Currently playing' : 'Current song'}
                        className={`shrink-0 ${isSelected ? 'text-[#0E2632]' : 'text-[#FF8439]'}`}
                      >
                        {isPlaying ? (
                          <Play className="w-3 h-3 fill-current" />
                        ) : (
                          <Pause className="w-3 h-3 fill-current" />
                        )}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* ── 4. SEARCH ── */}
        {view === 'search' && (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="p-2 border-b border-[#43636F] shrink-0">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-[#A5C5D0] absolute left-2.5 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    onSearchQueryChange(e.target.value);
                    onSetSearchCursor(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') return; // let Esc navigate back
                    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter') return;
                    e.stopPropagation();
                  }}
                  placeholder="Title, artist, film or #..."
                  aria-label="Search songs"
                  disabled={isHoldLocked}
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#193844] border border-[#43636F] focus:border-[#FF8439] focus:outline-none text-[15px] text-[#FFF9EE] placeholder-[#A5C5D0] disabled:opacity-50"
                />
              </div>
            </div>

            <div
              ref={searchListRef}
              className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#193844] [scrollbar-width:thin] [scrollbar-color:#43636F_transparent]"
            >
              {filteredSearch.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-3 text-center gap-1.5 text-[#A5C5D0]">
                  <Search className="w-5 h-5 opacity-60" />
                  <p className="text-[15px] font-semibold">No song found</p>
                  <button
                    type="button"
                    disabled={isHoldLocked} onClick={() => {
                      setSuggestSong(searchQuery);
                      onOpenScreen('suggest');
                    }}
                    className="text-[14px] text-[#FF8439] underline cursor-pointer"
                  >
                    Suggest “{searchQuery}”
                  </button>
                </div>
              ) : (
                filteredSearch.map(({ track, idx }, i) => {
                  const active = i === searchCursor;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      data-idx={i}
                      disabled={isHoldLocked}
                      onMouseMove={() => onSetSearchCursor(i)}
                      onClick={() => {
                        onPlaySong(idx);
                        onOpenScreen('now-playing');
                      }}
                      className={`w-full px-3 py-1.5 text-left flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-45 ${
                        active ? 'bg-[#FF8439] text-[#0E2632]' : 'text-[#DAE8EB] hover:bg-[#193844]'
                      }`}
                    >
                      <span
                        className={`text-[13px] w-7 shrink-0 tabular-nums font-bold ${
                          active ? 'text-[#0E2632]' : 'text-[#A5C5D0]'
                        }`}
                      >
                        #{String(track.order).padStart(3, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-semibold truncate">{track.title}</div>
                        <div className={`text-[13px] truncate ${active ? 'text-[#4A2E0F]' : 'text-[#9A846E]'}`}>
                          {track.artist}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ── 5. SUGGEST A SONG ── */}
        {view === 'suggest' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col justify-between gap-2">
            {suggestStatus === 'sent' ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-1.5">
                <CheckCircle2 className="w-6 h-6 text-[#73C991]" />
                <p className="text-[12px] font-bold text-[#FFF4E2]">Suggestion sent!</p>
                <p className="text-[13px] text-[#A5C5D0] leading-snug">
                  “{suggestSong}”{suggestArtist ? ` by ${suggestArtist}` : ''}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    type="button"
                    disabled={isHoldLocked} onClick={() => {
                      setSuggestSong('');
                      setSuggestArtist('');
                      setSuggestStatus('idle');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#193844] text-[#DAE8EB] text-[14px] cursor-pointer"
                  >
                    Another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSuggestSubmit} noValidate className="flex flex-col gap-1.5">
                <input
                  ref={suggestInputRef}
                  type="text"
                  value={suggestSong}
                  onChange={(e) => {
                    setSuggestSong(e.target.value);
                    if (suggestStatus === 'failed') setSuggestStatus('idle');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') return;
                    e.stopPropagation();
                  }}
                  placeholder="Song name *"
                  aria-label="Song name"
                  disabled={isHoldLocked || suggestStatus === 'sending'}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#193844] border border-[#43636F] focus:border-[#FF8439] focus:outline-none text-[15px] text-[#FFF9EE] placeholder-[#A5C5D0]"
                />
                <input
                  type="text"
                  value={suggestArtist}
                  onChange={(e) => setSuggestArtist(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') return;
                    e.stopPropagation();
                  }}
                  placeholder="Artist (optional)"
                  aria-label="Artist optional"
                  disabled={isHoldLocked || suggestStatus === 'sending'}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#193844] border border-[#43636F] focus:border-[#FF8439] focus:outline-none text-[15px] text-[#FFF9EE] placeholder-[#A5C5D0]"
                />
                {suggestStatus === 'failed' && suggestError && (
                  <p className="text-[13px] text-[#FF9B91] font-medium"><span>{suggestError}</span> <a className="underline" href={SITE_CONFIG.songSuggestion.directUrl} target="_blank" rel="noreferrer">Open form</a></p>
                )}
                <button
                  type="submit"
                  disabled={isHoldLocked || suggestStatus === 'sending'}
                  className="mt-0.5 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF8439] hover:bg-[#F5B454] disabled:opacity-50 text-[#0E2632] text-[15px] font-bold transition-colors cursor-pointer"
                >
                  {suggestStatus === 'sending' ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending…
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" /> Send
                    </>
                  )}
                </button>
              </form>
            )}
            <p className="text-[13px] text-[#A5C5D0] text-center leading-tight">
              If it fits the Baithak, it might find its way into the playlist.
            </p>
          </div>
        )}

        {/* ── 6. SHORTCUTS (Read-only + wheel sound toggle) ── */}
        {view === 'shortcuts' && (
          <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2 flex flex-col gap-1.5 [scrollbar-width:thin] [scrollbar-color:#43636F_transparent]">
            <div className="grid grid-cols-1 gap-x-3 gap-y-1 text-[13px] text-[#DAE8EB]">
              {[
                ['Space / K', 'Play / Pause'],
                ['← / →', 'Seek 5s'],
                ['Shift+←/→', 'Prev / Next'],
                ['P / N', 'Prev / Next'],
                ['↑ / ↓', 'Vol / Move'],
                ['Enter', 'Select'],
                ['Esc', 'Back'],
                ['M', 'Mute'],
                ['L', 'Playlist'],
                ['/', 'Search'],
                ['S', 'Suggest'],
                ['I', 'Mini player'],
                ['H', 'Hold lock'],
                ['?', 'Shortcuts'],
                ['25+Enter', 'Go to #25'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-1 border-b border-[#193844] pb-0.5">
                  <span className="px-1 rounded bg-[#2D2118] text-[#FF8439] font-bold tabular-nums">{k}</span>
                  <span className="truncate text-[#BFA890]">{v}</span>
                </div>
              ))}
            </div>
            <button
              type="button"
              disabled={isHoldLocked} onClick={onToggleWheelSound}
              className="mt-0.5 self-start text-[13px] px-2 py-0.5 rounded bg-[#193844] text-[#DAE8EB] hover:text-[#FFF5E4] border border-[#3E2D20] cursor-pointer"
            >
              Wheel click sound: <strong className="text-[#FF8439]">{wheelSoundEnabled ? 'ON' : 'OFF'}</strong>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
