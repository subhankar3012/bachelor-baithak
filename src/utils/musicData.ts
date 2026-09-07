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
      title: 'Late Night Hindi Playlist',
      description: 'Listen to a curated Hindi music playlist for quiet nights, midnight thoughts, and relaxed late-night listening in the Baithak.',
      moodTag: 'Midnight Calm',
      tracks: lateNight,
    },
    {
      id: 'nostalgic-hindi',
      title: 'Nostalgic Hindi Songs Playlist',
      description: 'Rediscover golden 2000s Bollywood songs, memorable film melodies, and nostalgic Hindi favourites that take you back in time.',
      moodTag: 'Nostalgia',
      tracks: nostalgic,
    },
    {
      id: 'indian-road-trip',
      title: 'Indian Road Trip Songs Playlist',
      description: 'High-energy Indian songs and upbeat movie soundtracks across Hindi and regional languages, made for highway drives and road trips.',
      moodTag: 'High Energy',
      tracks: roadTrip,
    },
    {
      id: 'south-indian-favourites',
      title: 'South Indian Songs & Melodies Playlist',
      description: 'Experience soulful movie songs and energetic tracks across Telugu, Tamil, Malayalam, and Kannada from the Bachelor Baithak collection.',
      moodTag: 'Regional Gems',
      tracks: southIndian,
    },
    {
      id: 'odia-favourites',
      title: 'Odia Songs & Regional Favourites Playlist',
      description: 'Explore melodic Odia songs, acoustic regional pop, and memorable film tracks curated for serene listening.',
      moodTag: 'Odia Melodies',
      tracks: odia,
    },
    {
      id: 'ganesh-puja-devotional',
      title: 'Ganesh Puja & Devotional Songs Playlist',
      description: 'Immerse in sacred Sanskrit stotrams, traditional Ganpati aartis, and festive Marathi devotional hymns for auspicious and spiritual moments.',
      moodTag: 'Devotional & Aarti',
      tracks: ganesh,
    },
    {
      id: 'top-20-baithak',
      title: 'Top 20 Indian Songs in the Baithak',
      description: 'The most popular Indian songs and room favourites currently in heavy rotation throughout the Bachelor Baithak live room.',
      moodTag: 'Most Played',
      tracks: top20,
    },
    {
      id: 'breezy-acoustic-chill',
      title: 'Acoustic Indian Songs & Relaxing Ballads',
      description: 'Soft guitar melodies, gentle vocals, and calming acoustic Indian songs tailored for peaceful work sessions, reading, and evening chai.',
      moodTag: 'Acoustic & Calm',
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
      title: 'Bollywood Songs & Indian Film Music',
      slug: 'bollywood',
      description: 'Iconic Hindi movie soundtracks, romantic playback melodies, and timeless Bollywood songs in Bachelor Baithak.',
      cover: normal[0]?.cover || '/assets/room-desktop.webp',
      tracks: normal.filter((t) => t.language === 'Hindi' && !t.isGaneshPuja),
    },
    {
      id: 'devotional',
      title: 'Devotional & Aarti Songs',
      slug: 'devotional',
      description: 'Sacred Ganesh Puja aartis, Sanskrit stotrams, and spiritual Vedic hymns for quiet devotion and auspicious mornings.',
      cover: ganesh[0]?.cover || '/assets/room-desktop.webp',
      tracks: ganesh,
    },
    {
      id: 'south-regional',
      title: 'South Indian Songs & Music',
      slug: 'south-regional',
      description: 'Soulful movie melodies, energetic cinematic beats, and regional compositions across Telugu, Tamil, Malayalam, and Kannada.',
      cover: normal.find((t) => ['Telugu', 'Tamil'].includes(t.language))?.cover || '/assets/room-desktop.webp',
      tracks: normal.filter((t) => ['Telugu', 'Tamil', 'Malayalam', 'Kannada'].includes(t.language)),
    },
    {
      id: 'odia-folk-pop',
      title: 'Odia Songs & Regional Folk',
      slug: 'odia-folk-pop',
      description: 'Acoustic Odia pop, beloved film songs, and heartfelt regional compositions from Odisha.',
      cover: normal.find((t) => t.language === 'Odia')?.cover || '/assets/room-desktop.webp',
      tracks: normal.filter((t) => t.language === 'Odia'),
    },
    {
      id: 'party-dance',
      title: 'Party & Upbeat Indian Songs',
      slug: 'party-dance',
      description: 'High-energy Indian dance tracks, celebratory film bangers, and road-trip favourites.',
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
  const yearStr = track.year ? ` (${track.year})` : '';

  if (track.isGaneshPuja) {
    return `"${track.title}" is a sacred ${track.language} devotional composition performed by ${track.artist}${hasMovie ? ` from ${movieDisplayName}` : ''}. Featured as part of Bachelor Baithak's spiritual and Ganesh Puja festival music collection.`;
  }

  if (!hasMovie) {
    return `Listen to "${track.title}" by ${track.artist}, an independent ${track.language} release${yearStr}. Enjoy this soulful track and explore more Indian music, acoustic songs, and curated playlists in Bachelor Baithak.`;
  }

  // Deterministic variation based on track order for natural, non-repetitive human copy
  const variant = (track.order || 1) % 4;

  switch (variant) {
    case 0:
      return `Listen to "${track.title}" from ${movieDisplayName}${yearStr}, performed by ${track.artist}. Explore this ${track.language} song alongside Indian film soundtracks and cozy late-night playlists in the Bachelor Baithak collection.`;
    case 1:
      return `Discover "${track.title}", a ${track.language} song by ${track.artist} from the film ${movieDisplayName}${yearStr}. Available to stream and enjoy as part of Bachelor Baithak's handpicked Indian music discovery archive.`;
    case 2:
      return `Enjoy "${track.title}" by ${track.artist} from the soundtrack of ${movieDisplayName}${yearStr}. A memorable ${track.language} track curated for relaxed listening, quiet evenings, and late-night baithak sessions.`;
    case 3:
    default:
      return `"${track.title}" is a ${track.language} soundtrack selection from ${movieDisplayName}${yearStr} sung by ${track.artist}. Stream it in Bachelor Baithak and explore connected artist tracks and movie playlists below.`;
  }
}

