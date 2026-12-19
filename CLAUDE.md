# Shelf — notes for Claude

Shelf is an iPhone Home Screen PWA (baseline iPhone 12, also iPhone 17). Plain HTML/CSS/JS, classic `<script>` tags, no build step, no framework. One HTML page per screen; data in IndexedDB (`store.js`); service worker `sw.js` (cache-first).

## Rules
- The visuals ARE the product (castle, sky, weather, candle, pumpkins, cat, ghost, wand, steam, book letters, fairies, shelves). Never remove or visibly reduce an effect to gain speed. Optimise *how* it is drawn.
- Prefer invisible optimisations, then perceptual ones. A visible change needs the owner's explicit OK.
- Small, targeted changes; no rewrites, no new dependencies, no bundler.
- When a page's code changes, bump its `<meta name="app-version">` (for index.html also `APP_VERSION` in `home.js`, keep them equal).
- Before every commit run `python3 tools/release.py` (rewrites `release.json`: every offline file + its SHA-256). Phones install a release only when every file matches (update.js, called by Home and Add); the service worker never swaps code one file at a time. A new file is included automatically; files to leave out go in SKIP in the script. Never edit `release.json` by hand.
- Every new Home effect must sign up to the test panel (`index.html#test`, test.js) with one line next to its own code: `self.TestPanel&&TestPanel.add('Name',{Label:()=>{…}},()=>{/*undo for Reset*/})` (a function returning true/false = on/off button). Without #test the line does nothing.
- Never change her saved data format without a migration; never risk losing books or covers.
- Show the diff and get approval before committing or pushing.
- Work happens on `dev`. `main` is live on her phone: change it only when the owner says "go live" (merge dev → main). All `v*-release` branches are frozen releases (locked on GitHub): never change them.

## Status
Performance plan (F1–F18) done Dec 2026; review: https://claude.ai/artifact/A2jcruvf4KzoWVFqum33jP. Ceiling ~2,000 books. No open plan items: one small task per chat; read only the code it needs (`grep -n` first).
Heat work, 4 Dec 2026 (home-200…207): night on Home on the iPhone 12 went from 41 fps to a steady 60, every effect kept. Keep these:
- Script is cheap (~2% of a core); heat comes from drawing and from the phone combining layers. Measure with #perf before changing.
- The glows (#glow, #faceGlow, #pkGlow, #pkLight, #wandGlow) change opacity almost every frame: they need `will-change:opacity` (own layer, only faded). Without it: ~47 fps at night. Never drop it.
- Sky split into stacked canvases, in paint order: #sky (sky, stars, sun/moon, clouds, far mountains, back fog), #skyFly (birds, dragons), #skyCastle, #skyHills (hills, still grass, edge shade), #skyMist (1/3 resolution), #skyFall (rain, snow). Each redrawn only when it changes.
- #sky, the castle's window lights and the book letters redraw 30×/s while calm; every frame while a dragon breathes fire, lightning, fast day, wand, or after a letter tap. Movement always uses real elapsed time. #sky60 = every frame, to compare.
- Dragon fire is additive ('lighter'): while one breathes fire, flyers are drawn on #sky, not #skyFly.
- Canvases with nothing to show are not wiped again (candle, pumpkin eyes); letters wipe only last frame's area.
- Grass is still by choice (owner, Dec 2026).

## Measuring the intro
Open https://need4ink.github.io/shelf/#introperf in a new Safari tab (Low Power Mode off: it caps Safari at 30 fps). A report lists slow frames and what happened just before; Copy, paste into chat. Measure before guessing.
Steady-state cost (loops, canvases redrawn): `index.html#perf`, `#perf-night`, `#perf-day-storm-60`, `library.html#perf` (see perf.js). Same Copy/paste flow; compare reports with each other. Also `-sky60`, `-glowold`, `-noglow`, `-noblend` (test only). Fair comparison: Safari (not Chrome), cool phone, runs back to back, Auto-Lock off; a run whose "recorded" time is above ~30.1 s was paused: discard it.
Found Dec 2026 (home-187): the launch stutter was Home's 0.45 s fade-in under the opaque intro. Keep big Home changes (fades, reveals) out of the intro: they cost frames and nobody sees them.
Intro is FINAL (home-237, 5 Dec 2026, owner: "I love it"; home-240: words puff out from their centre, his ask): the original spell rebuilt on a lighter engine (intro.js). Don't change it unless he asks. Home stays hidden under it until the closing mist is full. The strip under the clock shows the page colour, not the intro: intro.js keeps it in step with the mist (while Home shows, few writes: each one repaints Home). Details: project note animated-home.md.
