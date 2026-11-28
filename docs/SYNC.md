# Sync protocol

Request `POST /v1/sync` `{device, cursor, changes:[{kind,id,base,deleted,data}]}` → `{applied, conflicts, pull, cursor, more}`.

- **Records** are `(kind,id)` with an integer `version`. Kinds: `like`, `saved`, `follow` (data `{}`), `playlist` (`{name,desc,tracks[],art}`), `settings` (`id: main`), `listen` (`{track,at,ms,done}`).
- A change carries `base`, the version the device last saw (0 for new). If `base` equals the server version the change is accepted and the version increases. Otherwise the server returns the current record in `conflicts` and overwrites nothing. Re-sending identical content is accepted without a new version, so retries after a dropped connection are safe.
- Deletes are tombstones (`deleted:true`) so other devices learn about them.
- `listen` records are immutable: they can be deleted but not edited. A stale device that re-sends a deleted event gets `deleted:true` in `applied` and drops it.
- `pull` holds everything newer than `cursor` written by someone else, at most 500 per reply (`more:true` means ask again with the returned cursor). Max 500 changes per request; a record may be at most 60 KB.

## Client behaviour (account.js)
- The device keeps, per record, the last server version and a content hash. What must be sent is "records whose hash differs" plus "records that disappeared", so unsent changes survive restarts and being offline without a separate queue.
- A server change for a record the device has also changed is stored as a **conflict** and is never applied silently. The Account screen offers: keep this device, use the account version, or (playlists) keep both.
- Songs, albums and artists this device does not know (for example likes of a file imported only on another device) are kept aside and never deleted from the account. Playlist entries with unknown songs are preserved and written back.
- Not synced: device-only settings (`cacheLimit`, `output`), demo-catalogue plays, the audio files themselves.
- Triggers: shortly after a change, when coming back online, when the page becomes visible, every five minutes while open, and "Sync now". Failures back off 15 s, 1 min, 5 min. A 401 pauses syncing and leaves local data alone.
- Listening history sync is off by default. Switching it on uploads finished plays and fetches those of your other devices. Clearing history on a device also removes the synced copies.
- The session token is kept in this browser's IndexedDB with the rest of the app state. It is not part of backups.

Limits: statistics use the latest 2,000 events on the device. Multi-device merge of two edits to the same playlist is resolved by you, not automatically.
