import React from 'react';
import { Music } from 'lucide-react';

interface SongSuggestionProps {
  onOpenSuggest: () => void;
}

export const SongSuggestion: React.FC<SongSuggestionProps> = ({ onOpenSuggest }) => {
  return (
    <div
      className="mt-2.5 sm:mt-3 flex flex-col items-center text-center select-none pointer-events-auto"
      aria-label="Song suggestion"
    >
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 text-xs">
        <span className="text-[#d8c3ad]/90 font-sans font-medium flex items-center gap-1.5">
          <span>Got a song in mind? 🎵</span>
          <span className="hidden sm:inline text-[#a08e7a]/50">·</span>
          <span className="hidden sm:inline text-[#d8c3ad]/70 text-[11.5px]">
            Tell us what you’d like to hear in the Baithak.
          </span>
        </span>

        <button
          type="button"
          onClick={onOpenSuggest}
          aria-label="Suggest a song for Bachelor Baithak"
          className="group relative inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f59e0b]/15 hover:bg-[#f59e0b]/25 border border-[#f59e0b]/35 hover:border-[#f59e0b]/60 text-[#ffc174] hover:text-white font-mono text-[11px] tracking-wide transition-all duration-200 active:scale-95 hover:scale-[1.02] cursor-pointer backdrop-blur-md shadow-[0_0_12px_rgba(245,158,11,0.15)] focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/60"
        >
          <Music className="w-3 h-3 text-[#f59e0b] group-hover:scale-110 transition-transform flex-shrink-0" />
          <span>Suggest a Song</span>
        </button>
      </div>

      <p className="hidden md:block text-[10.5px] text-[#a08e7a]/70 font-sans mt-1">
        If it fits the Baithak, it might find its way into the playlist. ❤️
      </p>
    </div>
  );
};