export function getArtistSeoDescription(artist: ArtistSummary): string {
  const songCountStr = `${artist.songCount} ${artist.songCount === 1 ? 'song' : 'songs'}`;
  const movieCountStr = artist.movies.length > 0
    ? ` across ${artist.movies.length} ${artist.movies.length === 1 ? 'film soundtrack' : 'film soundtracks and albums'}`
    : '';
  const langStr = artist.languages.length > 0 ? ` in ${artist.languages.join(', ')}` : '';

  return `Explore ${songCountStr} by ${artist.name} available in the Bachelor Baithak music collection${movieCountStr}${langStr}. Discover artist tracks, connected movie albums, and curated late-night playlists.`;
}

export function getMovieSeoDescription(movie: MovieSummary): string {
  const countStr = `${movie.songCount} ${movie.songCount === 1 ? 'track' : 'tracks'}`;
  const yearStr = movie.year ? ` (${movie.year})` : '';
  const langStr = movie.language ? ` in ${movie.language}` : '';
  const artistsStr = movie.artists.length > 0 ? ` featuring voices like ${movie.artists.slice(0, 3).join(', ')}` : '';

  return `Explore the ${countStr} from the ${movie.title}${yearStr} soundtrack available in Bachelor Baithak${langStr}${artistsStr}. Listen to the complete album and discover related movie playlists.`;
}

export function getLanguageSeoDescription(lang: LanguageSummary): string {
  const name = lang.language.toLowerCase();
  switch (name) {
    case 'hindi':
      return `Explore Hindi songs from the Bachelor Baithak collection, including classic Bollywood soundtracks, 2000s nostalgic favourites, romantic playback melodies, and tracks suited to late-night listening.`;
    case 'odia':
      return `Discover Odia songs and regional music in Bachelor Baithak, featuring contemporary Odia film melodies, acoustic regional pop, and nostalgic favourites curated for relaxed listening.`;
    case 'telugu':
      return `Explore Telugu songs and Tollywood movie soundtracks in Bachelor Baithak, featuring energetic compositions, romantic melodies, and memorable playback hits.`;
    case 'tamil':
      return `Listen to Tamil songs and Kollywood soundtrack melodies in Bachelor Baithak, spanning soulful acoustic numbers, romantic film tracks, and evocative musical arrangements.`;
    case 'malayalam':
      return `Experience gentle Malayalam songs and Mollywood melodies in Bachelor Baithak, celebrated for acoustic warmth, poetic lyricism, and peaceful evening listening.`;
    case 'kannada':
      return `Browse melodious Kannada film songs and Sandalwood soundtracks in Bachelor Baithak, crafted for easy listening and quiet baithak moments.`;
    case 'punjabi':
      return `Enjoy vibrant Punjabi songs in the collection, featuring folk-infused melodies, infectious rhythms, and spirited modern vocal performances.`;
    case 'marathi':
      return `Discover Marathi songs celebrating Maharashtra's rich musical tradition, from festive cultural anthems to heartfelt cinematic melodies.`;
    case 'sanskrit':
      return `Listen to sacred Sanskrit devotional songs, Vedic chants, stotrams, and authentic Ganesh Puja aartis crafted for quiet focus, spiritual grounding, and festive devotion.`;
    default:
      return `Browse ${lang.songCount} curated ${lang.language} tracks in the Bachelor Baithak music collection, featuring prominent singers and movie soundtracks.`;
  }
}
