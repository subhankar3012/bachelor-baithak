# Bachelor Baithak — Official Project Documentation & Source of Truth

> **Version:** 1.0.0 (Current Implementation)  
> **Canonical Domain:** `https://bachelorbaithak.netlify.app`  
> **Status:** Production-Ready Baseline  
> **Purpose:** Authoritative reference for product identity, feature scope, architectural design, and future About/FAQ copy.

---

## 1. What is Bachelor Baithak?

**Bachelor Baithak** is a small, cozy place on the internet.

Inspired by the lived-in warmth of an Indian bachelor flat, it is a single-room digital sanctuary where anyone can drop in, listen to music, soak in the atmosphere, see who else is around, and hang out for a little while. 

There are no login prompts, no email verification codes, no follower counts, no algorithm feeds, and no ads. You simply open the link and you are inside the room. A song is already queued up, the city lights are outside the window, the bedside lamp is glowing, and someone else is likely sitting in the same virtual space with their headphones on.

While the visual mood captures the quiet magic of a late-night room, Bachelor Baithak is an **all-hour baithak**. Whether you open it at 9:00 AM with your morning chai, during a quiet afternoon work session, on an evening break, or at 2:30 AM when the world is asleep, the door is always open.

---

## 2. The Experience

Entering Bachelor Baithak is designed to feel like walking into a familiar room rather than launching a software utility:

* **The Room Canvas:** A cinematic, photorealistic illustration of a bachelor room. Books stacked on shelves, guitars, monitors, warm fairy/desk lights, and a window looking out onto city lights. The scene features a very slow, almost imperceptible 36-second camera breathing motion so the room feels gently alive rather than frozen.
* **The Central Identity:** Above the room sits the bold, hand-painted dry-brush **BB** monogram rendered in the authentic local *Storm Gust* typeface, accented by a warm ivory-to-amber gradient. Above it rests the delicate, editorial *Bachelor Baithak* serif title.
* **The Integrated Music Stick:** Anchored toward the bottom of the viewport is a compact, dark bronze horizontal player stick. A spinning vinyl disc displays the current track artwork, alongside marquee title scrolling, artist credits, time scrubber, volume popover, and responsive playback controls.
* **Top Utility Bar:** Subtle ambient indicators live quietly in the top corners:
  * **Top Left:** A clean real-time connection status (`● 1 online`) and an ambient, tabular clock displaying centered local time and date (`02:32 PM / 05 SEP 2026`).
  * **Top Right:** Minimalist mono links for *About*, *FAQ*, and an amber-accented *Support* button with a coral heart.
* **Social & Interaction Row:** Floating directly above the music player stick, three compact pill buttons bridge the room art and the controls:
  * **WhatsApp:** Instant one-tap room sharing to WhatsApp chats and groups.
  * **Live Chat:** Opens the cozy chat overlay (currently in scripted *Coming Soon* mode).
  * **Instagram:** Opens Instagram while simultaneously copying a playful DM invite to your clipboard.

---

## 3. Who Is It For?

Bachelor Baithak is built for anyone who enjoys a quiet, authentic corner of the internet:

* **Students & Coders:** Working late into the night or studying through the afternoon, looking for continuous, non-distracting music and a comfortable space.
* **Friends Separated by Distance:** Roommates, college friends, or partners living in different cities who want to listen to the same curated songs and hang out in the same digital room.
* **Music Lovers:** People who appreciate nostalgic Bollywood, modern indie acoustic pop, soulful regional melodies, and late-night bangers without having to manage Spotify queues or skip repetitive ads.
* **The Casual Internet Wanderer:** Someone tired of infinite-scroll feeds, corporate landing pages, and aggressive notifications, looking for a simple website that just exists to feel good.

---

## 4. What You Can Do Here

Every feature documented below actually exists in the current codebase:

