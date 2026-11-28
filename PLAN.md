# Melune · Part 2 implementation plan

Written from the actual Part 1 codebase (`data.js`, `core.js`, `views1.js`, `views2.js`, `app.js`, `style.css`, `app.css`).
Part 1 stays recognisable: no screen is redesigned. Work happens behind the existing seams.

## What Part 1 contains and what is prototype-only

| Area | Part 1 reality | Part 2 action |
|---|---|---|
| `Player` (core.js) | Timer that advances `S.play.pos`. No audio. | Replace the internals with an engine. Keep the public methods (`playList`, `playAt`, `next`, `prev`, `seek`, `toggle`, queue ops) so every screen keeps working. |
| `S` state | In-memory only. | Persist to IndexedDB with a versioned snapshot; restore queue and position (paused) on start. |
| `LOCAL` list | Six invented file names. | Delete. Local music comes only from files the user imports. |
| Catalogue (`data.js`) | Invented artists, albums, tracks. No audio exists for them. | Stays as an explicitly labelled **demo catalogue**. Its tracks play through a visible "Demo" backend and are never described as real audio. Phase B replaces it with the unified catalogue. |
| Lyrics | Two public-domain samples. | Keep for demo tracks. Real lyrics only from authorised providers (Phase B) or lyric tags in local files. |
| Statistics | Generated numbers. | Phase C builds them from recorded listening events. Phase A records those events correctly. |
| Settings: EQ, mono, volume | Stored only. | Wired to a Web Audio graph. |
| Settings: crossfade, gapless, normalise, skip silence, output, quality | Stored only. | Gapless and crossfade are implemented only if the engine supports them; anything else is relabelled "Not available yet" instead of pretending. |
| Sources | Built-in catalogue, sample device list, two "Not connected" providers. | Device storage becomes real "Local files" (add files / add folder). Providers stay "Not connected" until an adapter exists. |
| Accounts, sync, backend | Labelled Part 2 placeholders. | Phase C and E. |

## Architecture (frontend)

```
data.js      demo catalogue + presets
core.js      state S, Player facade, theme, artwork
tags.js      metadata parsers: ID3v1/v2, FLAC, Ogg Vorbis/Opus, MP4, RIFF  (no dependencies)
store.js     IndexedDB persistence with an in-memory fallback
engine.js    AudioEngine (HTMLAudioElement + Web Audio EQ) and DemoBackend, Media Session
library.js   file/folder import, track normalisation, local albums
views*.js    screens (unchanged layouts)
app.js       shell, router, events
```

Separation requested by the spec:
- **Track metadata** lives on the track record. **Audio sources** are resolved at play time (`resolveSource`), so a track can exist without audio and a provider can supply audio later.
- **Playback state** (`S.play`) is written only by `Player`/engine events. **Queue** (`S.q`) is separate and owns ordering, priority and history.
- **Provider integrations** will implement one adapter interface (`capabilities`, `search`, `resolvePlayback`). A provider failure cannot reach the local path because local playback never calls a provider.

## Phases

**A. Functional core (this step).** Real audio engine for imported files, EQ/volume/mono, Media Session controls, local import with metadata and artwork, local albums, persistent library/queue/playback state, correct listening events, queue duplicate prevention, manual "play next" priority and queue history.

**B. Catalogue.** Unified entities with ISRC/ISWC/MBID fields and recording-type distinction, search over catalogue + local, provider adapter interface, availability and rights states.

**C. User services (done).** Optional accounts, versioned sync with conflict detection, guest migration, statistics from events, and the backend they need (server/). Not yet verified: use from inside the published sandbox page (it may not be allowed to call an external server).

**D. Platform (plan only; web installable as PWA).** Android (Media3 `MediaSessionService`, notification, widget, audio focus). Needs Android SDK and a device or emulator to verify.

**E. Production (done, except items needing a licence decision, Docker/CI runs, and an independent audit).** Backend (Node, zero-dependency core, SQLite), rights checks, tests, Docker self-hosting, open-source documents.

## Environment limits that shape scope

- No network for package installs here, so everything is written against the platform (Web Audio, IndexedDB, `node:sqlite`).
- A browser app cannot scan arbitrary folders. Web import uses a file or folder picker the user chooses. Android folder scanning belongs to Phase D.
- The published page runs in a sandboxed frame: storage and media behaviour there can differ from a normal tab and has to be checked in the real viewer.
