# Melune

Independent, open-source music app for Android and the web. No AI features of any kind.
Credits: developer Dhananjay Wagela · ideators Riri and Suzzi.
Version 0.5.0 · Branding: docs/BRANDING.md · Theming and glass: docs/THEMING.md

## What is in this archive
| Part | Where | State |
|---|---|---|
| **Web app** (vanilla JS, no framework, no runtime dependencies) | `*.js`, `style.css`, `app.css`, `index.src.html`, `artifact.src.html`, `build.mjs`, `shared/` | Working. Built into one `dist/index.html`. |
| **PWA** (installable on Android and desktop) | `pwa/` (manifest, service worker, icons) | Working in a browser. |
| **Backend** (accounts and sync, optional) | `server/` (Node 22, SQLite via `node:sqlite`, zero dependencies) | Working; covered by tests. |
| **Database** | SQLite file created on first start at `MELUNE_DB_PATH` (default `./data/melune.db`); schema and migrations are in `server/db.js`; backups with `npm run backup` | Created automatically. No database file is shipped. |
| **Deployment** | `Dockerfile`, `docker-compose.yml`, `.env.example`, `.github/workflows/ci.yml` | Written, **never run** (no Docker or CI was available). |
| **Android** | `android/res/` launcher icon, adaptive icon and splash resources; `android/README.md` plan | **The native Android app is not built.** There is no Gradle project. It needs the Android SDK and a device. Until then, install the web app as a PWA on Android. |
| **Official app icon** | `branding/melune-emblem-source.png` (source), `branding/melune-icon-1024.png`, `pwa/*`, `android/res/*`, generator `tools/make-icons.py` | Done. |
| **Mascots** (Riri, Suzzi) | `mascots.js` (animated SVG used by the app), `assets/mascots/riri.svg|png`, `suzzi.svg|png` (static exports) | Done. Original artwork; no reference images were supplied. |
| **Docs** | `docs/` (API, sync, self-hosting, privacy, architecture, catalogue, providers, licensing, branding, theming) | |
| **Tests** | `tests/*.test.cjs` (62 unit and server tests), `tests/browser/` (Playwright suites) | |

Not included on purpose: `node_modules` (there are none to install), `dist/` (build output), databases, `.env`, secrets.

## Quick start: web app only (no server, no account)
Requires Node.js 22.5 or newer, only to build and to run the server.
```
node build.mjs
```
This writes `dist/index.html` (everything in one file) plus the PWA files. Open it by serving the folder over HTTP, since the service worker and clipboard features need it:
```
cd dist && python3 -m http.server 8080      # or any static file server
# then open http://localhost:8080/
```
Everything stays in your browser (IndexedDB). Import your own audio files from the Library screen. The catalogue shown on first run is invented demo data with no audio.

To install it on Android: open the served address in Chrome and choose "Install app" or "Add to Home screen". (Needs HTTPS or localhost.)

## Run the optional sync server
```
cp .env.example .env        # then edit; every value is optional
node build.mjs              # so the server can serve the web app
MELUNE_STATIC_DIR=./dist node --no-warnings server/index.js     # or: npm start
```
The server listens on `127.0.0.1:8787` by default. In the app, open Settings > Account & Profile and enter the server address. `.env` is not read automatically: export the variables in your shell, use `docker compose` (reads `.env`), or `node --env-file=.env server/index.js`. Put it behind HTTPS before exposing it; the app refuses plain `http` except for localhost. Full guide: docs/SELF-HOSTING.md. The environment variables are documented in `.env.example`; **no secrets are required or included**.

### Docker (untested here)
```
cp .env.example .env
docker compose up -d --build
```

## Tests
```
npm test                       # 62 unit and server tests, no dependencies
npm run test:browser           # builds, then runs the Playwright suites (needs Playwright and Chromium installed separately)
```

## Licence
**No licence has been chosen yet** (MIT or Apache-2.0 are under consideration, see docs/LICENSING.md). Until the owner adds a `LICENSE` file, the code is all-rights-reserved by default. Music rights are separate from the software licence.