* **Listen to the Music Library:** 64 curated tracks ready to play from the moment you interact.
* **Full Playback Controls:**
  * Play / Pause (via button or `Spacebar`).
  * Previous Track / Next Track (via buttons or `P` / `N` keys).
  * Scrubbing: Drag or click anywhere along the horizontal progress bar to jump within the track.
  * Volume & Mute: Hover/tap the volume speaker to reveal a vertical slider, or tap to mute/unmute (keyboard `Up`/`Down` arrows and `M` key).
* **Automatic Playback Memory:** The app remembers your exact track, playback position (in seconds), volume, and mute state in `localStorage`. If you refresh, close your browser, or return hours later, the baithak resumes right where you left off.
* **Desktop Floating Player (Picture-in-Picture):**
  * On desktop screens, a dedicated *Floating Player* button lets you detach the music player into a compact, always-on-top window using the W3C Document Picture-in-Picture API.
  * If native PiP is unsupported or denied, it gracefully switches to an in-browser floating overlay widget pinned to the bottom-right corner.
  * Includes a *Dock Player* button that smoothly docks control back to the central stick.
* **Mobile Experience:** On phones, the floating player button is hidden, and the layout automatically switches to a dedicated 9:16 vertical room artwork with touch-friendly 44px hit targets and full viewport-safe inset handling.
* **OS Media Control & Lock Screen Display:** Through the W3C MediaSession API, track title, artist, movie/album details, and cover art are displayed on mobile lock screens, smartwatch widgets, notification trays, and car dashboards, with working hardware media controls.
* **Live Online Counter:** Watch the quiet `● X online` indicator update in real time as other visitors connect and leave.
* **WhatsApp Sharing:** Pre-formatted friendly share message with the room URL opens directly in WhatsApp web or the native app.
* **Instagram Sharing:** One-click action opens Instagram and copies a short, playful Hindi/English invitation message containing the canonical website URL to your clipboard with immediate toast feedback.
* **Support Bachelor Baithak:** View the verified UPI ID (`bachelorbaithak@ptaxis`) and authentic 1080×1080 QR code, with one-tap clipboard copy and image download options.
* **Ambient Clock:** View the live, synchronized 12-hour time and date display formatted cleanly in tabular monospace.
* **About & FAQ:** Read modal walkthroughs answering common room questions.

---

## 5. Music

Bachelor Baithak is **not** an on-demand commercial streaming platform (like Spotify, Apple Music, or YouTube Music). It does not search millions of songs or let you create personal playlists. Instead, it is a **curated static listening room**—like listening to a friend's private cassette deck or late-night radio broadcast.

### Library Architecture
* **Library Size:** Exactly **64 audio tracks** stored locally as high-quality static MP3 files in `/public/music/` (`001` through `064`).
* **Storage & Delivery:** 100% self-hosted within the project assets; no reliance on external CDNs, Google Drive links, Supabase storage, or third-party streaming APIs.
* **Track Metadata:** Rich metadata defined in `src/data/tracks.ts` (Title, Movie/Album, Artist, Release Year, Duration, Audio Source, Cover Path).
* **Cover Artworks:** 61 verified WebP cover images in `/public/covers/`. Three tracks (`025 Inkem Inkem`, `035 Tum Kya Mile`, `042 Makhna`) currently display the subtle vinyl disk texture fallback pending source artwork.

### Playback Engine
* **Dual-Audio Ping-Pong Architecture:** Uses two independent, persistent HTML5 audio elements (`audioRefA` and `audioRefB`). While the active track plays on one audio element, the engine prepares and preloads the next song ~3.5 seconds before the current track finishes.
* **Continuous Playback:** When a song finishes, playback seamlessly switches between the two audio elements, avoiding jarring delays.
* **Deterministic Sequence:** Songs progress sequentially from 001 through 064 and loop back to the beginning.
* **Playlist Vibe:** The curation traverses multiple textures:
  * *Midnight Energy & Dance:* *Aaj Ki Raat*, *Chuttamalle*, *Kurchi Madathapetti*, *Illuminati*, *Kaavaalaa*, *Rowdy Baby*, *Chammak Challo*.
  * *Breezy Indie & Acoustic:* *Aasa Kooda*, *Jo Tum Mere Ho*, *Akhiyaan Gulaab*, *KALYANI*, *Gehra Hua*.
  * *Soulful Romance & Nostalgia:* *Chaleya*, *Jaana Samjho Na*, *Apna Bana Le*, *Sajni*, *Phir Aur Kya Chahiye*, *Main Agar Kahoon*, *Tu Jaane Na*, *Zaalima*.

