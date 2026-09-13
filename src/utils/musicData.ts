import { TRACKS, Track } from '../data/tracks';

export { TRACKS };
export type { Track };

export function getAllTracks(): Track[] {
  return TRACKS;
}

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics
    .replace(/[^a-z0-9]+/g, '-')     // replace non-alphanumeric with -
    .replace(/^-+|-+$/g, '');        // trim leading/trailing -
}

export interface ArtistSummary {
  name: string;
  slug: string;
  songCount: number;
  movies: string[];
  languages: string[];
  representativeCover: string;
  tracks: Track[];
}

export interface MovieSummary {
  title: string;
  slug: string;
  year?: string;
  language?: string;
  songCount: number;
  artists: string[];
  cover: string;
  tracks: Track[];
}

export interface LanguageSummary {
  language: string;
  slug: string;
  songCount: number;
  tracks: Track[];
  topArtists: string[];
}

export interface PlaylistSummary {
  id: string;
  title: string;
  slug: string;
  description: string;
  moodTag: string;
  cover: string;
  tracks: Track[];
  totalDuration: number; // in seconds
}

export interface GenreSummary {
  id: string;
  title: string;
  slug: string;
  description: string;
  cover: string;
  tracks: Track[];
}

// ─── Canonical Song URLs & Slugs ───

export function getTrackLangSlug(track: Track): string {
  return slugify(track.language || 'hindi');
}

export function getTrackMovieSlug(track: Track): string {
  const m = track.movie?.trim() || track.album?.trim() || 'single';
  return slugify(m);
}

export function getTrackSongSlug(track: Track): string {
  return slugify(track.title);
}

export function getCanonicalSongUrl(track: Track): string {
  const lang = getTrackLangSlug(track);
  const movie = getTrackMovieSlug(track);
  const song = getTrackSongSlug(track);
  return `/explore/music/${lang}/${movie}/${song}`;
}

export function getDownloadSongUrl(track: Track): string {
  return `${getCanonicalSongUrl(track)}/download`;
}

export function findTrackByCanonicalParams(
  languageSlug: string,
  movieSlug: string,
  songSlug: string
): Track | undefined {
  const cleanLang = languageSlug.toLowerCase();
  const cleanMovie = movieSlug.toLowerCase();
  const cleanSong = songSlug.toLowerCase();

  // 1. Exact match on all 3 slugs
  const exact = TRACKS.find(
    (t) =>
      getTrackLangSlug(t) === cleanLang &&
      getTrackMovieSlug(t) === cleanMovie &&
      getTrackSongSlug(t) === cleanSong
  );
  if (exact) return exact;

  // 2. Match on song slug + movie slug
  const matchMovieSong = TRACKS.find(
    (t) =>
      getTrackMovieSlug(t) === cleanMovie &&
      getTrackSongSlug(t) === cleanSong
  );
  if (matchMovieSong) return matchMovieSong;

  // 3. Match on song slug + language
  const matchLangSong = TRACKS.find(
    (t) =>
      getTrackLangSlug(t) === cleanLang &&
      getTrackSongSlug(t) === cleanSong
  );
  if (matchLangSong) return matchLangSong;

  // 4. Fallback: match on song slug alone
  return TRACKS.find((t) => getTrackSongSlug(t) === cleanSong);
}

export function findTrackByLegacySlug(slug: string): Track | undefined {
  const clean = slug.toLowerCase();
  return TRACKS.find((t) => {
    if (slugify(t.title) === clean) return true;
    if (slugify(`${t.title}-${t.movie || t.artist}`) === clean) return true;
    return false;
  });
}

// ─── Songs ───

export function getAllSongs(): Track[] {
  return TRACKS;
}

export function getSongBySlug(slug: string): Track | undefined {
  return findTrackByLegacySlug(slug);
}

export function getSongSlug(track: Track): string {
  return slugify(track.title);
}

// ─── Artists ───

