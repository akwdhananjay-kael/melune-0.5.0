# Android (Phase D): not built yet

**Status: not started in code.** An Android app needs the Android SDK, Gradle and a device or emulator to compile and verify. None of that exists in the environment this project was written in, and shipping Kotlin that has never been compiled would break the project's rule that implemented features must work. Nothing in this folder is code.

## What works on Android today
The web app is installable from Chrome ("Add to Home screen" / "Install app"): standalone window, icon, offline app shell, and the Media Session integration gives lock-screen and notification controls while the page is open. Limits of the web route: playback stops when Android suspends the browser, there is no home-screen widget, no folder scanning (files are chosen with the picker) and no audio-focus control beyond what the browser provides.

## Plan for the native app
- **Playback:** Media3 `MediaSessionService` owning an `ExoPlayer`, so playback survives the UI, with a `MediaStyle` notification and Bluetooth/headset/Auto controls through the `MediaSession`.
- **Audio focus and noisy events:** `setAudioAttributes(..., handleAudioFocus = true)` and `setHandleAudioBecomingNoisy(true)`; resume only when focus returns after a transient loss.
- **Local library:** `MediaStore` queries with the READ_MEDIA_AUDIO permission, persisted in Room; tag/art reading via the platform `MediaMetadataRetriever`, with the same identity rules as docs/CATALOGUE.md.
- **Storage Access Framework** for user-chosen folders (persisted URI permissions) instead of broad storage access.
- **Providers, rights, sync:** the same contracts as the web app (docs/PROVIDERS.md, docs/SYNC.md, docs/API.md); the server API is client-agnostic. Share the rules by porting `shared/*.js` behaviour and test vectors, not by embedding the web UI.
- **Widget:** Glance app widget reading the session state; no extra permissions.
- **Offline cache:** only for tracks whose rights allow offline (`Rights.check(..., 'offline')`), in app-private storage, evicted by the user's cache limit.
- **Verification needed before release:** instrumented tests on real devices (Android 10 to current), background and Doze behaviour, headset/BT buttons, Auto, notification on Android 13+ (POST_NOTIFICATIONS).

## Launcher icon and splash (assets ready, not yet built into an app)
`android/res/` holds resources generated from the official emblem (`branding/melune-emblem-source.png`) by `tools/make-icons.py`; copy the folder's contents into `app/src/main/res/` when the Gradle project exists.
- `mipmap-anydpi-v26/ic_launcher.xml` and `ic_launcher_round.xml`: adaptive icon with black background (`values/ic_launcher_background.xml`, `#000000`), the ivory emblem as foreground and a white silhouette as the Android 13 monochrome (themed icon) layer.
- `drawable-*dpi/ic_launcher_foreground.png`: 108dp canvas at five densities. The whole emblem sits inside the 66dp safe circle, so circle, squircle and rounded-square masks do not cut it (checked by `tests/browser/p4.test.mjs`).
- `mipmap-*dpi/ic_launcher*.png`: legacy square and round icons for API 24 to 25.
- `drawable-nodpi/splash_icon.png`: for `android:windowSplashScreenAnimatedIcon`; set `windowSplashScreenBackground` to `#000000`.
- `play-store-icon-512.png`: Play listing icon.
**Not verified:** none of this has run on a launcher, a device or an emulator. The shape checks above are geometry on the PNGs.

## Glassmorphism on Android (plan, not implemented)
CSS `backdrop-filter` does not exist in native code, so the web styling is not reused. Plan: Compose surfaces filled with the same translucent colour and edge highlight; real blur through `RenderEffect.createBlurEffect` on API 31+ (`Modifier.graphicsLayer { renderEffect = ... }` on a layer drawn *behind* the surface), `Window.setBackgroundBlurRadius` for dialogs and sheets where the device allows it; below API 31, or when `Settings.Global` window blur is off or the device is low-RAM (`ActivityManager.isLowRamDevice`), fall back to a more opaque tinted surface with the same border and highlight. Same four settings as the web (on/off, blur, opacity, edge) and the same defaults.