---

## 6. Live Presence

The top-left indicator (`● X online`) displays the number of active visitors currently connected to the room.

### How It Works (Client Perspective)
* There are no user profiles, avatars, usernames, or registration requirements.
* You are represented purely as an active, anonymous connection in the room.
* The presence counter updates dynamically whenever people enter or leave the site.

### Underlying Mechanism
* The client establishes a lightweight WebSocket connection to `/api/presence`.
* Connections are coordinated by a singleton Cloudflare Durable Object (`PresenceDurableObject`).
* **Multi-Tab Deduplication:** If you open Bachelor Baithak in three different tabs on the same computer, you are counted as **one visitor**, not three. This is achieved via an anonymous, random visitor ID (`bb-vis-...`) stored in `localStorage` and synchronized across tabs using the browser's `BroadcastChannel` API.
* **Zero Database Overhead:** Presence is maintained strictly in volatile server memory using the Cloudflare WebSocket Hibernation API. There is no `online_users` SQL table, no persistent connection logging, and no tracking database.

---

## 7. Live Chat

### Current Status: Scripted *Coming Soon* Experience
Real-time user-to-user chat is **not yet active**. Live Chat is currently implemented as an atmospheric, conversational teaser preview.

When you click the **Live Chat** button, the chat drawer slides open and displays four sequential scripted messages that appear one-by-one with natural conversational pauses:

1. **Developer:** *"Hey 👋 Welcome to the baithak."*
2. **Developer:** *"Live Chat abhi under construction hai 😅"*
3. **Developer:** *"Thoda sabr rakho…"*
4. **Me:** *"Live Chat is coming soon ❤️"*

### Controls State
* The text input box is intentionally **disabled** with the placeholder *"Live Chat is coming soon..."* and a small `"Soon"` badge.
* The send button is disabled.
* The Live Chat pill on the home screen displays no fake unread notification badges or misleading pulse indicators.
* This transparent preview communicates what is coming without misleading visitors into thinking messages are being sent into a live public room.

---

## 8. Support Bachelor Baithak

Bachelor Baithak is completely free, ad-free, tracker-free, and has no paywalls or sponsor banners. To help keep the hosting servers running and the room alive, visitors can voluntarily send a small contribution via UPI.

### Payment Details
* **Final UPI ID:** `bachelorbaithak@ptaxis`
* **Recipient Name:** Bachelor Baithak
* **QR Code:** Authentic, original 1080×1080 UPI QR code stored locally at `/support/bachelor-baithak-upi-qr.png`.
* **Actions Available in Support Modal:**
  * **One-Tap Copy:** Clicking the copy button copies `bachelorbaithak@ptaxis` to your clipboard and shows a green `Copied UPI ID! 📋` confirmation toast.
  * **Download QR Image:** Clicking "Download QR" initiates a direct file download of the authentic QR image so users can scan it from their gallery using PhonePe, Google Pay, Paytm, or BHIM.
  * **Modal Dismissal:** Accessible close via `Escape` key, backdrop tap, or close button.

---

## 9. Privacy & Data Handling

Bachelor Baithak is built on a strict zero-surveillance principle.

### What is Stored in Your Browser (Local Only)
* **`localStorage.getItem('bb_music_playback')`**: Stores your last played song ID, playback position in seconds, volume level, and mute toggle so music doesn't reset when you reload the page.
* **`localStorage.getItem('bb_presence_id')`**: Stores a pseudorandom, anonymous string (e.g., `bb-vis-x8k2-m4q9`). This is not tied to your identity, IP address, hardware, or personal details; its sole purpose is tab-deduplication for the live visitor count.
* **`sessionStorage.getItem('bb_tab_id')`**: A temporary per-tab random identifier (e.g., `tab-8f3a`) cleared automatically when you close the tab.
* **`sessionStorage.getItem('bb_nickname')`**: A temporary local nickname (e.g., `sleepy_bachelor_42`) generated for future chat prototyping, stored only in your browser tab.

