import { TRACKS, Track } from '../data/tracks';
import {
  getAllArtists,
  getAllMovies,
  getCuratedPlaylists,
  getAllLanguages,
  getAllGenres,
  getCanonicalSongUrl,
  ArtistSummary,
  MovieSummary,
  PlaylistSummary,
  LanguageSummary,
  GenreSummary,
} from './musicData';

export interface SearchSuggestionItem {
  id: string;
  title: string;
  subtitle: string;
  type: 'song' | 'artist' | 'movie' | 'playlist' | 'language' | 'genre';
  url: string;
  cover?: string;
  score: number;
}

export interface SmartSearchResult {
  query: string;
  totalResults: number;
  primaryIntent: 'song' | 'artist' | 'movie' | 'playlist' | 'language' | 'genre' | 'mixed';
  songs: Track[];
  artists: ArtistSummary[];
  movies: MovieSummary[];
  playlists: PlaylistSummary[];
  languages: LanguageSummary[];
  genres: GenreSummary[];
  didYouMean?: {
    text: string;
    type: string;
    url: string;
  };
}

export interface SearchableTrack {
  track: Track;
  globalIndex: number;
  titleNorm: string;
  artistNorm: string;
  movieNorm: string;
  albumNorm: string;
  langNorm: string;
  versionNorm: string;
  yearNorm: string;
  orderStr: string;
  paddedOrder: string;
  titleCompact: string;
  artistCompact: string;
  movieCompact: string;
  allCompact: string;
  titleTokens: string[];
  artistTokens: string[];
  movieTokens: string[];
  allTokens: string[];
}

/**
 * Fast Levenshtein distance with early-exit guards.
 */
