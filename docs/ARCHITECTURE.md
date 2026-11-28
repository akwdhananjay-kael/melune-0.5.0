# Architecture

**Web app** (`*.js`, bundled by `build.mjs` into one HTML file; no framework, no runtime dependencies). State is one object `S`; views are string templates; events use delegation on `data-act`. Order matters (see `build.mjs`).

| Module | Role |
|---|---|
| data, core | demo catalogue, constants, state `S`, `Player` (queue, listening events) |
| tags, library | tag/artwork readers, local import, albums/artists |
| store | IndexedDB with in-memory fallback, debounced `Persist` |
| engine | `<audio>` + Web Audio graph (EQ, mono, volume), Media Session, stream recovery |
| shared/rights, shared/catalogue, shared/providers | pure, isomorphic: rights rules, recording identity (ISRC/ISWC/MBID), provider registry (timeouts, circuit breaker, validation) |
| sources | provider search/playback glue, availability |
| account | optional account, sync loop, conflicts, merge |
| stats | statistics from listening events |
| state | build/restore the persisted document |
| views1, views2, app | screens, modals, actions, boot |

**Server** (`server/`): zero-dependency Node HTTP API on `node:sqlite`. `app.js` routes, `auth.js` passwords/tokens/limits, `sync.js` the versioned record protocol, `db.js` schema migrations, `backup.js` verified backups. See docs/API.md and docs/SYNC.md.

**Boundaries:** local playback never calls the server or a provider; providers sit behind the registry and are untrusted (everything they return is validated); the server never sees audio.

**Not built:** the Android app (Media3 `MediaSessionService`, notification, widget, audio focus, folder scanning) needs an Android SDK and device. See PLAN.md.
