import discoveryPaths from '../data/discoveryPaths.json';
export interface SeoConfig {
  title: string;
  description: string;
  path?: string;
  canonicalPath?: string;
  noIndex?: boolean;
  image?: string;
  type?: 'website' | 'music.song' | 'music.playlist';
  schema?: Record<string, unknown> | Array<Record<string, unknown>>;
}

const BASE_URL = 'https://bachelorbaithak.netlify.app';
const DEFAULT_IMAGE = `${BASE_URL}/og-image.jpg`;

export function setExploreSEO(config: {
  title: string;
  description: string;
  canonicalPath?: string;
  noIndex?: boolean;
  image?: string;
  type?: 'website' | 'music.song' | 'music.playlist';
  schema?: Record<string, unknown> | Array<Record<string, unknown>>;
}) {
  updateSeo({
    title: config.title,
    description: config.description,
    path: config.canonicalPath,
    canonicalPath: config.canonicalPath,
    noIndex: config.noIndex,
    image: config.image,
    type: config.type,
    schema: config.schema,
  });
}

export function updateSeo(config: SeoConfig) {
  if (typeof document === 'undefined') return;

  // 1. Document Title
  document.title = config.title;

  // 2. Canonical URL (prioritize canonicalPath override if specified)
  const rawPath = config.canonicalPath || config.path;
  const alias = rawPath && discoveryPaths[rawPath.replace(/\/$/,'') as keyof typeof discoveryPaths];
  const targetPath = alias || (rawPath && ['/about','/faq'].includes(rawPath) ? rawPath+'/' : rawPath);
  const canonicalUrl = targetPath
    ? (targetPath.startsWith('http') ? targetPath : `${BASE_URL}${targetPath.startsWith('/') ? targetPath : `/${targetPath}`}`)
    : BASE_URL;

  let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.rel = 'canonical';
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.href = canonicalUrl;

  // 3. Robots Meta Tag (noindex if requested)
  if (config.noIndex) {
    updateMeta('name', 'robots', 'noindex, nofollow');
  } else {
    updateMeta('name', 'robots', 'index, follow, max-image-preview:large');
  }

  // 4. Meta Description
  updateMeta('name', 'description', config.description);

  // 5. Open Graph Tags
  updateMeta('property', 'og:title', config.path==='/'?'Bachelor Baithak: Hindi songs, baithak style':config.title);
  updateMeta('property', 'og:description', config.path==='/'?'A cosy online music player for Hindi songs.':config.description);
  updateMeta('property', 'og:url', canonicalUrl);
  updateMeta('property', 'og:type', config.type || 'website');
  updateMeta('property', 'og:image', config.image ? `${config.image.startsWith('http') ? '' : BASE_URL}${config.image}` : DEFAULT_IMAGE);

  // 5. Twitter Tags
  updateMeta('name', 'twitter:title', config.title);
  updateMeta('name', 'twitter:description', config.description);
  updateMeta('name', 'twitter:url', canonicalUrl);
  updateMeta('name', 'twitter:image', config.image ? `${config.image.startsWith('http') ? '' : BASE_URL}${config.image}` : DEFAULT_IMAGE);

  // 6. JSON-LD Structured Data
  let scriptEl = document.getElementById('dynamic-jsonld') as HTMLScriptElement;
  if (config.schema) {
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = 'dynamic-jsonld';
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    const schemaGraph = Array.isArray(config.schema) ? config.schema : [config.schema];
    scriptEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': schemaGraph,
    });
  } else if (scriptEl) {
    scriptEl.remove();
  }
}

function updateMeta(attributeName: 'name' | 'property', attributeValue: string, content: string) {
  let el = document.querySelector(`meta[${attributeName}="${attributeValue}"]`) as HTMLMetaElement;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attributeName, attributeValue);
    document.head.appendChild(el);
  }
  el.content = content;
}