export function getAllArtists(): ArtistSummary[] {
  const artistMap = new Map<string, Track[]>();

  TRACKS.forEach((track) => {
    if (!track.artist) return;
    const parts = track.artist.split(/,\s*|\s*&\s*|\s*feat\.\s*|\s*ft\.\s*/i);
    parts.forEach((p) => {
      const clean = p.trim();
      if (clean.length > 1) {
        const existing = artistMap.get(clean) || [];
        existing.push(track);
        artistMap.set(clean, existing);
      }
    });
  });

  const summaries: ArtistSummary[] = [];

  artistMap.forEach((tracks, name) => {
    const movies = Array.from(new Set(tracks.map((t) => t.movie).filter(Boolean))) as string[];
    const languages = Array.from(new Set(tracks.map((t) => t.language).filter(Boolean)));
    const representativeCover = tracks[0].cover || '/assets/room-desktop.webp';

    summaries.push({
      name,
      slug: slugify(name),
      songCount: tracks.length,
      movies,
      languages,
      representativeCover,
      tracks,
    });
  });

  return summaries.sort((a, b) => b.songCount - a.songCount || a.name.localeCompare(b.name));
}

export function getArtistBySlug(slug: string): ArtistSummary | undefined {
  return getAllArtists().find((a) => a.slug === slug);
}

// ─── Movies ───

export function getAllMovies(): MovieSummary[] {
  const movieMap = new Map<string, Track[]>();

  TRACKS.forEach((track) => {
    const movie = track.movie?.trim();
    if (!movie) return;
    const existing = movieMap.get(movie) || [];
    existing.push(track);
    movieMap.set(movie, existing);
  });

  const summaries: MovieSummary[] = [];

  movieMap.forEach((tracks, title) => {
    const artists = Array.from(
      new Set(
        tracks.flatMap((t) =>
          t.artist ? t.artist.split(/,\s*|\s*&\s*/).map((a) => a.trim()) : []
        )
      )
    );
    const year = tracks[0].year;
    const language = tracks[0].language;
    const cover = tracks[0].cover || '/assets/room-desktop.webp';

    summaries.push({
      title,
      slug: slugify(title),
      year,
      language,
      songCount: tracks.length,
      artists,
      cover,
      tracks,
    });
  });

  return summaries.sort((a, b) => b.songCount - a.songCount || a.title.localeCompare(b.title));
}

export function getMovieBySlug(slug: string): MovieSummary | undefined {
  return getAllMovies().find((m) => m.slug === slug);
}

// ─── Languages ───

