import fs from 'fs';

// Read tracks directly from src/data/tracks.ts
const file = fs.readFileSync('./src/data/tracks.ts', 'utf8');
const jsonStart = file.indexOf('[');
const jsonEnd = file.lastIndexOf(']');
const tracks = eval(file.substring(jsonStart, jsonEnd + 1));

function slugify(text) {
  return (text || '')
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getTrackLangSlug(track) {
  return slugify(track.language || 'other');
}

function getTrackMovieSlug(track) {
  const m = track.movie?.trim() || track.album?.trim() || 'single';
  return slugify(m);
}

function getTrackSongSlug(track) {
  return slugify(track.title);
}

function getCanonicalSongUrl(track) {
  const lang = getTrackLangSlug(track);
  const movie = getTrackMovieSlug(track);
  const song = getTrackSongSlug(track);
  return `/explore/music/${lang}/${movie}/${song}`;
}

const DOMAIN = 'https://bachelorbaithak.netlify.app';
const today = new Date().toISOString().split('T')[0];

let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

function addUrl(loc, priority = '0.7', changefreq = 'weekly') {
  xml += `  <url>\n    <loc>${DOMAIN}${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>\n`;
}

// 1. Homepage
addUrl('', '1.0', 'daily');

// 2. Hubs & Key Editorial Pages
addUrl('/explore', '0.9', 'weekly');
addUrl('/explore/music', '0.9', 'weekly');
addUrl('/explore/songs', '0.9', 'weekly');
addUrl('/explore/artists', '0.8', 'weekly');
addUrl('/explore/movies', '0.8', 'weekly');
addUrl('/explore/playlists', '0.8', 'weekly');
addUrl('/explore/genres', '0.8', 'weekly');
addUrl('/explore/languages', '0.8', 'weekly');
addUrl('/about', '0.8', 'monthly');
addUrl('/faq', '0.8', 'monthly');

// 3. Playlists
const playlistSlugs = [
  'late-night-hindi',
  'nostalgic-hindi',
  'indian-road-trip',
  'south-indian-favourites',
  'odia-favourites',
  'ganesh-puja-devotional',
  'top-20-baithak',
  'breezy-acoustic-chill',
];
playlistSlugs.forEach((slug) => addUrl(`/explore/playlists/${slug}`, '0.7', 'monthly'));

// 4. Genres
const genreSlugs = ['bollywood', 'devotional', 'south-regional', 'odia-folk-pop', 'party-dance'];
genreSlugs.forEach((slug) => addUrl(`/explore/genres/${slug}`, '0.7', 'monthly'));

// 5. Languages
const langSet = new Set();
tracks.forEach((t) => {
  const slug = getTrackLangSlug(t);
  if (slug) langSet.add(slug);
});
Array.from(langSet).sort().forEach((slug) => addUrl(`/explore/languages/${slug}`, '0.7', 'monthly'));

// 6. Artists (distinct primary and contributing artists with >= 2 songs)
const artistMap = new Map();
tracks.forEach((t) => {
  const raw = t.artist || '';
  const parts = raw.split(/,\s*|\s*&/).map((p) => p.trim()).filter(Boolean);
  parts.forEach((p) => {
    const slug = slugify(p);
    if (slug) artistMap.set(slug, (artistMap.get(slug) || 0) + 1);
  });
});
for (const [slug, count] of artistMap.entries()) {
  if (count >= 2) {
    addUrl(`/explore/artists/${slug}`, '0.6', 'monthly');
  }
}

// 7. Movies (soundtracks with >= 1 song)
const movieMap = new Map();
tracks.forEach((t) => {
  if (t.movie) {
    const slug = slugify(t.movie);
    if (slug) movieMap.set(slug, true);
  }
});
for (const slug of movieMap.keys()) {
  addUrl(`/explore/movies/${slug}`, '0.6', 'monthly');
}

// 8. Canonical Song URLs (strictly /explore/music/{lang}/{movie}/{song})
const seenSongUrls = new Set();
tracks.forEach((t) => {
  const url = getCanonicalSongUrl(t);
  if (!seenSongUrls.has(url)) {
    seenSongUrls.add(url);
    addUrl(url, '0.7', 'monthly');
  }
});

xml += `</urlset>\n`;

fs.writeFileSync('./public/sitemap.xml', xml, 'utf-8');
console.log(`[Sitemap] Generated public/sitemap.xml with ${seenSongUrls.size} canonical songs. Total URLs: ${(xml.match(/<url>/g) || []).length}`);