export function levenshtein(a: string, b: string): number {
  const an = a ? a.length : 0;
  const bn = b ? b.length : 0;
  if (an === 0) return bn;
  if (bn === 0) return an;
  if (Math.abs(an - bn) > 3) return 99;

  const matrix: number[][] = [];
  for (let i = 0; i <= bn; i++) matrix[i] = [i];
  for (let j = 0; j <= an; j++) matrix[0][j] = j;

  for (let i = 1; i <= bn; i++) {
    for (let j = 1; j <= an; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  return matrix[bn][an];
}

/**
 * Normalize text for search:
 * - Lowercase
 * - Remove diacritics / accents
 * - Replace all punctuation, dots, hyphens, commas with spaces
 * - Collapse multiple spaces to single space
 */
export function normalizeText(str?: string | null): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove diacritics
    .replace(/[^a-z0-9\s]/g, ' ')   // replace punctuation with space
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Compact text (strips spaces and punctuation completely).
 * Essential for acronyms and compound word matching (e.g. K.G.F <-> KGF, Aashiqui 2 <-> aashiqui2).
 */
export function compactText(str?: string | null): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Split normalized text into word tokens.
 */
export function tokenize(str?: string | null): string[] {
  const norm = normalizeText(str);
  return norm ? norm.split(' ').filter((t) => t.length > 0) : [];
}

/**
 * Precomputes search index for tracks to ensure sub-millisecond search performance.
 */
export function createSearchIndex(tracks: Track[]): SearchableTrack[] {
  return tracks.map((track, globalIndex) => {
    const titleNorm = normalizeText(track.title);
    const artistNorm = normalizeText(track.artist);
    const movieNorm = normalizeText(track.movie);
    const albumNorm = normalizeText(track.album);
    const langNorm = normalizeText(track.language);
    const versionNorm = normalizeText(track.version);
    const yearNorm = track.year ? String(track.year).trim() : '';
    const orderStr = String(track.order);
    const paddedOrder = orderStr.padStart(3, '0');

    const titleCompact = compactText(track.title);
    const artistCompact = compactText(track.artist);
    const movieCompact = compactText(track.movie);
    const ganeshTokens = track.isGaneshPuja
      ? ['ganesh', 'ganpati', 'puja', 'bappa', 'morya', 'vinayak', 'vinayagar', 'vighnaharta', ...tokenize(track.ganeshCategory), ...tokenize(track.vibe)]
      : [];
    const allCompact = compactText(
      `${track.title} ${track.artist} ${track.movie || ''} ${track.album || ''} ${track.year || ''} ${track.isGaneshPuja ? 'ganesh ganpati puja bappa morya' : ''}`
    );

    const titleTokens = tokenize(track.title);
    const artistTokens = tokenize(track.artist);
    const movieTokens = tokenize(track.movie);
    const allTokens = [
      ...new Set([
        ...titleTokens,
        ...artistTokens,
        ...movieTokens,
        orderStr,
        paddedOrder,
        ...tokenize(track.album),
        ...tokenize(track.language),
        ...tokenize(track.version),
        ...ganeshTokens,
      ]),
    ];

    return {
      track,
      globalIndex,
      titleNorm,
      artistNorm,
      movieNorm,
      albumNorm,
      langNorm,
      versionNorm,
      yearNorm,
      orderStr,
      paddedOrder,
      titleCompact,
      artistCompact,
      movieCompact,
      allCompact,
      titleTokens,
      artistTokens,
      movieTokens,
      allTokens,
    };
  });
}

// Global cached track index
let cachedSearchIndex: SearchableTrack[] | null = null;
function getCachedSearchIndex(): SearchableTrack[] {
  if (!cachedSearchIndex) {
    cachedSearchIndex = createSearchIndex(TRACKS);
  }
  return cachedSearchIndex;
}

/**
 * Score a single string against a search query with full typo and token tolerance.
 */
function scoreTargetString(
  rawQuery: string,
  target: string
): { score: number; isFuzzy: boolean } {
  const qNorm = normalizeText(rawQuery);
  const qComp = compactText(rawQuery);
  const qToks = tokenize(rawQuery);

  const tNorm = normalizeText(target);
  const tComp = compactText(target);
  const tToks = tokenize(target);

  if (!qNorm || !tNorm) return { score: 0, isFuzzy: false };

  // 1. Exact match
  if (qNorm === tNorm) return { score: 2500, isFuzzy: false };
  // 2. Compact match (e.g. "aashiqui2" <-> "aashiqui 2", "tumhiho" <-> "tum hi ho")
  if (qComp.length >= 3 && qComp === tComp) return { score: 2300, isFuzzy: false };

  let score = 0;
  let isFuzzy = false;

  // 3. Prefix match
  if (tNorm.startsWith(qNorm) && qNorm.length >= 2) score += 1200;
  else if (tComp.startsWith(qComp) && qComp.length >= 2) score += 1100;

  // 4. Substring match
  if (tNorm.includes(qNorm) && qNorm.length >= 2) score += 800;
  else if (tComp.includes(qComp) && qComp.length >= 2) score += 700;

  // 5. Token-based matching & Typo tolerance
  let matchedToks = 0;
  for (const qT of qToks) {
    let bestTokScore = 0;
    for (const tT of tToks) {
      if (qT === tT) {
        bestTokScore = Math.max(bestTokScore, 350);
        break;
      } else if (tT.startsWith(qT) && qT.length >= 3) {
        bestTokScore = Math.max(bestTokScore, 220);
      } else if (qT.length >= 3 && Math.abs(qT.length - tT.length) <= 2) {
        const dist = levenshtein(qT, tT);
        if (dist === 1) {
          // Strong typo match (e.g. arjit vs arijit, dhurandar vs dhurandhar)
          bestTokScore = Math.max(bestTokScore, 260);
          isFuzzy = true;
        } else if (dist === 2 && qT.length >= 6) {
          bestTokScore = Math.max(bestTokScore, 160);
          isFuzzy = true;
        }
      }
    }

    if (bestTokScore > 0) {
      score += bestTokScore;
      matchedToks++;
    }
  }

  // Bonus for all query tokens matching target
  if (qToks.length > 1 && matchedToks === qToks.length) {
    score += 500;
  }

  // 6. Whole string Levenshtein if no token match
  if (score === 0 && qComp.length >= 4 && Math.abs(qComp.length - tComp.length) <= 2) {
    const dist = levenshtein(qComp, tComp);
    if (dist === 1) {
      score += 450;
      isFuzzy = true;
    } else if (dist === 2) {
      score += 300;
      isFuzzy = true;
    }
  }

  return { score, isFuzzy };
}

/**
 * Executes a dynamic, tolerant, ranked search across all tracks.
 */
export function searchTracks(
  searchIndex: SearchableTrack[],
  rawQuery: string,
  categoryFilter?: (track: Track) => boolean
): Track[] {
  const trimmed = rawQuery.trim();
  const candidates = categoryFilter
    ? searchIndex.filter((item) => categoryFilter(item.track))
    : searchIndex;

  if (!trimmed) {
    return candidates.map((item) => item.track);
  }

  const cleanedHash = trimmed.replace(/^#\s*/, '');
  const isNumeric = /^\d+$/.test(cleanedHash);
  const queryNum = isNumeric ? parseInt(cleanedHash, 10) : null;

  const queryNorm = normalizeText(cleanedHash || trimmed);
  const queryCompact = compactText(cleanedHash || trimmed);
  const queryTokens = tokenize(cleanedHash || trimmed);

  const scored: { track: Track; score: number }[] = [];

  for (const item of candidates) {
    let score = 0;
    const {
      track,
      titleNorm,
      artistNorm,
      movieNorm,
      albumNorm,
      langNorm,
      versionNorm,
      yearNorm,
      orderStr,
      titleCompact,
      artistCompact,
      movieCompact,
      allCompact,
      allTokens,
    } = item;

    // 1. Numeric / Track Number & Year Search
    if (isNumeric && queryNum !== null) {
      if (track.order === queryNum) {
        score += 3000;
      }
      if (yearNorm === cleanedHash) {
        score += 650;
      }
    }

    // 2. Exact Title / Movie / Artist matches
    if (queryNorm === titleNorm) score += 2000;
    else if (queryNorm === movieNorm) score += 1500;
    else if (queryNorm === artistNorm) score += 1200;

    // 3. Compact / Acronym Match
    if (queryCompact.length >= 2) {
      if (titleCompact === queryCompact) score += 1800;
      else if (movieCompact === queryCompact) score += 1400;
      else if (artistCompact === queryCompact) score += 1100;
      else if (movieCompact.includes(queryCompact)) score += 650;
      else if (titleCompact.includes(queryCompact)) score += 600;
      else if (artistCompact.includes(queryCompact)) score += 550;
      else if (allCompact.includes(queryCompact)) score += 350;
    }

    // 4. Prefix & Substring Matches
    if (queryNorm.length >= 2) {
      if (titleNorm.startsWith(queryNorm)) score += 800;
      else if (movieNorm.startsWith(queryNorm)) score += 700;
      else if (artistNorm.startsWith(queryNorm)) score += 600;
      else if (titleNorm.includes(queryNorm)) score += 500;
      else if (movieNorm.includes(queryNorm)) score += 450;
      else if (artistNorm.includes(queryNorm)) score += 400;
      else if (albumNorm.includes(queryNorm)) score += 350;
    }

    // 5. Token-Based Matching & Typo Tolerance
    if (queryTokens.length > 0) {
      let matchedTokensCount = 0;
      let tokenScoreSum = 0;

      for (const qTok of queryTokens) {
        let bestTokenMatch = 0;
        const isPureDigits = /^\d+$/.test(qTok);

        for (const tTok of allTokens) {
          if (tTok === qTok) {
            bestTokenMatch = Math.max(bestTokenMatch, 150);
            break;
          } else if (!isPureDigits && tTok.startsWith(qTok) && qTok.length >= 3) {
            bestTokenMatch = Math.max(bestTokenMatch, 100);
          } else if (!isPureDigits && qTok.length >= 3 && Math.abs(tTok.length - qTok.length) <= 2) {
            const dist = levenshtein(qTok, tTok);
            if (dist <= 1) {
              bestTokenMatch = Math.max(bestTokenMatch, 85);
            } else if (dist === 2 && qTok.length >= 6) {
              bestTokenMatch = Math.max(bestTokenMatch, 50);
            }
          }
        }

        if (bestTokenMatch > 0) {
          matchedTokensCount++;
          tokenScoreSum += bestTokenMatch;
        }
      }

      if (matchedTokensCount === queryTokens.length) {
        score += 350 + tokenScoreSum;
      } else if (queryTokens.length > 1 && matchedTokensCount >= Math.ceil(queryTokens.length * 0.7)) {
        score += 150 + tokenScoreSum;
      }
    }

    // 6. Metadata Tags
    if (queryNorm === langNorm) score += 200;
    if (queryNorm === versionNorm) score += 150;
    if (trimmed.toLowerCase() === 'remix' && track.version === 'Remix') score += 250;

    if (score > 0) {
      scored.push({ track, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.track.order - b.track.order;
  });

  return scored.map((s) => s.track);
}

/**
 * Intelligent Global Multi-Entity Search:
 * Dynamically classifies and ranks Songs, Artists, Movies, Playlists, Languages, and Genres.
 */
export function smartSearch(rawQuery: string): SmartSearchResult {
  const query = rawQuery.trim();
  const index = getCachedSearchIndex();

  if (!query) {
    return {
      query: '',
      totalResults: 0,
      primaryIntent: 'song',
      songs: [],
      artists: [],
      movies: [],
      playlists: [],
      languages: [],
      genres: [],
    };
  }

  const allArtists = getAllArtists();
  const allMovies = getAllMovies();
  const allPlaylists = getCuratedPlaylists();
  const allLanguages = getAllLanguages();
  const allGenres = getAllGenres();

  // 1. Score Artists
  const scoredArtists: { artist: ArtistSummary; score: number; isFuzzy: boolean }[] = [];
  for (const a of allArtists) {
    const res = scoreTargetString(query, a.name);
    if (res.score > 0) {
      scoredArtists.push({ artist: a, score: res.score, isFuzzy: res.isFuzzy });
    }
  }
  scoredArtists.sort((a, b) => b.score - a.score);

  // 2. Score Movies
  const scoredMovies: { movie: MovieSummary; score: number; isFuzzy: boolean }[] = [];
  for (const m of allMovies) {
    const res = scoreTargetString(query, m.title);
    if (res.score > 0) {
      scoredMovies.push({ movie: m, score: res.score, isFuzzy: res.isFuzzy });
    }
  }
  scoredMovies.sort((a, b) => b.score - a.score);

  // 3. Score Playlists
  const scoredPlaylists: { playlist: PlaylistSummary; score: number }[] = [];
  for (const p of allPlaylists) {
    const titleRes = scoreTargetString(query, p.title);
    const tagRes = scoreTargetString(query, p.moodTag);
    const maxScore = Math.max(titleRes.score, tagRes.score * 0.8);
    if (maxScore > 0) {
      scoredPlaylists.push({ playlist: p, score: maxScore });
    }
  }
  scoredPlaylists.sort((a, b) => b.score - a.score);

  // 4. Score Languages
  const scoredLanguages: { language: LanguageSummary; score: number }[] = [];
  for (const l of allLanguages) {
    const res = scoreTargetString(query, l.language);
    if (res.score > 0) {
      scoredLanguages.push({ language: l, score: res.score });
    }
  }
  scoredLanguages.sort((a, b) => b.score - a.score);

  // 5. Score Genres
  const scoredGenres: { genre: GenreSummary; score: number }[] = [];
  for (const g of allGenres) {
    const res = scoreTargetString(query, g.title);
    if (res.score > 0) {
      scoredGenres.push({ genre: g, score: res.score });
    }
  }
  scoredGenres.sort((a, b) => b.score - a.score);

  // 6. Score Songs
  const matchedSongs = searchTracks(index, query);

  // Determine Primary Intent
  let primaryIntent: SmartSearchResult['primaryIntent'] = 'song';
  const topArtistScore = scoredArtists[0]?.score || 0;
  const topMovieScore = scoredMovies[0]?.score || 0;
  const topPlaylistScore = scoredPlaylists[0]?.score || 0;
  const topLanguageScore = scoredLanguages[0]?.score || 0;
  const topGenreScore = scoredGenres[0]?.score || 0;

  if (topArtistScore >= 1100 && topArtistScore > topMovieScore) {
    primaryIntent = 'artist';
  } else if (topMovieScore >= 1100 && topMovieScore >= topArtistScore) {
    primaryIntent = 'movie';
  } else if (topPlaylistScore >= 1100) {
    primaryIntent = 'playlist';
  } else if (topLanguageScore >= 1100) {
    primaryIntent = 'language';
  } else if (topGenreScore >= 1100) {
    primaryIntent = 'genre';
  } else if (matchedSongs.length > 0) {
    primaryIntent = 'song';
  } else {
    primaryIntent = 'mixed';
  }

  // Determine "Did You Mean"
  let didYouMean: SmartSearchResult['didYouMean'] = undefined;
  const hasStrongExactMatch =
    topArtistScore >= 2000 ||
    topMovieScore >= 2000 ||
    matchedSongs.some((s) => normalizeText(s.title) === normalizeText(query));

  if (!hasStrongExactMatch) {
    // Check if artist has a strong fuzzy match
    if (scoredArtists[0]?.isFuzzy && scoredArtists[0].score >= 200) {
      didYouMean = {
        text: scoredArtists[0].artist.name,
        type: 'artist',
        url: `/explore/artists/${scoredArtists[0].artist.slug}`,
      };
    } else if (scoredMovies[0]?.isFuzzy && scoredMovies[0].score >= 200) {
      didYouMean = {
        text: scoredMovies[0].movie.title,
        type: 'movie',
        url: `/explore/movies/${scoredMovies[0].movie.slug}`,
      };
    } else if (matchedSongs[0] && normalizeText(matchedSongs[0].title) !== normalizeText(query)) {
      const dist = levenshtein(normalizeText(query), normalizeText(matchedSongs[0].title));
      if (dist <= 2) {
        didYouMean = {
          text: matchedSongs[0].title,
          type: 'song',
          url: getCanonicalSongUrl(matchedSongs[0]),
        };
      }
    }
  }

  const songs = matchedSongs;
  const artists = scoredArtists.map((a) => a.artist);
  const movies = scoredMovies.map((m) => m.movie);
  const playlists = scoredPlaylists.map((p) => p.playlist);
  const languages = scoredLanguages.map((l) => l.language);
  const genres = scoredGenres.map((g) => g.genre);

  const totalResults =
    songs.length +
    artists.length +
    movies.length +
    playlists.length +
    languages.length +
    genres.length;

  return {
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
  };
}

/**
 * Autocomplete / live suggestions while typing in search inputs.
 * Returns up to `limit` ranked suggestions across entity types with direct canonical links.
 */
export function getSearchSuggestions(rawQuery: string, limit = 8): SearchSuggestionItem[] {
  const query = rawQuery.trim();
  if (!query || query.length < 1) return [];

  const res = smartSearch(query);
  const items: SearchSuggestionItem[] = [];

  // 1. If artist is top intent, place artist first
  if (res.primaryIntent === 'artist' && res.artists.length > 0) {
    const top = res.artists[0];
    items.push({
      id: `artist-${top.slug}`,
      title: top.name,
      subtitle: `Artist • ${top.songCount} ${top.songCount === 1 ? 'song' : 'songs'} in Baithak`,
      type: 'artist',
      url: `/explore/artists/${top.slug}`,
      cover: top.representativeCover,
      score: 3000,
    });
  }

  // 2. If movie is top intent, place movie first
  if (res.primaryIntent === 'movie' && res.movies.length > 0) {
    const top = res.movies[0];
    items.push({
      id: `movie-${top.slug}`,
      title: top.title,
      subtitle: `Soundtrack (${top.year || 'OST'}) • ${top.songCount} tracks`,
      type: 'movie',
      url: `/explore/movies/${top.slug}`,
      cover: top.cover,
      score: 3000,
    });
  }

  // 3. If playlist is top intent, place playlist first
  if (res.primaryIntent === 'playlist' && res.playlists.length > 0) {
    const top = res.playlists[0];
    items.push({
      id: `playlist-${top.slug}`,
      title: top.title,
      subtitle: `Playlist • ${top.moodTag} • ${top.tracks.length} songs`,
      type: 'playlist',
      url: `/explore/playlists/${top.slug}`,
      cover: top.cover,
      score: 3000,
    });
  }

  // 4. If language is top intent, place language first
  if (res.primaryIntent === 'language' && res.languages.length > 0) {
    const top = res.languages[0];
    items.push({
      id: `language-${top.slug}`,
      title: `${top.language} Music`,
      subtitle: `Language • ${top.songCount} songs`,
      type: 'language',
      url: `/explore/languages/${top.slug}`,
      score: 3000,
    });
  }

  // 5. Add matching songs
  for (const track of res.songs.slice(0, 5)) {
    items.push({
      id: `song-${track.id}`,
      title: track.title,
      subtitle: `${track.artist} • ${track.movie || track.album || track.language}`,
      type: 'song',
      url: getCanonicalSongUrl(track),
      cover: track.cover,
      score: 2000,
    });
  }

  // 6. Add other matching artists
  for (const artist of res.artists.slice(0, 3)) {
    if (!items.some((i) => i.id === `artist-${artist.slug}`)) {
      items.push({
        id: `artist-${artist.slug}`,
        title: artist.name,
        subtitle: `Artist • ${artist.songCount} ${artist.songCount === 1 ? 'song' : 'songs'}`,
        type: 'artist',
        url: `/explore/artists/${artist.slug}`,
        cover: artist.representativeCover,
        score: 1500,
      });
    }
  }

  // 7. Add other matching movies
  for (const movie of res.movies.slice(0, 3)) {
    if (!items.some((i) => i.id === `movie-${movie.slug}`)) {
      items.push({
        id: `movie-${movie.slug}`,
        title: movie.title,
        subtitle: `Soundtrack • ${movie.songCount} tracks`,
        type: 'movie',
        url: `/explore/movies/${movie.slug}`,
        cover: movie.cover,
        score: 1400,
      });
    }
  }

  // 8. Add other playlists
  for (const playlist of res.playlists.slice(0, 2)) {
    if (!items.some((i) => i.id === `playlist-${playlist.slug}`)) {
      items.push({
        id: `playlist-${playlist.slug}`,
        title: playlist.title,
        subtitle: `Playlist • ${playlist.moodTag}`,
        type: 'playlist',
        url: `/explore/playlists/${playlist.slug}`,
        cover: playlist.cover,
        score: 1300,
      });
    }
  }

  return items.slice(0, limit);
}
