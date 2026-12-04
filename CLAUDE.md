# Shelf — notes for Claude

Shelf is an iPhone Home Screen PWA (baseline iPhone 12, also iPhone 17). Plain HTML/CSS/JS, classic `<script>` tags, no build step, no framework. One HTML page per screen; data in IndexedDB (`store.js`); service worker `sw.js` (cache-first).

## Rules
- The visuals ARE the product (castle, sky, weather, candle, pumpkins, cat, ghost, wand, steam, book letters, fairies, shelves). Never remove or visibly reduce an effect to gain speed. Optimise *how* it is drawn.
- Prefer invisible optimisations, then perceptual ones. A visible change needs the owner's explicit OK.
- Small, targeted changes; no rewrites, no new dependencies, no bundler.
- When a page's code changes, bump its `<meta name="app-version">` (and `APP_VERSION` in `home.js` for index.html) so phones pick up the update.
- Never change her saved data format without a migration; never risk losing books or covers.
- Show the diff and get approval before committing or pushing.

## Status
Performance plan (F1–F18) done Dec 2026; review: https://claude.ai/artifact/A2jcruvf4KzoWVFqum33jP. Ceiling ~2,000 books. No open plan items: one small task per chat; read only the code it needs (`grep -n` first).

## Measuring the intro
Open https://need4ink.github.io/shelf/#introperf in a new Safari tab (Low Power Mode off: it caps Safari at 30 fps). A report lists slow frames and what happened just before; Copy, paste into chat. Measure before guessing.
Steady-state cost (loops, canvases redrawn): `index.html#perf`, `#perf-night`, `#perf-day-storm-60`, `library.html#perf` (see perf.js). Same Copy/paste flow; compare reports with each other.
Found Dec 2026 (home-187): the launch stutter was Home's 0.45 s fade-in under the opaque intro. Keep big Home changes (fades, reveals) out of the intro: they cost frames and nobody sees them.
