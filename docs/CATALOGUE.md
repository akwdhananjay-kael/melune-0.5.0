# Catalogue model

Metadata, audio and rights are separate on purpose.

| Entity | Identified by | Notes |
|---|---|---|
| Work (composition) | ISWC | Publishing rights. Often unknown for local files. |
| Recording | ISRC, else `(provider, ref)` | One specific performance or mix. |
| Release (album) | provider id, MusicBrainz id | |
| Artist | provider id, MusicBrainz id | |
| Source | provider + ref | Where audio can come from, with its own **Rights** record. |

Code: `shared/catalogue.js` (pure, no DOM, usable from Node) and `shared/rights.js`.

## Identity rules
- Two recordings are the same only when their ISRCs are equal or they are the same `(provider, ref)`.
- A matching title is never enough. Recordings with the same base title and artist are shown as *related* ("Other recordings with this title"), never merged.
- Recording type is `original | live | remix | remaster | acoustic | alternate`. It is read only from version text in brackets or after " - " (so *Live and Let Die* stays original), or taken from a provider's explicit field.
- Identifiers are validated: ISRC format, ISWC check digit, MusicBrainz UUID. Invalid values are dropped, not stored.
- Searching for an ISRC, ISWC or MusicBrainz id finds items by that identifier.

## Rights
`Rights.check(record, {now, territory}, 'stream'|'offline')` returns `{ok, state, reason}`.
A track is playable only if the recording is licensed, composition rights are cleared (or not required), the licence window is valid, the territory is allowed (an unknown territory is **not** allowed when a territory list exists), and streaming (or offline) is granted. A missing or malformed record means not playable.
The same function runs in the browser (to grey out tracks) and will run on the server (to refuse playback authorisation). Only the server check is authoritative.
Your own local files carry no licence claim and are always playable on your device. The built-in sample catalogue has no audio.
A self-hosted installation has no rights to any music by default.

## Local files
Tags are read in the browser: ID3v1/v2, FLAC and Ogg Vorbis comments, MP4 atoms, WAV INFO. ISRC (`TSRC`/`ISRC`), ISWC and MusicBrainz track id are kept when present and valid.
