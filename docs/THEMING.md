# Theming and glassmorphism

## Default look
Fresh installs use **pure black `#000000`** (`data-base="black"`, wallpaper "Pure Black", no album tint, no grain). Surfaces are lifted from it with `--card-rgb 30,34,42` (glass) or `--solid #0d1014` (solid) and a white 12% border, so cards, bars and the sidebar stay distinguishable. Settings > Appearance can switch the dark background to the earlier **Midnight navy** (`#050a14`), pick Light or Match device, any wallpaper or preset, accent and corner radius. The album-art backdrop on the Now Playing screen is derived from the track's artwork and is intentionally not forced to black.

**Existing preferences:** settings saved before this version have no `base`. On load, only values that still equal the old defaults (wallpaper Midnight, album tint, grain) move to the new black defaults; any other saved choice (accent, blur, opacity, radius, another wallpaper, Light theme) is kept.

## Glass
`applyTheme()` turns four settings into CSS variables on `<html>`:

| Setting | Variable | Effect |
|---|---|---|
| `glass` | class `glass` | on: translucent surfaces; off: solid surfaces, no blur, no sheen |
| `blur` 0–40 px | `--blur` | `backdrop-filter: blur(var(--blur)) saturate(1.35)` |
| `alpha` 30–95 % | `--card-a` | surface opacity |
| `gedge` 0–100 % | `--edge` | border light, top highlight, diagonal sheen |

Surfaces using it: cards, quick picks, search box, mini-player, tab bar, desktop player bar, sidebar, dialogs and sheets (opacity floored at 70%), the mini-player and tab bar (floored at about 58 to 60%) so text stays readable at the lowest opacity setting, toasts, the offline notice, and the live preview. With glass on, the page scrolls *under* the player and tab bar (`#main` spans the grid, padded by the measured `--chrome-h`), which is what gives the blur something to blur; with glass off the original stacked layout is restored. Light and Dark both work.

Fallbacks: the OS setting `prefers-reduced-transparency: reduce` forces solid surfaces (your setting is kept and the page says why); devices reporting ≤2 GB memory or ≤2 processors cap blur at 12 px; browsers without `backdrop-filter` raise surface opacity to at least 90%. Cards in lists use half the blur radius to limit the number of heavy layers.

The Appearance preview is the real `.prev` card, drawn by the same rules as everything else, on a stage of hard-edged colour shapes so the blur is visible.
