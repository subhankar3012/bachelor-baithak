# Bachelor Baithak — Realtime Presence Server

A lightweight, persistent, RAM-only Node.js WebSocket presence server.

## Overview
- **No Database**: No D1, Supabase, Firebase, Redis, or SQLite.
- **Anonymous**: No IP tracking, personal names, or cookies.
- **Accurate Counting**: Uses non-PII `presenceId` to count real people. Multiple open tabs from the same visitor count as 1 online.
- **Automatic Cleanup**: 30-second ping-pong sweeper purges dead/stalled connections.

## Endpoints
- **WebSocket**: `/presence` (also accepts `/api/presence` and `/`)
- **HTTP Health Check**: `GET /health` (returns JSON status, visitor count, uptime)

## Deployment on Render (Step-by-Step)
1. Go to [Render Dashboard](https://dashboard.render.com/).
2. Click **New +** → **Web Service**.
3. Connect your GitHub repository: `subhankar3012/bachelor-baithak`.
4. Configure settings:
   - **Name**: `bachelor-baithak-presence`
   - **Root Directory**: `presence-server`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/health`
   - **Plan**: `Free`
5. Click **Create Web Service**.
6. Once deployed, Render assigns a public URL, for example:
   `https://bachelor-baithak-presence.onrender.com`
7. The WebSocket URL for Netlify is:
   `wss://bachelor-baithak-presence.onrender.com/presence`
