# Branding and icons

**The official emblem** is `branding/melune-emblem-source.png`: an ivory crescent moon, a tulip, a musical note and two small stars on black. It is never redrawn. `tools/make-icons.py` only crops, scales uniformly and pads it:
- the emblem's soft luminance becomes the alpha of a flat ivory fill (`#e5dcd4`, sampled from the source), so edges stay anti-aliased and the near-black background (`#010001`) becomes true `#000000`;
- every output keeps the source aspect ratio (0.807); nothing is stretched.

Run `python3 tools/make-icons.py` (Pillow + numpy) to regenerate everything below.

| Where | Files |
|---|---|
| Web favicon | `pwa/favicon.ico` (16/32/48), `favicon-16/32/48.png`, `icon.svg` (wraps the raster emblem) |
| iOS/Safari home screen | `pwa/apple-touch-icon.png` (180) |
| PWA manifest | `icon-192.png`, `icon-512.png` (purpose `any`); `icon-maskable-192/512.png` (purpose `maskable`, emblem inside the 80% safe circle) |
| In-app | `pwa/emblem-small.png` embedded at build time: loading splash, sidebar, Home header, About |
| Android | `android/res/**` (see `android/README.md`), `android/play-store-icon-512.png` |
| Master | `branding/melune-icon-1024.png` |

Favicons use a tighter crop (emblem about 90% of the square) so it survives at 16 px; at that size the stars and the note become specks and the crescent and tulip carry the identity. The in-app emblem always sits on a black tile so it reads on the Light theme too.

Verified by `tests/browser/p4.test.mjs`: background is exactly `#000000`, aspect ratio preserved, maskable and adaptive safe zones, five Android densities, manifest and build contents. Not verified: real launchers, home-screen shortcuts, and an actual PWA install prompt on a device.