export function getAllLanguages(): LanguageSummary[] {
  const langMap = new Map<string, Track[]>();

  TRACKS.forEach((track) => {
    const lang = track.language || 'Other';
    const existing = langMap.get(lang) || [];
    existing.push(track);
    langMap.set(lang, existing);
  });

  const summaries: LanguageSummary[] = [];

  langMap.forEach((tracks, language) => {
    const artistCounts = new Map<string, number>();
    tracks.forEach((t) => {
      t.artist?.split(/,\s*|\s*&\s*/).forEach((a) => {
        const c = a.trim();
        if (c) artistCounts.set(c, (artistCounts.get(c) || 0) + 1);
      });
    });

    const topArtists = Array.from(artistCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map((entry) => entry[0]);

    summaries.push({
      language,
      slug: slugify(language),
      songCount: tracks.length,
      tracks,
      topArtists,
    });
  });

  return summaries.sort((a, b) => b.songCount - a.songCount);
}

export function getLanguageBySlug(slug: string): LanguageSummary | undefined {
  return getAllLanguages().find((l) => l.slug === slug);
}

// ─── Curated Playlists ───

export function getCuratedPlaylists(): PlaylistSummary[] {
  const normal = TRACKS.filter((t) => !t.isGaneshPuja);
  const ganesh = TRACKS.filter((t) => !!t.isGaneshPuja);

  const lateNight = normal.filter(
    (t) =>
      t.language === 'Hindi' &&
      (t.rank <= 60 || ['Chaleya', 'Zaalima', 'Apna Bana Le', 'Sajni', 'Kesariya', 'Tum Se'].some((k) => t.title.includes(k)))
  );

  const nostalgic = normal.filter(
    (t) =>
      t.language === 'Hindi' &&
      parseInt(t.year || '2024', 10) <= 2018
  );

  const roadTrip = normal.filter(
    (t) =>
      ['Aaj Ki Raat', 'Illuminati', 'Kurchi Madathapetti', 'Kaavaalaa', 'Tauba Tauba', 'Chuttamalle', 'Rowdy Baby'].some((k) =>
        t.title.includes(k)
      ) || t.rank <= 15
  );

  const southIndian = normal.filter(
    (t) => ['Telugu', 'Tamil', 'Malayalam', 'Kannada'].includes(t.language)
  );

  const odia = normal.filter((t) => t.language === 'Odia');

  const top20 = normal.filter((t) => t.rank <= 20);

  const acoustic = normal.filter(
    (t) =>
      ['Jo Tum Mere Ho', 'Akhiyaan Gulaab', 'Aasa Kooda', 'Gehra Hua', 'Kahani Suno 2.0', 'O Rangrez'].some((k) =>
        t.title.includes(k)
      ) || ['Hindi', 'Tamil'].includes(t.language) && t.version === 'Original'
  ).slice(0, 24);

  const ganeshAartis = ganesh.filter((t) => t.ganeshCategory === 'Aarti & Mantra');
  const ganeshBollywood = ganesh.filter((t) => t.ganeshCategory === 'Bollywood' || t.ganeshCategory === 'Marathi Utsav');

  const rawPlaylists = [
    {
      id: 'late-night-hindi',
      title: 'Late Night Hindi Songs',
      description: 'Listen to Hindi songs selected for late night listening. This playlist includes Hindi songs from the Bachelor Baithak music library.',
      moodTag: 'Late Night',
      tracks: lateNight,
    },
    {
      id: 'nostalgic-hindi',
      title: 'Nostalgic Hindi Songs',
      description: 'Listen to nostalgic Hindi songs and popular 2000s Bollywood melodies from the Bachelor Baithak music library.',
      moodTag: 'Nostalgia',
      tracks: nostalgic,
    },
    {
      id: 'indian-road-trip',
      title: 'Indian Road Trip Songs',
      description: 'Listen to upbeat Indian songs and road trip tracks across Hindi and regional languages from the Bachelor Baithak music library.',
      moodTag: 'Road Trip',
      tracks: roadTrip,
    },
    {
      id: 'south-indian-favourites',
      title: 'South Indian Songs',
      description: 'Listen to popular Telugu, Tamil, Malayalam and Kannada songs from the Bachelor Baithak music library.',
      moodTag: 'South Indian',
      tracks: southIndian,
    },
    {
      id: 'odia-favourites',
      title: 'Odia Songs',
      description: 'Listen to popular Odia songs, film tracks and regional melodies from the Bachelor Baithak music library.',
      moodTag: 'Odia',
      tracks: odia,
    },
    {
      id: 'ganesh-puja-devotional',
      title: 'Ganesh Puja Songs',
      description: 'Listen to devotional Ganesh Puja aartis, Sanskrit stotrams and spiritual songs from the Bachelor Baithak music library.',
      moodTag: 'Devotional',
      tracks: ganesh,
    },
    {
      id: 'top-20-baithak',
      title: 'Top 20 Songs',
      description: 'Listen to 20 popular songs frequently played in the Bachelor Baithak music room.',
      moodTag: 'Popular',
      tracks: top20,
    },
    {
      id: 'breezy-acoustic-chill',
      title: 'Acoustic Chill Songs',
      description: 'Listen to acoustic Indian songs, mellow guitar tracks and relaxed melodies from the Bachelor Baithak music library.',
      moodTag: 'Acoustic',
      tracks: acoustic,
    },
  ];

  return rawPlaylists.map((p) => {
    const totalDuration = p.tracks.reduce((acc, t) => acc + (t.duration || 0), 0);
    const cover = p.tracks[0]?.cover || '/assets/room-desktop.webp';
    return {
      id: p.id,
      title: p.title,
      slug: p.id,
      description: p.description,
      moodTag: p.moodTag,
      cover,
      tracks: p.tracks,
      totalDuration,
    };
  });
}

export function getPlaylistBySlug(slug: string): PlaylistSummary | undefined {
  return getCuratedPlaylists().find((p) => p.slug === slug);
}

// ─── Genres & Moods ───

export function getAllGenres(): GenreSummary[] {
  const normal = TRACKS.filter((t) => !t.isGaneshPuja);
  const ganesh = TRACKS.filter((t) => !!t.isGaneshPuja);

  return [
    {
      id: 'bollywood',
      title: 'Bollywood Songs',
      slug: 'bollywood',
      description: 'Browse Bollywood songs in the Bachelor Baithak music library. Find Hindi film songs and other Bollywood music by song, artist and movie.',
      cover: normal[0]?.cover || '/assets/room-desktop.webp',
      tracks: normal.filter((t) => t.language === 'Hindi' && !t.isGaneshPuja),
    },
    {
      id: 'devotional',
      title: 'Devotional Songs',
      slug: 'devotional',
      description: 'Browse devotional songs available on Bachelor Baithak, including Ganesh Puja and other devotional music.',
      cover: ganesh[0]?.cover || '/assets/room-desktop.webp',
      tracks: ganesh,
    },
    {
      id: 'south-regional',
      title: 'South Indian Songs',
      slug: 'south-regional',
      description: 'Browse Telugu, Tamil, Malayalam and Kannada movie songs in the Bachelor Baithak music library.',
      cover: normal.find((t) => ['Telugu', 'Tamil'].includes(t.language))?.cover || '/assets/room-desktop.webp',
      tracks: normal.filter((t) => ['Telugu', 'Tamil', 'Malayalam', 'Kannada'].includes(t.language)),
    },
    {
      id: 'odia-folk-pop',
      title: 'Odia Songs & Regional Pop',
      slug: 'odia-folk-pop',
      description: 'Browse Odia film songs, modern melodies and regional tracks in the Bachelor Baithak music library.',
      cover: normal.find((t) => t.language === 'Odia')?.cover || '/assets/room-desktop.webp',
      tracks: normal.filter((t) => t.language === 'Odia'),
    },
    {
      id: 'party-dance',
      title: 'Party Songs',
      slug: 'party-dance',
      description: 'Browse high-energy party songs, upbeat dance numbers and celebratory film tracks in the Bachelor Baithak music library.',
      cover: normal.find((t) => t.version === 'Remix' || t.rank <= 5)?.cover || '/assets/room-desktop.webp',
      tracks: normal.filter((t) => t.version === 'Remix' || t.rank <= 15),
    },
  ];
}

export function getGenreBySlug(slug: string): GenreSummary | undefined {
  return getAllGenres().find((g) => g.slug === slug);
}

// ─── Related Songs ───

export function getRelatedSongs(track: Track, limit = 8): Track[] {
  const primaryArtist = track.artist?.split(/,\s*|\s*&/)[0]?.trim();

  const related = TRACKS.filter((t) => {
    if (t.id === track.id) return false;
    // Strict isolation of Ganesh tracks
    if (track.isGaneshPuja && !t.isGaneshPuja) return false;
    if (!track.isGaneshPuja && t.isGaneshPuja) return false;

    // Prioritize same movie, same artist, or same language
    return (
      (track.movie && t.movie === track.movie) ||
      (primaryArtist && t.artist?.includes(primaryArtist)) ||
      t.language === track.language
    );
  });

  return related.slice(0, limit);
}

export function getMoreSongsByArtist(track: Track, limit = 8): Track[] {
  const primaryArtist = track.artist?.split(/,\s*|\s*&/)[0]?.trim().toLowerCase();
  if (!primaryArtist) return [];

  return TRACKS.filter(
    (t) =>
      t.id !== track.id &&
      t.artist &&
      t.artist.toLowerCase().includes(primaryArtist) &&
      (!track.isGaneshPuja || t.isGaneshPuja)
  ).slice(0, limit);
}

export function getMoreSongsFromMovie(track: Track, limit = 8): Track[] {
  const movie = track.movie?.trim().toLowerCase();
  if (!movie) return [];

  return TRACKS.filter(
    (t) =>
      t.id !== track.id &&
      t.movie &&
      t.movie.toLowerCase() === movie
  ).slice(0, limit);
}

export function getMoreSongsInLanguage(track: Track, limit = 8): Track[] {
  return TRACKS.filter(
    (t) =>
      t.id !== track.id &&
      t.language === track.language &&
      (Boolean(track.isGaneshPuja) === Boolean(t.isGaneshPuja))
  ).slice(0, limit);
}

export function getRelatedPlaylistsForSong(track: Track): PlaylistSummary[] {
  const allPlaylists = getCuratedPlaylists();
  return allPlaylists.filter((p) => {
    // If track is in this playlist
    if (p.tracks.some((t) => t.id === track.id)) return true;
    // If devotional track
    if (track.isGaneshPuja && p.id.includes('ganesh')) return true;
    // If matching language
    if (track.language === 'Hindi' && p.id.includes('hindi')) return true;
    if (['Telugu', 'Tamil', 'Malayalam', 'Kannada'].includes(track.language) && p.id.includes('south')) return true;
    if (track.language === 'Odia' && p.id.includes('odia')) return true;
    return false;
  }).slice(0, 3);
}

// ─── Semantic SEO Description Generators ───

export function getSongSeoDescription(track: Track): string {
  const movieDisplayName = track.movie?.trim() || track.album?.trim() || 'Single';
  const hasMovie = movieDisplayName !== 'Single';

  if (track.isGaneshPuja) {
    return `Listen to ${track.title}${hasMovie ? ` from ${movieDisplayName}` : ''}. This ${track.language} devotional song is sung by ${track.artist}.`;
  }

  if (!hasMovie) {
    return `Listen to ${track.title}${track.year ? ` (${track.year})` : ''}. This ${track.language} song is sung by ${track.artist}.`;
  }

  return `Listen to ${track.title} from ${movieDisplayName}${track.year ? ` (${track.year})` : ''}. This ${track.language} song is sung by ${track.artist}.`;
}

export function getArtistSeoDescription(artist: ArtistSummary): string {
  return `Find songs by ${artist.name} in the Bachelor Baithak music library. Browse available ${artist.name} songs and open a song to see its movie, language and other details.`;
}

export function getMovieSeoDescription(movie: MovieSummary): string {
  return `Find songs from ${movie.title}${movie.year ? ` (${movie.year})` : ''} on Bachelor Baithak. Browse the available ${movie.title} songs with singer, language, year and other song details.`;
}

export function getLanguageSeoDescription(lang: LanguageSummary): string {
  const name = lang.language.toLowerCase();
  switch (name) {
    case 'hindi':
      return `Browse Hindi songs in the Bachelor Baithak music library. Find Hindi songs by artist, movie, year and playlist.`;
    case 'odia':
      return `Browse Odia songs in the Bachelor Baithak music library. Find Odia songs by artist, movie, year and playlist.`;
    case 'telugu':
      return `Browse Telugu songs in the Bachelor Baithak music library. Find Telugu songs by artist, movie, year and playlist.`;
    case 'tamil':
      return `Browse Tamil songs in the Bachelor Baithak music library. Find Tamil songs by artist, movie, year and playlist.`;
    case 'malayalam':
      return `Browse Malayalam songs in the Bachelor Baithak music library. Find Malayalam songs by artist, movie, year and playlist.`;
    case 'kannada':
      return `Browse Kannada songs in the Bachelor Baithak music library. Find Kannada songs by artist, movie, year and playlist.`;
    case 'punjabi':
      return `Browse Punjabi songs in the Bachelor Baithak music library. Find Punjabi songs by artist, movie, year and playlist.`;
    case 'marathi':
      return `Browse Marathi songs in the Bachelor Baithak music library. Find Marathi songs by artist, movie, year and playlist.`;
    case 'sanskrit':
      return `Browse Sanskrit devotional songs in the Bachelor Baithak music library. Find songs by artist, title and playlist.`;
    default:
      return `Browse ${lang.language} songs in the Bachelor Baithak music library. Find ${lang.language} songs by artist, movie, year and playlist.`;
  }
}