### What is Sent Over the Network
* **WebSocket Presence:** The browser sends an anonymous `{ type: 'register', presenceId, tabId }` frame and a 30-second heartbeat `{ type: 'ping' }` to the `/api/presence` endpoint.
* **Static Assets:** Standard HTTP GET requests for audio MP3s, WebP covers, room images, and fonts.
* **No Telemetry / No Tracking:**
  * Zero analytics trackers (no Google Analytics, no Facebook pixel, no Mixpanel, no Hotjar).
  * Zero third-party advertising scripts.
  * Zero tracking cookies.
  * Zero accounts, emails, passwords, or personal data stored on our servers.

---

## 10. Technology & Architecture

This section documents the exact technical architecture currently running in production:

```
┌───────────────────────────────────────────────────────────┐
│                    CLIENT BROWSER                         │
│  React 18 + TypeScript + Vite + Tailwind CSS + Motion     │
│                                                           │
│  • Dual-Audio Ping-Pong Player (Local MP3s)               │
│  • W3C Document Picture-in-Picture & MediaSession API     │
│  • React Error Boundary & LocalStorage Memory             │
└─────────────┬───────────────────────────────┬─────────────┘
              │ WebSocket                     │ Static HTTP
              ▼                               ▼
┌───────────────────────────────┐   ┌───────────────────────┐
│   CLOUDFLARE WORKER / DO      │   │  STATIC ASSETS HOST   │
│   (worker/index.ts)           │   │                       │
│                               │   │  • /music/*.mp3 (64)  │
│  • PresenceDurableObject      │   │  • /covers/*.webp     │
│  • WebSocket Hibernation API  │   │  • /fonts/StormGust   │
│  • In-Memory Connection Map   │   │  • /assets/room-*.webp│
│  • Ephemeral visitor count    │   │  • /support/qr.png    │
└───────────────────────────────┘   └───────────────────────┘
```

### Stack Components
* **Frontend:** React 18.3, TypeScript 5.5, Vite 6.4.
* **Styling & Design System:** Tailwind CSS with custom palette (`#0c0a09` stone background, `#f59e0b` warm amber, `#ffbbbe` coral heart, `#4cd7f6` cyan accents).
* **Motion & Animation:** Motion (v12) for smooth modal transitions, camera breathing, and layout coordination.
* **Player Controls:** Pure local SVG / Lottie animations (`lottie-web/build/player/lottie_light`) for volume mute morphs, left/right pulse arrows, and play/pause morphing.
* **Typography:** Authentic local *Storm Gust* font files (`.woff`, `.otf`, `.ttf`) bundled in `/public/fonts/`; Google Fonts *Playfair Display*, *Plus Jakarta Sans*, and *JetBrains Mono*.
* **Resilience:** Wrapped in a dedicated React `ErrorBoundary` to gracefully catch and display a cozy recovery screen rather than a blank browser crash.
* **Backend:** Cloudflare Workers running a singleton Durable Object (`PresenceDurableObject`) using the modern Cloudflare WebSocket Hibernation API.
* **Local Development:** A custom Vite plugin (`devPresencePlugin.ts`) embeds an in-memory WebSocket server matching the Cloudflare DO API so presence works completely offline in dev mode.

---

## 11. Responsive Experience

The interface is engineered as an adaptive poster/canvas that adjusts seamlessly across devices:

