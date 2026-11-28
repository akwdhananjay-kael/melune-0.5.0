# Privacy: what is stored where

**On your device (always):** your imported audio files, library, playlists, likes, listening history, settings and queue, in the browser's IndexedDB. Nothing leaves the device without an account.

**On a Melune server (only if you create an account on one):**
| Data | Why | Notes |
|---|---|---|
| Email, optional name | Sign-in | Email is visible to whoever runs that server. |
| Password | Sign-in | Stored only as a per-user-salted scrypt hash. |
| Session tokens | Staying signed in | Stored only as SHA-256 hashes; expire after 30 days of non-use (configurable). |
| Likes, saved albums, follows, playlists, settings | Sync | Playlist names and descriptions are stored as you typed them. |
| Listening events (track id, time, duration, finished) | Sync of history | Only if you switch on "Sync listening history". Demo-catalogue plays are never sent. Clearing history on a device deletes the synced copies. |

The operator of a server can read all of this (it is not end-to-end encrypted). Choose a server you trust or run your own. You can download everything a server holds about you and delete your account from Settings → Account & Profile; deletion removes the account, its sessions and its records from that server (its own backups may keep copies until they expire; ask the operator).

**Not collected:** advertising identifiers, analytics, crash reports, IP addresses in the database (the server's request logs contain paths, status codes and timing, not emails or tokens). There are no AI features and no third-party trackers; the web app loads two fonts from Google Fonts, which tells Google a page was opened (self-host the fonts to avoid that).

**Music providers:** none are connected. If you later enable one, that provider's own terms and privacy policy apply to what you send it.
