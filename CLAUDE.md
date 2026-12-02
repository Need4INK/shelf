# Shelf — notes for Claude

Shelf is an iPhone Home Screen PWA (baseline iPhone 12, also iPhone 17). Plain HTML/CSS/JS, classic `<script>` tags, no build step, no framework. One HTML page per screen; data in IndexedDB (`store.js`); service worker `sw.js` (cache-first).

## Rules
- The visuals ARE the product (castle, sky, weather, candle, pumpkins, cat, ghost, wand, steam, book letters, fairies, shelves). Never remove or visibly reduce an effect to gain speed. Optimise *how* it is drawn.
- Prefer invisible optimisations, then perceptual ones. A visible change needs the owner's explicit OK.
- Small, targeted changes; no rewrites, no new dependencies, no bundler.
- When a page's code changes, bump its `<meta name="app-version">` (and `APP_VERSION` in `home.js` for index.html) so phones pick up the update.
- Never change her saved data format without a migration; never risk losing books or covers.
- Show the diff and get approval before committing or pushing.

## How to work through the plan
Full review (findings F1–F18, details, test targets): https://claude.ai/artifact/A2jcruvf4KzoWVFqum33jP
Library ceiling: about 2,000 books.

When asked "what's next?": propose the first unticked item below (one line on what and why), wait for a yes, read only the files/functions listed, implement, show the diff, and after approval commit and tick the box in this file in the same commit. One item (or one listed batch) per chat.

## Plan (in order)
- [x] **F16** Backups & snapshots stream one cover at a time; snapshots read only the newest (`safety.js` snapshot/list/makeZip, `store.js` backupWithCovers, `zip.js` make)
- [x] **Smooth updates** Clear saved pictures only when art changed; fetch new art in the background and switch only when ready (`home.js` version check / dropCode, `sw.js`)
- [x] **F1 + F2** Home sky: cache static backdrop (sky gradient, far ridge, haze, hill body) and the castle composite; redraw only when the palette changes (`scene.js` draw, drawCastleImg, drawHills)
- [x] **F6 + F7** Fairies: no full-screen redraw while hidden/idle; halo fills only its bounding box (`fairies.js` animate, drawBackground)
- [x] **F10** Library: render only shelves near the screen (windowing); update single books in place; keep fairy peek working (`library.html` render, `fairies.js` pickPeekBook)
- [ ] **F15** Search: precomputed folded index, render first ~40 hits then more on scroll (`search.html` fold/score/render)
- [ ] **F11** Flatten each book's static layers (bake drop shadow into art, test removing filter/blend) (`book-frame.css`, `library.html` .slot .bk)
- [ ] **Small batch** F3 sun sprites, F4 moon cache, F5 one path for grass, F8 dust sprites, F9 time-based fairy motion (`scene.js`, `fairies.js`)
- [ ] **F14** Light list store for lists/Home (needs IndexedDB upgrade + migration) (`store.js`, `home.js`)
- [ ] **F17 + F18** Cover thumbnails for lists; lighter work on return to the app (`store.js` prepCover, `book-frame.js`, `home.js`, `scene.js` kick)
- [ ] **F12 + F13 + tidy** Scroll-mask overlay, fewer flicker writes, `unobserve` on rebuild, smaller touch icon
- [ ] **Smooth first launch** (before final release) Service worker downloads all files and pictures on first open; decode pictures off the main thread; intro stays until the art is ready (`sw.js` install, `intro.js`, `index.html`). Test: delete from Home Screen, re-add, open.

Measure on real iPhones (review section 7) before and after the bigger items.
