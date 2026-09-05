# Bachelor Baithak

A small, cozy place on the internet — inspired by the lived-in warmth of an Indian bachelor flat. A room you can drop into whenever you feel like it, put some music on, and just hang around.

## What it is

Bachelor Baithak is a single-room digital baithak. There are no login prompts, no email verification codes, no follower counts, no algorithmic feeds, and no ads. You simply open the link and you are inside the room. A curated song is already queued up, city lights are outside the window, the warm lamp is glowing, and someone else is likely sitting in the same virtual space with their headphones on.

While the visual mood captures the quiet atmosphere of a night room, Bachelor Baithak is an all-hour space meant to be enjoyed throughout the day — whether with morning chai at 9:00 AM, during an afternoon work session, on an evening break, or late at night.

## Current Features

- **Curated 64-Track Music Library:** Handpicked static MP3 tracks served locally without third-party streaming dependencies.
- **Dual-Audio Ping-Pong Engine:** Seamless track transitions with background preloading on a standby audio element.
- **Full Playback Controls:** Play/Pause (`Space`), seek/scrubbing (`Left`/`Right` arrows), volume & mute (`Up`/`Down` arrows, `M`), next/prev (`N`/`P`).
- **Listening Memory:** Automatically saves track, exact position (in seconds), volume, and mute state to `localStorage`.
- **Desktop Floating Player:** Detachable always-on-top Picture-in-Picture window using the W3C Document Picture-in-Picture API, with an in-page corner overlay fallback.
- **Anonymous Live Presence:** Real-time visitor count (`● X online`) powered by Cloudflare Durable Objects with multi-tab deduplication.
- **Social Sharing:** One-tap sharing to WhatsApp and Instagram with pre-formatted invitation copy.
- **Support Modal:** Authentic UPI QR code and verified UPI ID (`bachelorbaithak@ptaxis`) for voluntary hosting support.
- **About & FAQ Overlays:** Informational modal dialogs explaining room concept and functionality.
- **Live Chat (Coming Soon):** Atmospheric preview drawer showcasing scripted progress messages.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Motion
- **Audio Engine:** Dual HTML5 Audio ping-pong architecture with MediaSession API integration
- **Icons & Animation:** Lucide React, local SVG Lottie animations
- **Backend:** Cloudflare Workers, Cloudflare Durable Objects (WebSocket Hibernation API)
- **Local Dev Presence:** Custom Vite WebSocket emulation plugin

## Project Structure

```
.
├── docs/
│   └── BACHELOR_BAITHAK.md   # Authoritative source of truth & specifications
├── public/
│   ├── assets/               # Room illustrations, titles, icons, and Lottie animations
│   ├── covers/               # Verified WebP album covers (001 - 064)
│   ├── fonts/                # Storm Gust typography assets
│   ├── music/                # 64 static production audio tracks (001 - 064)
│   └── support/              # Authentic UPI QR asset
├── src/
│   ├── components/           # UI components (MusicPlayer, TopNav, Modals, etc.)
│   ├── contexts/             # AudioPlayerContext
│   ├── data/                 # Canonical track metadata (tracks.ts)
│   ├── hooks/                # useAudioPlayer, useLiveRoom
│   └── server/               # Dev presence WebSocket plugin
└── worker/
    ├── PresenceDurableObject.ts  # Real-time WebSocket presence coordination
    └── index.ts                  # Cloudflare Worker entrypoint
```

## Development

```bash
# Install dependencies
npm install

# Start local development server (includes offline presence plugin)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Deployment

- **Static Frontend:** Deployed to any modern static hosting provider or Cloudflare Pages.
- **Presence Backend:** Configured via `wrangler.jsonc` for deployment to Cloudflare Workers with Durable Objects binding (`PRESENCE_DO`).

## Documentation

For comprehensive design philosophy, architectural breakdown, and operational contracts, refer to:
- [`docs/BACHELOR_BAITHAK.md`](docs/BACHELOR_BAITHAK.md)
