import React, { useState, useEffect, useRef } from 'react';
import { Search, Music, Mic2, Film, ListMusic, Languages, Sparkles } from 'lucide-react';
import { Link, useRouter } from '../../router/Router';
import { getSearchSuggestions, SearchSuggestionItem } from '../../utils/searchEngine';

interface SearchAutocompleteProps {
  placeholder?: string;
  initialQuery?: string;
  className?: string;
  autoFocus?: boolean;
  showButton?: boolean;
  onSearchSubmit?: (query: string) => void;
}

export const SearchAutocomplete: React.FC<SearchAutocompleteProps> = ({
  placeholder = 'Search by song, singer (Arijit), movie (Dhurandhar), or year (2024)...',
  initialQuery = '',
  className = '',
  autoFocus = false,
  showButton = true,
  onSearchSubmit,
}) => {
  const { navigate } = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<SearchSuggestionItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Fetch suggestions when query changes
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length > 0) {
      const results = getSearchSuggestions(trimmed, 7);
      setSuggestions(results);
      setIsOpen(results.length > 0);
      setSelectedIndex(-1);
    } else {
      setSuggestions([]);
      setIsOpen(false);
      setSelectedIndex(-1);
    }
  }, [query]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = query.trim();
    setIsOpen(false);

    if (selectedIndex >= 0 && suggestions[selectedIndex]) {
      navigate(suggestions[selectedIndex].url);
      return;
    }

    if (onSearchSubmit) {
      onSearchSubmit(trimmed);
    } else if (trimmed) {
      navigate(`/explore/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/explore/search');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) {
      if (e.key === 'Enter') {
        handleSubmit();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setSelectedIndex(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  const renderIcon = (type: SearchSuggestionItem['type']) => {
    switch (type) {
      case 'artist':
        return <Mic2 className="w-3.5 h-3.5 text-amber-400" />;
      case 'movie':
        return <Film className="w-3.5 h-3.5 text-amber-300" />;
      case 'playlist':
        return <ListMusic className="w-3.5 h-3.5 text-amber-500" />;
      case 'language':
        return <Languages className="w-3.5 h-3.5 text-amber-200" />;
      case 'genre':
        return <Sparkles className="w-3.5 h-3.5 text-amber-400" />;
      case 'song':
      default:
        return <Music className="w-3.5 h-3.5 text-amber-400" />;
    }
  };

  return (
    <div ref={wrapperRef} className={`relative w-full ${className}`}>
      <form onSubmit={handleSubmit} className="relative w-full">
        <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck={false}
          aria-label="Search Bachelor Baithak Music Catalogue"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          className="w-full pl-9 sm:pl-10 pr-12 sm:pr-24 py-2.5 sm:py-3 border border-stone-700 bg-stone-900/90 text-stone-100 text-xs sm:text-sm placeholder:text-stone-500 focus:outline-none focus:border-[#f59e0b] font-sans transition-colors"
        />

        {showButton && (
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1 top-1 bottom-1 px-2.5 sm:px-4 bg-[#f59e0b] text-stone-950 text-xs font-sans font-medium hover:bg-amber-400 active:scale-95 transition-colors cursor-pointer flex items-center justify-center min-w-[36px] sm:min-w-0"
          >
            <Search className="w-3.5 h-3.5 sm:hidden" />
            <span className="hidden sm:inline">Search</span>
          </button>
        )}
      </form>

      {/* Autocomplete Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-full mt-1 z-50 border border-stone-800 bg-[#14100c] shadow-[0_20px_50px_rgba(0,0,0,0.9)] divide-y divide-stone-800/60 max-h-[380px] overflow-y-auto"
        >
          {suggestions.map((item, index) => {
            const isSelected = selectedIndex === index;
            return (
              <Link
                key={item.id}
                href={item.url}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setIsOpen(false);
                }}
                onMouseEnter={() => setSelectedIndex(index)}
                className={`flex items-center gap-3 p-2.5 transition-colors cursor-pointer block ${
                  isSelected ? 'bg-stone-800/80' : 'hover:bg-stone-900/60'
                }`}
              >
                {/* Thumbnail / Icon */}
                <div className="w-8 h-8 border border-stone-800 bg-stone-900 overflow-hidden shrink-0 flex items-center justify-center">
                  {item.cover ? (
                    <img
                      src={item.cover}
                      alt=""
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    renderIcon(item.type)
                  )}
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-sans font-medium text-stone-100 text-xs sm:text-sm truncate">
                      {item.title}
                    </span>
                    <span className="px-1.5 py-0.5 text-[9px] font-sans font-medium tracking-wider uppercase border border-stone-700/60 bg-stone-900 text-stone-400 shrink-0">
                      {item.type}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400 truncate mt-0.5 font-sans">
                    {item.subtitle}
                  </p>
                </div>
              </Link>
            );
          })}

          <div
            onClick={() => handleSubmit()}
            className="p-2 text-center text-xs font-sans text-stone-400 hover:text-amber-300 hover:bg-stone-900/60 cursor-pointer bg-black/40"
          >
            Press <kbd className="px-1 py-0.5 border border-stone-700 font-mono text-[10px] text-stone-300">Enter</kbd> to see all results for &quot;{query}&quot; →
          </div>
        </div>
      )}
    </div>
  );
};
