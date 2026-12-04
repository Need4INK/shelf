// Shelf service worker.
// Everything of our own (pictures, fonts, page code) is shown straight from the phone's copy
// (instant, works offline) and refreshed quietly in the background for next time.
// Update checks (?check=) always go to the network.
// When Home sees a new app version it re-fetches the saved pictures and swaps in only the changed ones (see refreshArt in home.js).
// Fresh fetches made by the page itself (?check= or cache:'no-store') bypass the saved copy, so they really get the new file.
const CACHE = 'shelf-v3';
const ASSET = /\.(png|jpe?g|webp|gif|svg|woff2?)$/i;

// First open: save every file the app needs (pages, code, fonts, pictures) right away, so every screen opens
// instantly and works offline from the start. Only files not saved yet are fetched (updates are left to
// refreshArt/dropCode), and one failed download never blocks the rest.
const FILES = [
  './', 'index.html', 'library.html', 'search.html', 'add.html', 'book.html', 'backup.html', 'frame.html',
  'book-frame.css', 'home.css',
  'bookmagic.js', 'book-frame.js', 'cover-photo.js', 'fairies.js', 'home.js', 'homefx.js', 'intro.js',
  'nudge.js', 'safety.js', 'scene.js', 'store.js', 'undo.js', 'weather.js', 'zip.js',
  'intro.txt', 'quotes.json',
  ...['EBGaramond-400', 'EBGaramond-400i', 'EBGaramond-500', 'EBGaramond-600', 'EBGaramond-700',
      'IMFellEnglish', 'IMFellEnglishItalic', 'IMFellEnglishSC', 'Mali-600'].map(f => 'fonts/' + f + '.woff2'),
  ...['bar_bg.webp', 'bar_book.webp', 'book.png', 'book_ds.png', 'book_gold.png', 'book_shade.png', 'canopy.webp',
      'card_frame.webp', 'castle_day.webp', 'castle_lights_a.png', 'castle_lights_b.png', 'castle_shape.png', 'cat.png',
      'cover_blank.webp', 'frame.webp', 'genre_classic.webp', 'genre_fantasy.webp', 'genre_other.webp',
      'genre_romance.webp', 'genre_wiccan.webp', 'genres_bg.webp', 'ghost_body.png', 'ghost_heart.png',
      'ghost_heart_glow.png', 'hat.webp', 'ic_add.webp', 'ic_genres.webp', 'ic_latest.webp', 'ic_library.webp',
      'ic_search.webp', 'ic_wish.webp', 'icon.png', 'nook_bg.webp', 'nook_fg.webp', 'panel.jpg', 'pumpkin_glow.png',
      'pumpkin_icon.png', 'pumpkin_light.png', 'reading_bg.webp', 'reading_pk.webp', 'shelf_plank.webp',
      'tabbar.webp', 'tabbar_add.webp', 'tabbar_back.webp', 'wood_dark.webp'].map(f => 'img/' + f)
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(async f => {
    const u = new URL(f, location.href), key = u.origin + u.pathname;
    if (await c.match(key)) return;
    try { const res = await fetch(u.href, { cache: 'no-cache' }); if (res.ok) await c.put(key, res); } catch (err) {}
  }))));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {
    // the page asked for the fresh file (update checks, dropCode, refreshArt): go to the network, don't save here
    if (url.searchParams.has('check') || req.cache === 'no-store') { e.respondWith(fetch(req)); return; }
    const key = url.origin + url.pathname;          // one saved copy per file, whatever the ?query
    if (ASSET.test(url.pathname)) {
      e.respondWith(caches.open(CACHE).then(async c => {
        const hit = await c.match(key);
        // 'no-cache': always ask the server if the picture changed (cheap when it hasn't), so a new picture
        // isn't held back by the phone's 10-minute web cache
        const net = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) c.put(key, res.clone()); return res; }).catch(() => null);
        if (hit) { e.waitUntil(net); return hit; }
        return (await net) || Response.error();
      }));
      return;
    }
    // page code: the saved copy straight away (taps feel instant), fresh copy saved in the background
    // for next time. When Home/Add see a new version they refresh all saved code and reload (see dropCode).
    e.respondWith(caches.open(CACHE).then(async c => {
      const net = fetch(req, { cache: 'no-store' }).then(res => { if (res.ok) c.put(key, res.clone()); return res; });
      const hit = await c.match(key);
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    }));
    return;
  }

  // Scanner library and Google Fonts (pinned / rarely change): saved copy first, so they work offline
  if (url.hostname === 'unpkg.com' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req); if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res;
    }));
  }
  // Everything else (book lookups, covers): straight to the network
});
