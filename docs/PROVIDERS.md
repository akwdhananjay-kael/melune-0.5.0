# Provider adapters

A provider is anything that can supply catalogue data or audio. Melune talks to providers only through the adapter interface in `shared/providers.js`.

```js
{ id:'example', name:'Example', kind:'remote',
  capabilities:{ trackSearch, artistSearch, albumSearch, playlists, playback, lyrics, offline, quality:['standard','high','lossless'] },
  async status(), async search(q,{types,limit,signal}),
  async resolvePlayback(rec,{quality,territory,signal}),   // -> { url, format:'progressive'|'hls'|'dash', quality, expiresAt }
  async refreshAuth() }                                     // optional
```

## What the registry guarantees
- **Isolation.** Timeouts, exceptions and garbage responses from one provider are contained and reported. They cannot affect other providers or local playback.
- **Circuit breaker.** After repeated failures a provider is paused briefly, then retried.
- **Token expiry.** `auth_expired` triggers one `refreshAuth()` and one retry. If that fails the provider shows as needing sign-in.
- **No impersonation.** Results are stamped with the adapter's own id.
- **Rights before audio.** `resolvePlayback` checks rights first; a denied or unknown-rights track never reaches the provider.
- **Strict playback responses.** The stream URL must be https (or loopback for self-hosting), the format known, the authorisation short-lived (`expiresAt` in the future), and the quality one the adapter declared. Qualities are never advertised unless declared and offered for that track. A request for an unavailable quality falls back to a lower one and says so.
- **Search is not playback.** A provider can declare `trackSearch` without `playback`; its tracks then show as unavailable.

## Streaming in the browser
- Progressive audio plays natively. HLS plays natively in Safari, or through hls.js if the page has loaded it. DASH needs dash.js. Without a player the track fails with a clear message.
- Remote audio must be served with CORS headers, because the equaliser, volume and Pulse read the stream through Web Audio.
- Dropped connections, 5xx errors and lapsed authorisations are recovered by asking the provider for a new authorisation and resuming at the same position (3 tries with backoff). While offline the engine waits for the network.

## What is and is not connected
No commercial provider is connected in this build. Connecting one needs credentials, a licence and the backend that keeps its secrets (Phase E). Spotify, YouTube Music and similar credentials grant API access under their own terms; they do not grant independent audio streaming, and Melune does not try to obtain streams outside those terms. The adapter interface is exercised by tests with a mock provider (`tests/providers.test.cjs`).

Add a provider in code with `Sources.connect(adapter)` (browser). The Music Sources screen lists its declared capabilities.
