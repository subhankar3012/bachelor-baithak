import { Track } from '../data/tracks';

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
    .replace(/[\u0300-\u036f]/g, '') // remove diacritics (e.g. Brahmāstra -> Brahmastra)
    .replace(/[^a-z0-9\s]/g, ' ')   // replace punctuation with space
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Compact text (strips spaces and punctuation completely).
 * Essential for acronyms and compound word matching (e.g. K.G.F <-> KGF, A.R. <-> AR).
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

/**
 * Executes a dynamic, tolerant, ranked search across all track fields.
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
      paddedOrder,
      titleCompact,
      artistCompact,
      movieCompact,
      allCompact,
      allTokens,
    } = item;

    // ── 1. Numeric / Track Number & Year Search ──
    if (isNumeric && queryNum !== null) {
      if (track.order === queryNum) {
        // Exact track order match (#042, #1, #10, #205) gets top priority
        score += 2000;
      }
      if (yearNorm === cleanedHash) {
        // Exact year match (e.g. "2025", "2024")
        score += 450;
      }
    }

    // ── 2. Exact Normalized Field Matches ──
    if (queryNorm === titleNorm) score += 1200;
    else if (queryNorm === movieNorm) score += 1000;
    else if (queryNorm === artistNorm) score += 950;

    // ── 3. Compact / Acronym Match (Handles KGF <-> K.G.F, AR Rahman <-> A.R. Rahman, etc.) ──
    if (queryCompact.length >= 2) {
      if (titleCompact === queryCompact) score += 1100;
      else if (movieCompact === queryCompact) score += 950;
      else if (artistCompact === queryCompact) score += 900;
      else if (movieCompact.includes(queryCompact)) score += 650;
      else if (titleCompact.includes(queryCompact)) score += 600;
      else if (artistCompact.includes(queryCompact)) score += 550;
      else if (allCompact.includes(queryCompact)) score += 350;
    }

    // ── 4. Prefix & Substring Matches on Normalized Strings ──
    if (queryNorm.length >= 2) {
      if (titleNorm.startsWith(queryNorm)) score += 700;
      else if (movieNorm.startsWith(queryNorm)) score += 650;
      else if (artistNorm.startsWith(queryNorm)) score += 600;
      else if (titleNorm.includes(queryNorm)) score += 500;
      else if (movieNorm.includes(queryNorm)) score += 450;
      else if (artistNorm.includes(queryNorm)) score += 400;
      else if (albumNorm.includes(queryNorm)) score += 350;
    }

    // ── 5. Token-Based Matching & Typo Tolerance ──
    if (queryTokens.length > 0) {
      let matchedTokensCount = 0;
      let tokenScoreSum = 0;

      for (const qTok of queryTokens) {
        let bestTokenMatch = 0;
        const isPureDigits = /^\d+$/.test(qTok);

        // a. Exact token match or prefix match
        for (const tTok of allTokens) {
          if (tTok === qTok) {
            bestTokenMatch = Math.max(bestTokenMatch, 100);
            break;
          } else if (!isPureDigits && tTok.startsWith(qTok) && qTok.length >= 3) {
            bestTokenMatch = Math.max(bestTokenMatch, 75);
          }
        }

        // b. Typo / Fuzzy tolerance only on non-numeric tokens (allows e.g. lal vs laal)
        if (bestTokenMatch === 0 && !isPureDigits && qTok.length >= 3) {
          const maxAllowedDist = qTok.length >= 7 ? 2 : 1;
          for (const tTok of allTokens) {
            if (Math.abs(tTok.length - qTok.length) <= maxAllowedDist) {
              const dist = levenshtein(qTok, tTok);
              if (dist <= maxAllowedDist) {
                const matchVal = dist === 1 ? 65 : 35;
                bestTokenMatch = Math.max(bestTokenMatch, matchVal);
                if (dist === 1) break;
              }
            }
          }
        }

        if (bestTokenMatch > 0) {
          matchedTokensCount++;
          tokenScoreSum += bestTokenMatch;
        }
      }

      // If all query tokens matched somewhere in the track's metadata
      if (matchedTokensCount === queryTokens.length) {
        score += 250 + tokenScoreSum;
      } else if (queryTokens.length > 1 && matchedTokensCount >= Math.ceil(queryTokens.length * 0.7)) {
        score += 100 + tokenScoreSum;
      }
    }

    // ── 6. Metadata Tags (Language, Version, Year) ──
    if (queryNorm === langNorm) score += 160;
    if (queryNorm === versionNorm) score += 140;
    if (trimmed.toLowerCase() === 'remix' && track.version === 'Remix') score += 200;

    if (score > 0) {
      scored.push({ track, score });
    }
  }

  // Sort by score descending; break ties by canonical track order
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.track.order - b.track.order;
  });

  return scored.map((s) => s.track);
}