| Feature | Desktop ($\ge 768\text{px}$) | Mobile ($< 768\text{px}$) |
| :--- | :--- | :--- |
| **Room Artwork** | 16:9 cinematic landscape (`room-desktop.webp`) | 9:16 vertical portrait (`room-mobile.webp`) |
| **Central Identity** | Large *Storm Gust* BB logo (`clamp(6.5rem, 24vh, 20rem)`) | Scaled proportionally to avoid vertical crowding |
| **Floating Player** | **Enabled:** Detachable native OS window (Doc PiP) or corner overlay | **Hidden:** Entirely absent from DOM and UI |
| **Player Controls** | Complete horizontal stick with volume popover & divider | Streamlined stick optimized for single-hand touch |
| **Touch Targets** | Standard mouse/pointer hover & click controls | Minimum 44px touch targets; pointer capture on scrubber |
| **Safe Areas** | Fixed standard margin padding | `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` |
| **Viewport Units** | Full `100dvh` container | Dynamic `100dvh` container to prevent mobile URL-bar jumps |

---

## 12. Current Limitations

To ensure future design and documentation remain grounded in reality, the following features are **not currently available**:

1. **No Live Chat Messaging:** Visitors cannot currently broadcast messages to each other. The chat drawer is a scripted coming-soon preview.
2. **No User Accounts or Profiles:** You cannot create a profile, upload an avatar, reserve a username, or save a personal friend list.
3. **No Playlist Modification:** Visitors cannot search external libraries, queue up custom songs, or rearrange the track order.
4. **Three Missing Cover Artworks:** Tracks 025, 035, and 042 currently play with fallback vinyl art while authentic source images are awaited.
5. **Browser-Dependent Floating Window:** The native detached OS window uses the Document Picture-in-Picture API supported in modern Chromium (Chrome/Edge 116+). Other browsers (Firefox, Safari) use the high-polish in-browser overlay fallback.

---

## 13. Design Philosophy

* **The Room is the Interface:** Bachelor Baithak rejects the ubiquitous SaaS dashboard aesthetic. There are no side navigation trees, dark-mode toggle switches, data tables, or collapsible sidebars. The UI elements are physical objects floating inside a room.
* **All-Hour Sanctuary:** While the scene is lit like a peaceful night flat, the experience is intentionally designed for any time of day. It should never be described or marketed as a "late-night-only" trick.
* **Quiet Utility:** UI elements (clock, presence counter, volume, controls) are quiet and understated. They exist to serve the vibe, not to demand attention.
* **Restrained Motion:** Motion is slow, cinematic, and deliberate. Subtle 36-second breathing, gentle fade transitions, and soft drop-shadows ensure the site feels warm rather than hyperactive.
* **Cultural Grounding:** The language, music, and imagery are rooted in modern Indian bachelor culture—late-night tea, hostel balconies, shared playlists, and casual conversation.

---

## 14. What Bachelor Baithak Is NOT

To prevent product drift and marketing hyperbole, the following boundaries are permanent:

* ❌ **Not a Spotify / Music Streaming Competitor:** We do not offer millions of tracks, custom search, algorithmic recommendations, or podcast libraries.
* ❌ **Not a Social Network:** There are no follower graphs, status feeds, profile badges, or notification bells.
* ❌ **Not a Productivity Dashboard:** It is not a Pomodoro timer, kanban board, or focus-work tool.
* ❌ **Not Exclusively a Late-Night Website:** It is not restricted to late hours; it is an always-open digital baithak.
* ❌ **Not a Corporate Tech Platform:** It does not use corporate jargon, aggressive monetization, user tracking, or growth-hacking modals.

---

## 15. Future Direction

The following capabilities represent the only natural evolutions planned for Bachelor Baithak, to be built strictly when source requirements are finalized:

1. **Real-Time Live Chat:** Replacing the scripted coming-soon drawer with a lightweight, room-wide public chat powered by the existing Cloudflare Durable Object and Cloudflare D1 for temporary message history.
2. **Missing Album Cover Art:** Incorporating verified, authentic cover WebP images for tracks 025 (*Inkem Inkem Inkem Kaavaale*), 035 (*Tum Kya Mile*), and 042 (*Makhna*) once source assets are provided.
3. **Dedicated Open Graph Banner Asset:** Creating a custom 1200×630 horizontal landscape social preview card illustrating the room atmosphere for rich link unfurls on Twitter, iMessage, and WhatsApp.
