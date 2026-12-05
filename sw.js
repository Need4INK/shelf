// Shelf service worker.
// Everything of our own (pictures, fonts, page code) is shown straight from the phone's copy (instant, works offline).
// Page code is never swapped one file at a time: a new release is installed whole by update.js (Home and Add),
// so old and new files can't end up mixed. Pictures are still refreshed quietly in the background for next time.
// Update checks (?check=) and fresh fetches by the page (cache:'no-store') always go to the network.
const CACHE = 'shelf-v3';
const ASSET = /\.(png|jpe?g|webp|gif|svg|woff2?)$/i;

// Install: save every file the app needs (release.json lists them; made by tools/release.py), so every screen opens
// instantly and works offline from the start, the barcode scanner included. Only files not saved yet are fetched
// (newer versions are left to update.js). If one of our own files can't be downloaded, the install fails and
// changes nothing that already works: the old worker stays, and the phone tries again later.
self.addEventListener('install', e => e.waitUntil((async () => {
  const r = await fetch(new URL('release.json?check=' + Date.now(), location.href).href, { cache: 'no-store' });
  if (!r.ok) throw new Error('release.json');
  const man = await r.json(), c = await caches.open(CACHE);
  await Promise.all(Object.keys(man.files).map(async f => {
    const u = new URL(f, location.href), key = u.origin + u.pathname;
    if (await c.match(key)) return;
    const res = await fetch(u.href, { cache: 'no-cache' });
    if (!res.ok) throw new Error(u.pathname);
    await c.put(key, res);
  }));
  // outside files (scanner): saved now if possible; never block the install (update.js fills them in later)
  await Promise.all((man.external || []).map(async x => {
    try { if (!(await c.match(x, { ignoreVary: true }))) { const res = await fetch(x, { mode: 'cors' }); if (res.ok) await c.put(x, res); } } catch (err) {}
  }));
  await self.skipWaiting();
})()));
// only old Shelf caches (shelf-v1, shelf-v2…) are removed; others (e.g. 'shelf-sug', Home's suggestion covers) are kept
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => /^shelf-v\d+$/.test(k) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {
    // the page asked for the fresh file (update checks, update.js, refreshArt): go to the network, don't save here
    if (url.searchParams.has('check') || req.cache === 'no-store') { e.respondWith(fetch(req)); return; }
    const key = url.origin + url.pathname;          // one saved copy per file, whatever the ?query
    if (ASSET.test(url.pathname)) {
      e.respondWith(caches.open(CACHE).then(async c => {
        const hit = await c.match(key);
        // 'no-cache': always ask the server if the picture changed (cheap when it hasn't), so a new picture
        // isn't held back by the phone's 10-minute web cache
        const net = fetch(req, { cache: 'no-cache' }).catch(() => null);
        // the new copy is fully saved before the worker may stop (a half-done save could be lost)
        e.waitUntil(net.then(res => res && res.ok ? c.put(key, res.clone()) : null).catch(() => {}));
        if (hit) return hit;
        return (await net) || Response.error();
      }));
      return;
    }
    // page code: the saved copy (taps feel instant, works offline). Not refreshed here one file at a time: a new
    // release is installed whole by update.js. A file not saved yet comes from the web and is saved.
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(key);
      if (hit) return hit;
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) e.waitUntil(c.put(key, res.clone()).catch(() => {}));
      return res;
    }));
    return;
  }

  // Scanner library and Google Fonts (pinned / rarely change): saved copy first, so they work offline
  if (url.hostname === 'unpkg.com' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req, { ignoreVary: true });
      if (hit) return hit;
      // only a real, complete file is saved: an unreadable ('opaque') answer could be an error page, and saving it
      // would break the scanner for good (install and update.js save the scanner in a readable way)
      const res = await fetch(req); if (res.ok) e.waitUntil(c.put(req, res.clone()).catch(() => {})); return res;
    }));
  }
  // Everything else (book lookups, covers): straight to the network
});
