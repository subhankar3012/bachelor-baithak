export const SITE_CONFIG = {
  name: 'Bachelor Baithak',
  tagline: 'A late-night music listening room',
  url: 'https://bachelorbaithak.netlify.app',
  // Centralized UPI configuration
  upi: {
    id: 'bachelorbaithak@ptaxis',
    recipientName: 'Bachelor Baithak',
    qrImage: '/support/bachelor-baithak-upi-qr.png',
  },
  // Centralized Song Suggestion Google Form URLs
  songSuggestion: {
    directUrl:
      'https://docs.google.com/forms/d/e/1FAIpQLSdw2QMj4MCapbabKhXJaQg3MAy7oT6YzrUN1wmKYJO-x-TEcg/viewform?usp=publish-editor',
    embedUrl:
      'https://docs.google.com/forms/d/e/1FAIpQLSdw2QMj4MCapbabKhXJaQg3MAy7oT6YzrUN1wmKYJO-x-TEcg/viewform?embedded=true',
  },
  defaultOnlineCount: 1,
};

/**
 * Returns the canonical shareable public website URL.
 * Automatically ensures localhost / loopback addresses are never shared,
 * defaulting to the configured production URL in dev and current live origin in prod.
 */
export function getPublicSiteUrl(): string {
  if (typeof window !== 'undefined' && window.location) {
    const hostname = window.location.hostname;
    const isLocal =
      !hostname ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('10.') ||
      hostname.endsWith('.local');

    if (!isLocal && window.location.origin) {
      return window.location.origin;
    }
  }

  return (
    (import.meta as any).env?.VITE_PUBLIC_SITE_URL ||
    (import.meta as any).env?.VITE_SITE_URL ||
    SITE_CONFIG.url ||
    'https://bachelorbaithak.netlify.app'
  );
}