## Status (Part 2, Phase A: functional core)

Working and tested in a browser:
- Real audio playback of files you import (MP3, FLAC, Ogg, Opus, M4A/AAC, WAV, where the browser can decode them): play, pause, resume, seek, next, previous, shuffle, repeat.
- Tag and cover-art reading (ID3v1/v2, FLAC, Ogg/Opus, MP4, WAV) with no dependencies; local albums and artists.
- Web Audio chain: 10-band equaliser, preamp with headroom, mono, volume. Melune Pulse reacts to the real signal.
- Media Session controls (media keys, browser/OS media UI) where the browser provides them.
- Queue: manual "play next" priority, duplicate prevention, reorder, remove, history.
- Listening events: a play counts only after min(30 s, half the track); seeks and failures add nothing.
- Persistence in IndexedDB (library audio, playlists, likes, history, queue, position, settings); delete-all and backup/restore.

## Phase B: catalogue, rights, provider adapters
- Unified recording model with ISRC/ISWC/MusicBrainz ids, six recording types, and identity rules that never merge by title (docs/CATALOGUE.md).
- Rights engine shared by browser and future server: territory, licence window, stream/offline grants (shared/rights.js).
- Provider adapter registry with declared capabilities, isolation, circuit breaker, token refresh, strict playback validation (docs/PROVIDERS.md).
- Engine support for short-lived provider streams with retry, re-authorisation and network recovery.
- Search shows provider results with their source and reports provider failures without hiding local results; tracks that cannot be played say why.
- **No commercial provider is connected.** The framework is tested against a mock provider only.

## Phase C: optional accounts, sync, real statistics
- A small self-hostable server (`server/`, Node 22, no dependencies, SQLite via `node:sqlite`): sign-up/sign-in, scrypt-hashed passwords, hashed session tokens, login rate limiting, strict validation, CORS allowlist, JSON logs, verified backups, account export and deletion. See docs/API.md.
- Versioned sync of likes, saved albums, follows, playlists and settings, plus listening history **only if you turn it on**. A change made against an out-of-date copy is never applied silently: it becomes a conflict you resolve (keep this device, use the account version, or keep both for playlists). Works offline: unsent changes are kept and sent later. See docs/SYNC.md.
- First sign-in with data on both sides asks whether to merge, use the account's data or keep this device's data, and offers a backup first.
- Statistics (Profile and Listening Statistics) are computed on the device from real listening events. Demo-catalogue plays are never counted.
- Accounts are optional. Without one nothing is sent anywhere. **Melune does not run a public server**: you enter the address of one you host or trust.

### Run the server
```
MELUNE_DB_PATH=./data/melune.db MELUNE_CORS_ORIGINS=https://your-melune-page.example node server/index.js
```
Settings are environment variables (see server/config.js). Put it behind HTTPS; the app refuses plain http except for localhost. A Docker image and full self-hosting guide are Phase E.

## Phase D and E
- **Android:** the native app is **not built** (needs the Android SDK and a device; see android/README.md). The web app is installable on Android as a PWA with an offline shell and Media Session controls.
- **Production:** Dockerfile and compose, `.env.example`, self-hosting guide (docs/SELF-HOSTING.md), privacy notes (docs/PRIVACY.md), security policy, contributing guide, code of conduct, changelog, issue/PR templates, CI workflow, browser tests in `tests/browser/`, server hardening (rate limits, static-file guards, timeouts).
- **Needs you:** choose a software licence (docs/LICENSING.md); the Docker files and CI workflow have not been run (no Docker daemon or CI here).
The sample catalogue (Nova Vale, Glasswater, ...) is invented demo data with no audio. Its tracks use a visible clock and say so.

## Develop
`node build.mjs` bundles the modules into `dist/index.html` (standalone) and `dist/artifact.html`. No dependencies.
Modules: data, shared/{rights,catalogue,providers}, core, tags, store, engine, library, sources, account, stats, state, views1, views2, app.
Tests: `node --no-warnings --test tests/*.test.cjs` (catalogue, rights, providers, statistics, server). Browser tests use Playwright and are not bundled.
