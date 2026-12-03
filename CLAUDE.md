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
Performance plan (review F1–F18 + smooth first launch) is fully done, Dec 2026 (last: 3809f4a, home-166). Review: https://claude.ai/artifact/A2jcruvf4KzoWVFqum33jP. Library ceiling: about 2,000 books.

## Next
No open plan items. New work: one small task per chat; read only the code it needs (`grep -n` first).

Measure on real iPhones (review section 7) before and after the bigger items.

## Measuring the intro
Open https://need4ink.github.io/shelf/#introperf in a new Safari tab (Low Power Mode off: it caps Safari at 30 fps). A report lists slow frames and what happened just before; Copy, paste into chat. Measure before guessing.
Found Dec 2026 (home-187): the launch stutter was Home's 0.45 s fade-in under the opaque intro. Keep big Home changes (fades, reveals) out of the intro: they cost frames and nobody sees them.
