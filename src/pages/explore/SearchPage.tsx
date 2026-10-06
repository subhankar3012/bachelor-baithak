import React, { useState, useMemo, useEffect } from 'react';
import { useRouter, Link } from '../../router/Router';
import { smartSearch } from '../../utils/searchEngine';
import { getCanonicalSongUrl } from '../../utils/musicData';
import { SongTable } from '../../components/explore/SongTable';
import { SearchAutocomplete } from '../../components/explore/SearchAutocomplete';
import { setExploreSEO } from '../../utils/seo';
import { Search, Sparkles, ArrowRight, Mic2, Film, ListMusic, Languages, Plus, HelpCircle } from 'lucide-react';
import { SongSuggestionModal } from '../../components/SongSuggestionModal';
import { AdBanner } from '../../components/ads';

export const SearchPage: React.FC = () => {
  const { query: routeQuery, navigate } = useRouter();
  const rawQ = routeQuery.q || '';
  const [activeTab, setActiveTab] = useState<'all' | 'songs' | 'artists' | 'movies' | 'playlists' | 'languages'>('all');
  const [isSuggestModalOpen, setIsSuggestModalOpen] = useState(false);

  const searchResult = useMemo(() => {
    return smartSearch(rawQ);
  }, [rawQ]);

  const {
    query,
    totalResults,
    primaryIntent,
    songs,
    artists,
    movies,
    playlists,
    languages,
    genres,
    didYouMean,
  } = searchResult;

  setExploreSEO({
    title: query ? `Search: "${query}" | Bachelor Baithak` : 'Search Songs | Bachelor Baithak',
    description: query
      ? `Search results for "${query}" across songs, artists, movies, and playlists on Bachelor Baithak.`
      : 'Search the Bachelor Baithak music library by song, artist, movie, album, language, year or track number.',
    canonicalPath: '/explore/search',
    noIndex: Boolean(query),
  });

  // Re-order groups according to primary intent
  const groupOrder = useMemo(() => {
    switch (primaryIntent) {
      case 'artist':
        return ['artists', 'songs', 'movies', 'playlists', 'languages', 'genres'] as const;
      case 'movie':
        return ['movies', 'songs', 'artists', 'playlists', 'languages', 'genres'] as const;
      case 'playlist':
        return ['playlists', 'songs', 'artists', 'movies', 'languages', 'genres'] as const;
      case 'language':
        return ['languages', 'songs', 'artists', 'movies', 'playlists', 'genres'] as const;
      case 'genre':
        return ['genres', 'songs', 'artists', 'movies', 'playlists', 'languages'] as const;
      case 'song':
      default:
        return ['songs', 'artists', 'movies', 'playlists', 'languages', 'genres'] as const;
    }
  }, [primaryIntent]);

  return (
    <div className="space-y-8">
      {/* ─── Breadcrumb ─── */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-sans text-stone-400">
        <Link href="/" className="hover:text-stone-300 transition-colors">Home</Link>
        <span className="text-stone-600">/</span>
        <Link href="/explore" className="hover:text-stone-300 transition-colors">Explore</Link>
        <span className="text-stone-600">/</span>
        <span className="text-stone-300 font-medium">Search</span>
      </nav>

      {/* ─── Search Box with Live Autocomplete ─── */}
      <div className="border border-stone-800 bg-[#14100c] p-4 xs:p-6 sm:p-8 space-y-3">
        <div className="text-[11px] font-sans font-medium uppercase tracking-wider text-amber-400">
          Music Search
        </div>
        <h1 className="font-display text-xl xs:text-2xl sm:text-3xl font-semibold text-stone-100">
          Search Songs
        </h1>
        <p className="text-xs text-stone-400 font-sans max-w-2xl leading-relaxed">
          Search the Bachelor Baithak music library by song, artist, movie, language, or playlist.
        </p>

        <div className="pt-2 w-full max-w-3xl">
          <SearchAutocomplete
            initialQuery={rawQ}
            placeholder="Search by song, singer, movie, language, or year..."
            autoFocus={!rawQ}
            onSearchSubmit={(q) => {
              if (q) {
                navigate(`/explore/search?q=${encodeURIComponent(q)}`);
              } else {
                navigate('/explore/search');
              }
            }}
          />
        </div>
      </div>

      {/* ─── In-Between Ad: Below Search Box ─── */}
      <div className="flex justify-center items-center w-full py-1 overflow-hidden">
        <div className="hidden md:flex justify-center w-full">
          <AdBanner format="728x90" showLabel={true} />
        </div>
        <div className="flex md:hidden justify-center w-full">
          <AdBanner format="300x250" showLabel={true} />
        </div>
      </div>

      {/* ─── Did You Mean Banner ─── */}
      {didYouMean && (
        <div className="border border-amber-500/30 bg-amber-500/10 p-3.5 xs:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="text-xs font-sans">
              <span className="text-stone-400">Did you mean: </span>
              <Link
                href={didYouMean.url}
                className="text-amber-300 font-semibold hover:underline underline-offset-2 ml-1"
              >
                {didYouMean.text}
              </Link>
              <span className="text-stone-500 text-xs ml-2">({didYouMean.type})</span>
            </div>
          </div>
          <Link
            href={didYouMean.url}
            className="min-h-[36px] px-3.5 py-1.5 border border-amber-500/40 text-amber-300 text-xs font-sans font-medium hover:bg-amber-500/20 active:scale-95 transition-all flex items-center justify-center self-stretch sm:self-auto shrink-0"
          >
            Go to {didYouMean.text} →
          </Link>
        </div>
      )}

      {/* ─── Search Results Section ─── */}
      {query ? (
        <div className="space-y-6">
          {/* Results Summary & Filter Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-stone-800 pb-4">
            <div>
              <span className="text-xs font-sans text-stone-400">
                Found <strong className="font-mono text-stone-300 font-semibold">{totalResults}</strong> {totalResults === 1 ? 'result' : 'results'} for &ldquo;
              </span>
              <span className="text-xs font-sans text-amber-300 font-semibold">{query}</span>
              <span className="text-xs font-sans text-stone-400">&rdquo;</span>
            </div>

            {/* Category Tabs (Responsive wrap) */}
            {totalResults > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-sans">
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className={`px-3 py-1.5 border transition-colors cursor-pointer ${
                    activeTab === 'all'
                      ? 'border-[#f59e0b] bg-[#f59e0b]/15 text-[#ffc174] font-semibold'
                      : 'border-stone-800 bg-stone-900/50 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  All ({totalResults})
                </button>
                {songs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('songs')}
                    className={`px-3 py-1.5 border transition-colors cursor-pointer ${
                      activeTab === 'songs'
                        ? 'border-[#f59e0b] bg-[#f59e0b]/15 text-[#ffc174] font-semibold'
                        : 'border-stone-800 bg-stone-900/50 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    Songs ({songs.length})
                  </button>
                )}
                {artists.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('artists')}
                    className={`px-3 py-1.5 border transition-colors cursor-pointer ${
                      activeTab === 'artists'
                        ? 'border-[#f59e0b] bg-[#f59e0b]/15 text-[#ffc174] font-semibold'
                        : 'border-stone-800 bg-stone-900/50 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    Artists ({artists.length})
                  </button>
                )}
                {movies.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('movies')}
                    className={`px-3 py-1.5 border transition-colors cursor-pointer ${
                      activeTab === 'movies'
                        ? 'border-[#f59e0b] bg-[#f59e0b]/15 text-[#ffc174] font-semibold'
                        : 'border-stone-800 bg-stone-900/50 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    Movies ({movies.length})
                  </button>
                )}
                {playlists.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('playlists')}
                    className={`px-3 py-1.5 border transition-colors cursor-pointer ${
                      activeTab === 'playlists'
                        ? 'border-[#f59e0b] bg-[#f59e0b]/15 text-[#ffc174] font-semibold'
                        : 'border-stone-800 bg-stone-900/50 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    Playlists ({playlists.length})
                  </button>
                )}
              </div>
            )}
          </div>

          {/* ─── Zero-Results State with Dedicated Suggestion Flow ─── */}
          {totalResults === 0 ? (
            <div className="border border-stone-800 bg-[#14100c] p-8 sm:p-14 text-center space-y-6">
              <div className="inline-flex items-center justify-center w-12 h-12 border border-amber-500/20 bg-amber-500/5 text-amber-400 mx-auto">
                <Search className="w-5 h-5" />
              </div>

              <div className="space-y-2 max-w-lg mx-auto">
                <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400 font-semibold block">
                  No Results Found
                </span>
                <h2 className="font-display text-xl sm:text-2xl text-stone-100 font-medium tracking-tight">
                  We couldn&apos;t find &ldquo;{query}&rdquo;
                </h2>
                <p className="text-xs sm:text-sm text-stone-400 font-sans leading-relaxed">
                  We couldn&apos;t find any songs, artists, movies, or playlists matching your search.
                </p>
              </div>

              {/* Primary Suggestion CTA */}
              <div className="p-5 sm:p-6 border border-dashed border-amber-500/30 bg-amber-500/[0.03] max-w-md mx-auto space-y-3 text-left">
                <div className="flex items-start gap-3">
                  <Plus className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-stone-200 uppercase tracking-wider font-mono">
                      Know a song we&apos;re missing?
                    </p>
                    <p className="text-xs text-stone-400 font-sans leading-relaxed">
                      Suggest <span className="text-stone-200 font-medium">&ldquo;{query}&rdquo;</span> to Bachelor Baithak and we will add it to the library.
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSuggestModalOpen(true)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#f59e0b] hover:bg-amber-400 text-black font-semibold font-sans text-xs transition-colors shadow-sm cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Suggest &ldquo;{query}&rdquo;</span>
                  </button>
                  <Link
                    href="/faq"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 border border-stone-800 hover:border-stone-700 bg-stone-900/60 text-stone-300 hover:text-white font-sans text-xs transition-colors"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-stone-400" />
                    <span>Search FAQ</span>
                  </Link>
                </div>
              </div>

              {/* Tips for searching */}
              <div className="pt-4 border-t border-stone-800/80 max-w-md mx-auto text-left space-y-2 text-xs font-sans text-stone-400">
                <span className="text-stone-400 uppercase tracking-wider block text-[10px] font-semibold font-mono">Tips for searching:</span>
                <ul className="list-disc pl-5 space-y-1 text-stone-400 text-xs">
                  <li>Check the spelling of your search term</li>
                  <li>Search by singer name (e.g. &ldquo;Arijit Singh&rdquo;, &ldquo;Shreya Ghoshal&rdquo;)</li>
                  <li>Search by movie title (e.g. &ldquo;Rockstar&rdquo;, &ldquo;Dhurandhar&rdquo;)</li>
                  <li>Search by language (e.g. &ldquo;Hindi&rdquo;, &ldquo;Odia&rdquo;, &ldquo;Telugu&rdquo;, &ldquo;Tamil&rdquo;)</li>
                </ul>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/explore/search')}
                  className="px-4 py-2 border border-stone-800 hover:border-stone-700 bg-stone-900/80 text-stone-300 hover:text-white font-sans text-xs transition-colors cursor-pointer"
                >
                  Clear Search
                </button>
                <Link
                  href="/explore/songs"
                  className="px-4 py-2 border border-stone-800 hover:border-stone-700 bg-stone-900/80 text-stone-300 hover:text-white font-sans text-xs transition-colors"
                >
                  Browse All Songs
                </Link>
                <Link
                  href="/explore"
                  className="px-4 py-2 border border-stone-800 hover:border-stone-700 bg-stone-900/80 text-stone-300 hover:text-white font-sans text-xs transition-colors"
                >
                  Explore Home
                </Link>
              </div>
            </div>
          ) : (
            /* ─── Grouped Results (Ranked by Intent) ─── */
            <div className="space-y-10">
              {groupOrder.map((group) => {
                // Render Artists Group
                if (group === 'artists' && (activeTab === 'all' || activeTab === 'artists') && artists.length > 0) {
                  return (
                    <section key="artists" className="space-y-3">
                      <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                        <div className="flex items-center gap-2">
                          <Mic2 className="w-4 h-4 text-amber-400" />
                          <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
                            Artists ({artists.length})
                          </h2>
                        </div>
                        <Link
                          href="/explore/artists"
                          className="text-xs font-sans font-medium text-amber-400/80 hover:text-amber-300 transition-colors"
                        >
                          View All Artists →
                        </Link>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {artists.map((artist) => (
                          <Link
                            key={artist.slug}
                            href={`/explore/artists/${artist.slug}`}
                            className="border border-stone-800 bg-[#14100c] hover:border-stone-700 hover:bg-stone-900/60 p-3.5 flex items-center gap-3.5 transition-all group"
                          >
                            <div className="w-12 h-12 border border-stone-800 bg-stone-900 overflow-hidden shrink-0">
                              <img
                                src={artist.representativeCover}
                                alt={artist.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                loading="lazy"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
                                }}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-medium font-sans text-stone-200 text-sm truncate group-hover:text-[#ffc174] transition-colors">
                                {artist.name}
                              </div>
                              <div className="text-xs font-sans text-stone-400 mt-0.5">
                                <strong className="font-mono text-stone-400 font-normal">{artist.songCount}</strong> {artist.songCount === 1 ? 'song' : 'songs'} in Baithak
                              </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-stone-600 group-hover:text-amber-400 transition-colors shrink-0" />
                          </Link>
                        ))}
                      </div>
                    </section>
                  );
                }

                // Render Movies Group
                if (group === 'movies' && (activeTab === 'all' || activeTab === 'movies') && movies.length > 0) {
                  return (
                    <section key="movies" className="space-y-3">
                      <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                        <div className="flex items-center gap-2">
                          <Film className="w-4 h-4 text-amber-300" />
                          <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
                            Movies ({movies.length})
                          </h2>
                        </div>
                        <Link
                          href="/explore/movies"
                          className="text-xs font-sans font-medium text-amber-400/80 hover:text-amber-300 transition-colors"
                        >
                          View All Movies →
                        </Link>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        {movies.map((m) => (
                          <Link
                            key={m.slug}
                            href={`/explore/movies/${m.slug}`}
                            className="border border-stone-800 bg-[#14100c] hover:border-stone-700 hover:bg-stone-900/60 p-3 transition-all group flex flex-col justify-between"
                          >
                            <div className="aspect-square border border-stone-800 bg-stone-900 overflow-hidden mb-2">
                              <img
                                src={m.cover}
                                alt={m.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                loading="lazy"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src = '/assets/room-desktop.webp';
                                }}
                              />
                            </div>
                            <div>
                              <div className="font-medium font-sans text-stone-200 text-xs truncate group-hover:text-[#ffc174] transition-colors">
                                {m.title}
                              </div>
                              <div className="text-xs font-sans text-stone-400 mt-0.5">
                                <span className="font-mono">{m.songCount}</span> tracks ({m.year || 'OST'})
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </section>
                  );
                }

                // Render Songs Group
                if (group === 'songs' && (activeTab === 'all' || activeTab === 'songs') && songs.length > 0) {
                  return (
                    <section key="songs" className="space-y-3">
                      <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                        <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
                          Songs ({songs.length})
                        </h2>
                        <Link
                          href="/explore/songs"
                          className="text-xs font-sans font-medium text-amber-400/80 hover:text-amber-300 transition-colors"
                        >
                          View All Songs →
                        </Link>
                      </div>
                      <SongTable tracks={songs} contextName={`Search: "${query}"`} />
                    </section>
                  );
                }

                // Render Playlists Group
                if (group === 'playlists' && (activeTab === 'all' || activeTab === 'playlists') && playlists.length > 0) {
                  return (
                    <section key="playlists" className="space-y-3">
                      <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                        <div className="flex items-center gap-2">
                          <ListMusic className="w-4 h-4 text-amber-500" />
                          <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
                            Playlists ({playlists.length})
                          </h2>
                        </div>
                        <Link
                          href="/explore/playlists"
                          className="text-xs font-sans font-medium text-amber-400/80 hover:text-amber-300 transition-colors"
                        >
                          View All Playlists →
                        </Link>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {playlists.map((pl) => (
                          <Link
                            key={pl.slug}
                            href={`/explore/playlists/${pl.slug}`}
                            className="border border-stone-800 bg-[#14100c] hover:border-stone-700 p-4 transition-all flex flex-col justify-between group"
                          >
                            <div>
                              <span className="text-[10px] font-sans font-medium uppercase tracking-wider text-amber-400">
                                {pl.moodTag}
                              </span>
                              <h3 className="font-display text-base font-medium text-stone-100 mt-1 group-hover:text-[#ffc174] transition-colors">
                                {pl.title}
                              </h3>
                              <p className="text-xs font-sans text-stone-400 line-clamp-2 mt-1">
                                {pl.description}
                              </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-stone-800/80 flex items-center justify-between text-xs font-sans text-stone-400">
                              <span><strong className="font-mono text-stone-300 font-normal">{pl.tracks.length}</strong> tracks</span>
                              <span className="text-amber-400 font-medium group-hover:translate-x-0.5 transition-transform">View Playlist →</span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </section>
                  );
                }

                // Render Languages Group
                if (group === 'languages' && (activeTab === 'all' || activeTab === 'languages') && languages.length > 0) {
                  return (
                    <section key="languages" className="space-y-3">
                      <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                        <div className="flex items-center gap-2">
                          <Languages className="w-4 h-4 text-amber-200" />
                          <h2 className="font-display text-lg sm:text-xl font-medium text-stone-100">
                            Languages ({languages.length})
                          </h2>
                        </div>
                        <Link
                          href="/explore/languages"
                          className="text-xs font-sans font-medium text-amber-400/80 hover:text-amber-300 transition-colors"
                        >
                          View All Languages →
                        </Link>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {languages.map((l) => (
                          <Link
                            key={l.slug}
                            href={`/explore/languages/${l.slug}`}
                            className="border border-stone-800 bg-[#14100c] hover:border-stone-700 p-3 transition-all group"
                          >
                            <div className="font-display text-sm text-stone-200 group-hover:text-[#ffc174] transition-colors">
                              {l.language}
                            </div>
                            <div className="text-xs font-sans text-stone-400 mt-1">
                              <span className="font-mono">{l.songCount}</span> {l.songCount === 1 ? 'track' : 'tracks'}
                            </div>
                          </Link>
                        ))}
                      </div>
                    </section>
                  );
                }

                return null;
              })}
            </div>
          )}
        </div>
      ) : (
        /* Default Search Index View */
        <div className="border border-stone-800 bg-[#14100c] p-8 text-center space-y-3">
          <p className="text-stone-400 text-xs font-sans leading-relaxed">
            Search for songs, singers, movies, or playlists in Bachelor Baithak.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <span className="text-xs font-sans text-stone-400">Popular searches:</span>
            {['Arijit Singh', 'Dhurandhar', 'Stree 2', 'Chuttamalle', 'Late Night Hindi', 'Telugu'].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => navigate(`/explore/search?q=${encodeURIComponent(term)}`)}
                className="px-2.5 py-1 border border-stone-800 bg-stone-900 text-stone-300 hover:border-amber-500/50 hover:text-amber-300 text-xs font-sans transition-colors cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Suggestion Modal for Zero-Results and manual trigger */}
      <SongSuggestionModal
        isOpen={isSuggestModalOpen}
        onClose={() => setIsSuggestModalOpen(false)}
      />
    </div>
  );
};
