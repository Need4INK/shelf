/* Book storage on this phone (IndexedDB): the books, plus their covers downloaded as pictures.
   Shared by every page. Load before book-frame.js.
   Store.all() · get(id) · put(book[, mine]) · remove(id) · unremove(book)
   Store.restore(data, covers, mode) — one transaction; merge: newest edit wins; replace: becomes the backup
   Store.backupWithCovers() → { data, covers: Map id → Blob, missing } · health() · writeErrors() (failed saves)
   Covers: no web links are ever kept. book.cover = 'pic:<time>' when a picture is saved on the phone, '' = plain mushroom cover.
   Store.findCover(book) → { blob, color } | null (Open Library by ISBN, then Google Books; 5 s in all; only what really downloads)
   Store.autoCover(id, found) · keepCover(id, blob) · prepCover(blob) · coverURL(id) · release(id) · finding(id) · onChange(fn)
   First run copies the old list (localStorage 'shelf.books.v1') in; the old copy is left untouched.
   Store.thumbURL(id, stamp) → small copy of the cover for lists (made once, kept on the phone; never in backups)
   Store.list() → light copies of the books (LIGHT fields only) for Home/lists; kept in step with 'books' in the same
   transactions; if the two ever disagree it is rebuilt from 'books' (the full records stay the source of truth). */
/* the only genres (Home "Collections by Genre"); anything else counts as Other */
const GENRES = ['Wiccan Fantasy', 'Fantasy', 'Romance', 'Classic', 'Other'];
/* best guess from the book's online info (subjects, title, description, year) */
function guessGenre(b) {
  const subj = [].concat(b.subjects || [], b.categories || []).join(' ').toLowerCase();
  const t = [subj, b.title, b.subtitle, b.description].join(' ').toLowerCase();
  const yr = +(String(b.published || '').match(/\d{4}/) || [0])[0];
  if (/\b(witch|witches|witchcraft|wicca|wiccan|coven|grimoire|pagan|hex|hexes)\b/.test(t)) return 'Wiccan Fantasy';
  if (/\bclassics?\b/.test(subj) || (yr && yr < 1930)) return 'Classic';
  if (/\b(romance|romantic|love stor)/.test(t)) return 'Romance';
  if (/\b(fantasy|fantastic fiction|dragons?|magic|wizards?|fairies|faeries|fae|elves|sorcer\w*|mythical|fairy tales?)\b/.test(t)) return 'Fantasy';
  return 'Other';
}

const Store = (() => {
  const OLD = 'shelf.books.v1', DONE = 'shelf.idb.migrated', GONE = 'shelf.removed', DEMO = 'shelf.demoCleaned';
  const chan = 'BroadcastChannel' in self ? new BroadcastChannel('shelf') : null;
  let dbp = null;
  const DBV = 3;

  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  /* every change is one transaction: done only when the phone confirms it (oncomplete); a failed or cut-off write
     rejects, changes nothing, and is noted in 'shelf.writeErrors' (Backup page → Database health) */
  const ERR = 'shelf.writeErrors', CHG = 'shelf.changes';
  function logErr(where, e) {
    try { const a = JSON.parse(localStorage.getItem(ERR) || '[]'); a.push({ at: Date.now(), where: String(where), msg: String((e && (e.name || e.message)) || e || 'aborted') });
      localStorage.setItem(ERR, JSON.stringify(a.slice(-20))); } catch (x) {}
  }
  function tx1(db, stores, mode, fn, quiet) {
    const rw = mode === 'readwrite' && !quiet;   // quiet: the app's own upkeep (light list), not a change she made
    return new Promise((res, rej) => {
      let t; try { t = db.transaction(stores, mode); } catch (e) { if (rw) logErr(stores, e); rej(e); return; }
      let out, r, own = null;   // own: our code failed and aborted on purpose (not a lost connection)
      try { r = fn(t); } catch (e) { own = e; try { t.abort(); } catch (x) {} }
      Promise.resolve(r).then(v => { out = v; }, e => { own = e || new Error('failed'); try { t.abort(); } catch (x) {} });
      t.oncomplete = () => { if (rw) counted(); res(out); };
      t.onerror = () => rej(t.error || new Error('write failed'));
      t.onabort = () => { if (rw) logErr(stores, t.error); rej(own || t.error || Object.assign(new Error('write cut off'), { name: 'AbortError' })); };
    });
  }
  /* iOS can drop the connection (often after the app sat in the background): the read or write is tried once more on a
     fresh connection; if that fails too, the "restart Shelf" message is shown. Never falls back to an old copy. */
  const lost = e => !!e && (/^(InvalidStateError|UnknownError|AbortError)$/.test(e.name) || /connection|closing|closed|lost/i.test(e.message || ''));
  async function tx(db, stores, mode, fn, quiet, once) {
    try { return await tx1(db, stores, mode, fn, quiet); }
    catch (e) { if (once || !lost(e)) throw e; }
    drop(db);
    const db2 = await open();   // if this fails, open() shows the message itself
    try { return await tx1(db2, stores, mode, fn, quiet); }
    catch (e) { if (lost(e)) broken(); throw e; }
  }
  /* forget a dropped connection, so the next open() makes a new one */
  let cur = null;
  function drop(db) { if (db && cur === db) { cur = null; dbp = null; } try { db && db.close(); } catch (e) {} }
  /* nothing works without the database: say so plainly (once), instead of showing an old or empty list */
  function broken() {
    if (typeof document === 'undefined' || document.getElementById('dbLost')) return;
    const show = () => { if (document.getElementById('dbLost')) return;
      // same painted card as the Book/Add/Backup pages: purple panel + gold rim with leaf sprigs, gold pill button
      const css = document.createElement('style');
      css.textContent = `@font-face{font-family:"EB Garamond";font-weight:400;src:url(fonts/EBGaramond-400.woff2) format("woff2")}
@font-face{font-family:"EB Garamond";font-weight:600;src:url(fonts/EBGaramond-600.woff2) format("woff2")}
@font-face{font-family:"IM Fell English SC";src:url(fonts/IMFellEnglishSC.woff2) format("woff2")}
#dbLost{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(8,2,12,.7);opacity:0;transition:opacity .25s}
#dbLost.on{opacity:1}
#dbLost .box{position:relative;width:100%;max-width:340px;box-sizing:border-box;padding:30px 30px 28px;border-radius:24px;text-align:center;color:#f3e3c3;
 background:linear-gradient(rgba(40,8,46,.25),rgba(20,4,26,.45)),url(img/panel.jpg) center/cover;box-shadow:0 12px 30px rgba(0,0,0,.6),inset 0 0 30px rgba(0,0,0,.4)}
#dbLost .box::before{content:"";position:absolute;inset:0;pointer-events:none;border-style:solid;border-color:transparent;border-width:42px;border-image:url(img/card_frame.webp) 190 stretch}
#dbLost .box>*{position:relative;z-index:1}
#dbLost h2{margin:0 0 8px;font:400 23px "IM Fell English SC",Georgia,serif;color:#f1cf7c}
#dbLost p{margin:0 0 18px;font:400 17px/1.35 "EB Garamond",Georgia,serif;opacity:.9}
#dbLost button{display:block;width:100%;box-sizing:border-box;padding:12px;border:0;border-radius:999px;font:600 18px "EB Garamond",Georgia,serif;cursor:pointer;
 color:#2a1410;background:linear-gradient(180deg,#f3d29a,#d9a066);box-shadow:0 3px 8px rgba(0,0,0,.5)}`;
      document.head.appendChild(css);
      const d = document.createElement('div'); d.id = 'dbLost'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', 'Can\u2019t open your books');
      d.innerHTML = '<div class="box"><h2>Can\u2019t open your books</h2><p>Restart Shelf: close it fully (swipe it away) and open it again.</p><button>Try again</button></div>';
      d.querySelector('button').onclick = () => location.reload();
      document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on'))); };
    try { document.body ? show() : document.addEventListener('DOMContentLoaded', show, { once: true }); } catch (e) {}
  }
  /* automatic snapshots (safety.js, loaded only when one is due): about once a day when the app is opened and something
     changed, or after 50 changes */
  function counted() {
    let n = 0; try { n = (+localStorage.getItem(CHG) || 0) + 1; localStorage.setItem(CHG, n);
      localStorage.setItem('backup.changes', (+localStorage.getItem('backup.changes') || 0) + 1); } catch (e) {}   // changes since the last backup file (Home note)
    if (n >= 50) snapDue();
  }
  function snapDue() {
    if (typeof document === 'undefined') return;
    let last = 0, n = 0; try { last = +localStorage.getItem('shelf.snapAt') || 0; n = +localStorage.getItem(CHG) || 0; } catch (e) { return; }
    if (!(n >= 50 || (Date.now() - last >= 864e5 && (n > 0 || !last)))) return;
    clearTimeout(snapDue.t); snapDue.t = setTimeout(() => {
      const has = () => typeof Safety !== 'undefined', go = () => { if (has()) Safety.auto().catch(() => {}); };
      if (has()) return go();
      if (document.querySelector('script[src="safety.js"]')) return;   // still loading
      const sc = document.createElement('script'); sc.src = 'safety.js'; sc.onload = go; document.head.appendChild(sc);
    }, 6000);
  }
  /* ask once (then at most weekly while not granted) that the phone never clears the books; the answer is kept for the Backup page */
  function protect() {
    const st = navigator.storage; if (!st || !st.persisted) return;
    let k = {}; try { k = JSON.parse(localStorage.getItem('shelf.persist') || '{}') || {}; } catch (e) {}
    const keep = () => { try { localStorage.setItem('shelf.persist', JSON.stringify(k)); } catch (e) {} };
    st.persisted().then(p => {
      k.granted = p; k.checked = Date.now();
      if (p || !st.persist || k.asked > Date.now() - 7 * 864e5) return keep();
      k.asked = Date.now(); keep();
      return st.persist().then(g => { k.granted = g; keep(); });
    }).catch(() => {});
  }
  /* the light list: only what Home and the lists show (no description, subjects, notes…) */
  const LIGHT = ['id', 'title', 'authors', 'status', 'added', 'edited', 'genre', 'cover', 'color'];
  const light = b => { const o = {}; for (const k of LIGHT) if (b[k] !== undefined) o[k] = b[k]; return o; };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function oldBooks() { try { const a = JSON.parse(localStorage.getItem(OLD) || '[]'); return Array.isArray(a) ? a.filter(Boolean) : []; } catch (e) { return []; } }

  async function migrate(db) {
    let done = null; try { done = localStorage.getItem(DONE); } catch (e) {}
    if (done) return db;
    const old = oldBooks();
    await tx(db, ['books', 'list'], 'readwrite', t => {
      const s = t.objectStore('books'), l = t.objectStore('list');
      for (const b of old) { if (!b.id) b.id = newId(); if (b.status !== 'wishlist') b.status = 'owned'; s.put(b); l.put(light(b)); }
    }, false, true);
    try { localStorage.setItem(DONE, String(Date.now())); } catch (e) {}
    return db;
  }
  function open() {
    if (!dbp) {
      const once = () => new Promise((res, rej) => {
        const r = indexedDB.open('shelf', DBV);
        /* v1: books + covers. v2 adds 'list' (light copies), filled from the books inside the upgrade itself — all or nothing;
           the books and covers are only read, never changed. v3 adds 'thumbs' (empty; small covers are made when first shown) */
        r.onupgradeneeded = e => { const d = r.result;
          if (e.oldVersion < 1) { d.createObjectStore('books', { keyPath: 'id' }); d.createObjectStore('covers'); }
          if (e.oldVersion < 2) { const l = d.createObjectStore('list', { keyPath: 'id' });
            if (e.oldVersion >= 1) r.transaction.objectStore('books').openCursor().onsuccess = ev => { const c = ev.target.result; if (c) { l.put(light(c.value)); c.continue(); } }; }
          if (e.oldVersion < 3) d.createObjectStore('thumbs');
        };
        r.onblocked = () => logErr('open', 'upgrade waiting for another open page');
        r.onsuccess = () => { const db = r.result; cur = db;
          db.onversionchange = () => { db.close(); if (cur === db) { cur = null; dbp = null; } };   // a newer version may upgrade
          db.onclose = () => { if (cur === db) { cur = null; dbp = null; } };   // iOS dropped it: the next use opens a new one
          res(db); };
        r.onerror = () => rej(r.error);
      }).then(migrate).then(cleanDemo);
      // can't open: try once more; still no → the "restart Shelf" message
      const p = dbp = once().catch(e => { logErr('open', e); return once(); });
      p.then(() => { protect(); snapDue(); }, e => { if (dbp === p) dbp = null; logErr('open', e); broken(); });
    }
    return dbp;
  }

  /* removed books leave a note (id → when), so a backup saved before can't bring them back */
  function gone() { try { return JSON.parse(localStorage.getItem(GONE) || '{}') || {}; } catch (e) { return {}; } }
  function setGone(m) { try { localStorage.setItem(GONE, JSON.stringify(m)); } catch (e) {} }
  /* one time: take out the 25 sample books (demo-01…25) */
  async function cleanDemo(db) {
    let done = null; try { done = localStorage.getItem(DEMO); } catch (e) {}
    // she wants the sample books back via Restore (28 Nov): forget the automatic removal notes once
    let freed = null; try { freed = localStorage.getItem('shelf.demoFreed'); } catch (e) {}
    if (!freed) { const m = gone(); Object.keys(m).forEach(id => { if (/^demo-/.test(id)) delete m[id]; }); setGone(m);
      try { localStorage.setItem('shelf.demoFreed', '1'); localStorage.setItem(DEMO, String(Date.now())); } catch (e) {} return db; }
    if (done) return db;
    const ids = (await tx(db, 'books', 'readonly', t => req(t.objectStore('books').getAllKeys()), false, true)).filter(id => /^demo-/.test(id));
    if (ids.length) {
      await tx(db, ['books', 'covers', 'list', 'thumbs'], 'readwrite', t => ids.forEach(id => { t.objectStore('books').delete(id); t.objectStore('covers').delete(id); t.objectStore('list').delete(id); t.objectStore('thumbs').delete(id); }), false, true);
      const m = gone(), now = Date.now(); ids.forEach(id => m[id] = now); setGone(m);
    }
    try { localStorage.setItem(DEMO, String(Date.now())); } catch (e) {}
    if (ids.length) setTimeout(changed, 0);
    return db;
  }

  const listeners = [];
  /* every change also leaves a time mark, so a page coming back can tell if anything changed while it slept */
  const CAT = 'shelf.changedAt';
  function changed() { try { localStorage.setItem(CAT, String(Date.now())); } catch (e) {} if (chan) chan.postMessage('changed'); }
  function changedAt() { try { return localStorage.getItem(CAT) || ''; } catch (e) { return ''; } }
  if (chan) chan.onmessage = () => listeners.forEach(f => f());

  async function all() { const db = await open(); return tx(db, 'books', 'readonly', t => req(t.objectStore('books').getAll())); }
  /* Home/lists: the light copies; rebuilt from the books if the counts differ (or the list can't be read) */
  async function list() {
    const db = await open();   // no old-list fallback: a failure shows the "restart Shelf" message
    try {
      const got = await tx(db, ['books', 'list'], 'readonly', t => Promise.all([req(t.objectStore('books').count()), req(t.objectStore('list').count())])
        .then(([nb, nl]) => nb === nl ? req(t.objectStore('list').getAll()) : null));
      if (got) return got;
    } catch (e) {}
    const full = await all(), ls = full.map(light);
    tx(db, 'list', 'readwrite', t => { const l = t.objectStore('list'); l.clear(); ls.forEach(b => l.put(b)); }, true).catch(() => {});
    return ls;
  }
  async function get(id) { const db = await open(); return tx(db, 'books', 'readonly', t => req(t.objectStore('books').get(id))); }
  /* mine = an edit she made (stamps the time); false for the app's own tidy-ups (cover colour, guessed genre) */
  async function put(b, mine = true) {
    if (!b.id) b.id = newId(); if (mine) b.edited = Date.now();
    // a cover picture is never lost to an older copy of the book (one opened before its cover arrived)
    const db = await open(); await tx(db, ['books', 'list'], 'readwrite', t => req(t.objectStore('books').get(b.id)).then(x => {
      if (x && hasPic(x.cover) && !hasPic(b.cover)) { b.cover = x.cover; if (x.color) b.color = x.color; else delete b.color; }
      t.objectStore('books').put(b); t.objectStore('list').put(light(b)); }));
    const m = gone(); if (m[b.id]) { delete m[b.id]; setGone(m); }
    changed(); return b;
  }
  async function remove(id) {
    const db = await open(), was = await get(id).catch(() => null), keepPhoto = was && hasPic(was.cover);   // the picture stays for Undo
    await tx(db, ['books', 'covers', 'list', 'thumbs'], 'readwrite', t => { t.objectStore('books').delete(id); t.objectStore('list').delete(id); if (!keepPhoto) { t.objectStore('covers').delete(id); t.objectStore('thumbs').delete(id); } });
    const m = gone(); m[id] = Date.now(); setGone(m);
    forget(id); changed();
  }
  /* Undo: put the removed book back exactly as it was */
  async function unremove(b) { await put(b, false); }

  /* the .zip backup: the books + their saved cover pictures, so a restore needs no internet */
  const FORMAT = 3;   // backups from before the no-links covers (format 1) are not accepted
  const FORMATS = [2, 3];   // 3 = 2 + manifest.json with checksums (safety.js); same backup.json inside
  async function backupWithCovers() {
    const db = await open();
    /* only the covers books use, fetched by id (not every stored picture at once) */
    const [books, blobs] = await tx(db, ['books', 'covers'], 'readonly', t => req(t.objectStore('books').getAll()).then(books => {
      const cs = t.objectStore('covers');
      return Promise.all(books.map(b => hasPic(b.cover) ? req(cs.get(b.id)) : null)).then(blobs => [books, blobs]);
    }));
    const covers = new Map();
    let missing = 0;
    books.forEach((b, i) => { if (!hasPic(b.cover)) return; if (blobs[i]) covers.set(b.id, blobs[i]); else missing++; });
    return { data: { app: 'shelf', format: FORMAT, saved: Date.now(), books, removed: gone() }, covers, missing };
  }
  /* restore — all or nothing: books, covers and removals go in ONE transaction, so a failure changes nothing.
     mode 'merge': for each book the newest edit wins; books without an edit time lose to the phone's copy; removed stay removed.
     mode 'replace': the collection becomes exactly the backup.
     covers: id → picture; used for the books taken from the backup, and for books here that have no cover saved */
  async function restore(data, covers, mode = 'merge') {
    const list = data && FORMATS.includes(data.format) && Array.isArray(data.books) ? data.books.filter(b => b && b.id) : null;
    if (!list) throw new Error('not a backup');
    covers = covers || new Map();
    const theirGone = data.removed || {};
    const fix = b => { if (b.status !== 'wishlist') b.status = 'owned'; if (!GENRES.includes(b.genre)) b.genre = guessGenre(b);
      if (!hasPic(b.cover) || !covers.has(b.id)) { b.cover = ''; delete b.color; } return b; };
    const db = await open();
    if (mode === 'replace') {
      list.forEach(fix);
      await tx(db, ['books', 'covers', 'list', 'thumbs'], 'readwrite', t => { const bs = t.objectStore('books'), cs = t.objectStore('covers'), ls = t.objectStore('list'); bs.clear(); cs.clear(); ls.clear(); t.objectStore('thumbs').clear();
        list.forEach(b => { bs.put(b); ls.put(light(b)); if (b.cover) cs.put(covers.get(b.id), b.id); }); });
      const g = {}; for (const id in theirGone) g[id] = +theirGone[id] || 0; setGone(g);
      [...urls.keys()].forEach(forget); changed();
      return { added: list.length, updated: 0, removed: 0, keptAway: 0, replaced: true };
    }
    const mine = new Map((await all()).map(b => [b.id, b])), myGone = gone();
    const put_ = [], del = [], n = { added: 0, updated: 0, removed: 0, keptAway: 0 };
    for (const b of list) {
      const have = mine.get(b.id), t = b.edited || 0;
      if (have) { if (t > (have.edited || 0)) { put_.push(b); n.updated++; } }
      else if (myGone[b.id] && myGone[b.id] >= t) n.keptAway++;
      else { put_.push(b); n.added++; delete myGone[b.id]; }
    }
    const taken = new Set(put_.map(b => b.id));
    for (const id in theirGone) {
      const have = mine.get(id), when = +theirGone[id] || 0;
      if (have && (have.edited || 0) < when && !taken.has(id)) { del.push(id); n.removed++; }
      if (!have && !taken.has(id)) myGone[id] = Math.max(myGone[id] || 0, when);
    }
    // backup's copy has no usable cover but the phone's has one: keep the phone's cover (only if its picture is really saved; checked below)
    const keepPic = new Map();
    put_.forEach(b => { const have = mine.get(b.id); if (have && hasPic(have.cover) && !(hasPic(b.cover) && covers.has(b.id))) keepPic.set(b.id, have); });
    put_.forEach(fix);
    // books kept from the phone that have no cover saved yet: fill it from the backup (only if it is the same cover)
    const fill = list.filter(b => !taken.has(b.id) && covers.has(b.id) && mine.has(b.id) && hasPic(mine.get(b.id).cover) && mine.get(b.id).cover === b.cover);
    await tx(db, ['books', 'covers', 'list', 'thumbs'], 'readwrite', t => {
      const bs = t.objectStore('books'), cs = t.objectStore('covers'), ls = t.objectStore('list'), th = t.objectStore('thumbs');
      const save = b => { bs.put(b); ls.put(light(b)); th.delete(b.id); };
      put_.forEach(b => { if (keepPic.has(b.id)) return; save(b); if (b.cover) cs.put(covers.get(b.id), b.id); });
      del.forEach(id => { bs.delete(id); ls.delete(id); cs.delete(id); th.delete(id); });
      return Promise.all([
        ...[...keepPic].map(([id, have]) => req(cs.count(id)).then(c => {
          const b = put_.find(x => x.id === id);
          if (c) { b.cover = have.cover; if (have.color) b.color = have.color; else delete b.color; }
          save(b);
        })),
        ...fill.map(b => req(cs.count(b.id)).then(c => { if (!c) cs.put(covers.get(b.id), b.id); }))
      ]);
    });
    del.forEach(id => { myGone[id] = +theirGone[id]; forget(id); }); put_.forEach(b => forget(b.id)); fill.forEach(b => forget(b.id));
    setGone(myGone); changed();
    return n;
  }
  /* Backup page: quick check that every saved cover is really there; and the failed-write notes */
  async function health() {
    const db = await open();
    const [bs, ks] = await tx(db, ['books', 'covers'], 'readonly', t => Promise.all([req(t.objectStore('books').getAll()), req(t.objectStore('covers').getAllKeys())]));
    const k = new Set(ks);
    return { books: bs.length, covers: bs.filter(b => hasPic(b.cover) && k.has(b.id)).length, missing: bs.filter(b => hasPic(b.cover) && !k.has(b.id)).length };
  }
  function writeErrors() { try { return JSON.parse(localStorage.getItem(ERR) || '[]') || []; } catch (e) { return []; } }
  function clearWriteErrors() { try { localStorage.removeItem(ERR); } catch (e) {} }
  /* covers kept on the phone, shown through object URLs (one per book, released when scrolled far away) */
  const urls = new Map();
  function forget(id) { for (const k of [id, 't:' + id]) { const u = urls.get(k); if (u) URL.revokeObjectURL(u); urls.delete(k); } }
  async function coverURL(id) {
    if (!id) return null;
    if (urls.has(id)) return urls.get(id);
    try {
      const db = await open(), blob = await tx(db, 'covers', 'readonly', t => req(t.objectStore('covers').get(id)));
      if (!blob) return null;
      if (urls.has(id)) return urls.get(id);
      const u = URL.createObjectURL(blob); urls.set(id, u); return u;
    } catch (e) { return null; }
  }
  const hasPic = u => /^pic:/.test(u || '');
  async function setCover(id, blob) {
    const db = await open(); await tx(db, ['covers', 'thumbs'], 'readwrite', t => { t.objectStore('covers').put(blob, id); t.objectStore('thumbs').delete(id); });
    forget(id); changed();
  }
  async function dropCover(id) {
    const db = await open(); await tx(db, ['covers', 'thumbs'], 'readwrite', t => { t.objectStore('covers').delete(id); t.objectStore('thumbs').delete(id); });
    forget(id); changed();
  }
  async function getCoverBlob(id) { const db = await open(); return tx(db, 'covers', 'readonly', t => req(t.objectStore('covers').get(id))); }
  const release = forget;   // lists: free the memory of a cover scrolled far away

  /* every saved cover (download or her photo): fits 400 × 600, JPEG .75 (lower down to .5 to stay ≤ 50 KB), proportions kept; frame colour picked once here */
  const CW = 400, CH = 600, CQ = .75, CAP = 50 * 1024;
  async function prepCover(blob) {
    const im = await createImageBitmap(blob);
    try {
      if (im.width < 20 || im.height < 20) return null;          // a "no cover" pixel
      const k = Math.min(1, CW / im.width, CH / im.height);
      const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
      let color = null; try { color = typeof coverColor === 'function' ? coverColor(c) : null; } catch (e) {}
      const thumb = await shrink(c);
      // already the right size and light: keep it, no second JPEG pass
      if (k === 1 && blob.type === 'image/jpeg' && blob.size <= CAP) return { blob, color, thumb };
      // .75 first; grainy camera photos come out heavy → a little lower quality until it fits 50 KB (never below .5)
      let out = null;
      for (const q of [CQ, .65, .55, .5]) { const b = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (b) out = b; if (out && out.size <= CAP) break; }
      return out ? { blob: out, color, thumb } : null;
    } finally { if (im.close) im.close(); }
  }
  /* the small copy for lists: still covers a 260 × 390 spot (Library frames are ≤ 252 × 343 phone pixels), so it looks
     the same there with about 60% less picture memory. null = the cover is already that small (lists use it as it is). */
  const TW = 260, TH = 390, TQ = .8;
  async function shrink(src) {
    const k = Math.min(1, Math.max(TW / src.width, TH / src.height));
    if (k > .9) return null;
    const c = document.createElement('canvas'); c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', TQ)); c.width = c.height = 0;
    return b || null;
  }
  /* stamp = the book's cover mark ('pic:…'): a small copy made for another picture is never used */
  const keepThumb = (db, id, stamp, thumb) => tx(db, 'thumbs', 'readwrite', t => { t.objectStore('thumbs').put({ stamp, blob: thumb }, id); }, true).catch(() => {});
  let thumbQ = Promise.resolve();   // older covers get their small copy when first shown, one at a time
  async function thumbURL(id, stamp) {
    if (!id || !hasPic(stamp)) return null;
    const k = 't:' + id; if (urls.has(k)) return urls.get(k);
    try {
      const db = await open(); let t = await tx(db, 'thumbs', 'readonly', t => req(t.objectStore('thumbs').get(id)));
      if (!t || t.stamp !== stamp) {
        t = await (thumbQ = thumbQ.then(async () => {
          const full = await getCoverBlob(id); if (!full) return null;
          const im = await createImageBitmap(full); let thumb = null;
          try { thumb = await shrink(im); } finally { if (im.close) im.close(); }
          await keepThumb(db, id, stamp, thumb); return { stamp, blob: thumb };
        }).catch(() => null));
      }
      if (!t || !t.blob) return coverURL(id);
      if (urls.has(k)) return urls.get(k);
      const u = URL.createObjectURL(t.blob); urls.set(k, u); return u;
    } catch (e) { return coverURL(id); }
  }
  /* save a picture as the book's cover (her photo, or a download) */
  async function keepCover(id, blob, color) {
    let p = color !== undefined ? { blob, color } : await prepCover(blob); if (!p) return null;
    await setCover(id, p.blob);
    const k = await get(id); if (!k) return null;
    k.cover = 'pic:' + Date.now(); if (p.color) k.color = p.color; else delete k.color;
    await put(k, false);
    if (p.thumb !== undefined) await keepThumb(await open(), id, k.cover, p.thumb);
    announce(k); return k;
  }

  /* find a cover online: first source that really downloads wins; all sources share one 5 s limit */
  const FIND_MS = 5000;
  const gbBig = u => u.replace(/^http:/, 'https:').replace(/&edge=curl/, '');
  async function findCover(b) {
    const until = Date.now() + FIND_MS, ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), FIND_MS);
    const left = () => until - Date.now() > 50;
    const grab = async u => {
      try { const r = await fetch(u, { mode: 'cors', signal: ctl.signal }); if (!r.ok) return null;
        const bl = await r.blob(); if (!/^image\//.test(bl.type) || bl.size < 1000) return null;
        return await prepCover(bl);
      } catch (e) { return null; }
    };
    const isbns = [b.isbn13, b.isbn10].filter(Boolean);
    try {
      if (b.olCover && left()) { const p = await grab(`https://covers.openlibrary.org/b/id/${b.olCover}-L.jpg?default=false`); if (p) return p; }   // the cover she saw on Home
      for (const i of isbns) { if (!left()) return null; const p = await grab(`https://covers.openlibrary.org/b/isbn/${i}-L.jpg?default=false`); if (p) return p; }
      if (b.gbCover && left()) { const p = await grab(gbBig(b.gbCover)); if (p) return p; }   // Google's picture from the lookup just done
      if (b.title && left()) {   // Open Library by title and author: the book's best-known cover, not just this edition's
        try { const r = await fetch('https://openlibrary.org/search.json?limit=1&fields=cover_i&title=' + encodeURIComponent(b.title) + ((b.authors || [])[0] ? '&author=' + encodeURIComponent(b.authors[0]) : ''), { signal: ctl.signal });
          const d = r.ok ? await r.json() : null, c = d && d.docs && d.docs[0] && d.docs[0].cover_i;
          if (c && left()) { const p = await grab(`https://covers.openlibrary.org/b/id/${c}-L.jpg?default=false`); if (p) return p; } } catch (e) {}
      }
      const qs = b.gbCover ? [] : isbns.map(i => 'isbn:' + i);
      if (b.title) qs.push('intitle:' + b.title + ((b.authors || [])[0] ? ' inauthor:' + b.authors[0] : ''));
      for (const q of qs) {
        if (!left()) return null;
        let v = null;
        try { const r = await fetch('https://www.googleapis.com/books/v1/volumes?maxResults=1&q=' + encodeURIComponent(q), { signal: ctl.signal });
          if (r.ok) { const d = await r.json(); v = d.items && d.items[0] && d.items[0].volumeInfo; } } catch (e) {}
        const l = v && v.imageLinks; const u = l && (l.thumbnail || l.smallThumbnail); if (!u) continue;
        const p = await grab(gbBig(u)); if (p) return p;
      }
      return null;
    } finally { clearTimeout(timer); }
  }
  /* "finding cover…" on the cover spot while a download runs (remembered for this visit, so other pages show it too) */
  const FKEY = 'shelf.finding';
  const fmap = () => { try { return JSON.parse(sessionStorage.getItem(FKEY) || '{}') || {}; } catch (e) { return {}; } };
  const fset = m => { try { sessionStorage.setItem(FKEY, JSON.stringify(m)); } catch (e) {} };
  function finding(id) { const t = fmap()[id]; return t && t > Date.now() ? t : 0; }
  function announce(b) { try { document.dispatchEvent(new CustomEvent('shelf-cover', { detail: b })); } catch (e) {} }
  /* the book is already saved; its cover comes later. found: findCover's promise. Her photo set meanwhile wins. */
  const running = new Set();
  async function autoCover(id, found, until) {
    const m = fmap(); m[id] = until || Date.now() + FIND_MS; fset(m); running.add(id);
    let p = null; try { p = await found; } catch (e) {}
    const done = () => { const m = fmap(); delete m[id]; fset(m); };
    let k = null;
    // one transaction: read the book and write the picture together, so her photo saved meanwhile is never overwritten
    try { const db = await open(); k = await tx(db, ['books', 'covers', 'list', 'thumbs'], 'readwrite', t => req(t.objectStore('books').get(id)).then(x => {
      if (!p || !x || hasPic(x.cover)) return x;
      x.cover = 'pic:' + Date.now(); if (p.color) x.color = p.color; else delete x.color;
      t.objectStore('covers').put(p.blob, id); t.objectStore('books').put(x); t.objectStore('list').put(light(x));
      if (p.thumb !== undefined) t.objectStore('thumbs').put({ stamp: x.cover, blob: p.thumb }, id); else t.objectStore('thumbs').delete(id);
      x.got = 1; return x; })); } catch (e) {}
    const ok = !!(k && k.got); if (k) delete k.got;
    running.delete(id); done(); if (ok) { forget(id); changed(); } if (k) announce(k); return ok;
  }
  /* she left the page that was downloading (e.g. Open book right after Add): carry on here, within the same 5 s */
  function resume(b) {
    const t = b && b.id && finding(b.id); if (!t || running.has(b.id)) return;
    autoCover(b.id, Promise.race([findCover(b), new Promise(r => setTimeout(() => r(null), t - Date.now()))]), t);
  }

  return { all, list, get, put, remove, unremove, backupWithCovers, restore, health, writeErrors, clearWriteErrors, gone, DB_VERSION: DBV, coverURL, thumbURL, release, setCover, dropCover, hasPic, getCoverBlob, prepCover, keepCover, findCover, autoCover, resume, finding, changedAt, onChange: f => listeners.push(f) };
})();

/* Sideways phone: iPhone Home Screen apps can't lock rotation, so a painted card asks her to turn the phone back.
   Pure CSS (no script runs on rotate); the page underneath stays exactly as it was. Phones only (short landscape). */
(() => {
  const st = document.createElement('style');
  st.textContent = `#turnMe{display:none}
@media (orientation:landscape) and (max-height:520px){
 #turnMe{display:flex;position:fixed;inset:0;z-index:2147483647;align-items:center;justify-content:center;
  background:radial-gradient(circle at 50% 45%,#2a1238,#0e0416 72%);touch-action:none}
 html,body{overflow:hidden!important}}
#turnMe .tm{position:relative;width:340px;padding:44px 40px 40px;text-align:center;color:#f3e6cc;
 border-radius:30px;
 background:linear-gradient(rgba(40,8,46,.25),rgba(20,4,26,.45)),url(img/panel.jpg) center/cover;box-shadow:0 10px 22px rgba(0,0,0,.5),inset 0 0 30px rgba(0,0,0,.4)}
#turnMe .tm::before{content:"";position:absolute;inset:-3px;pointer-events:none;border-style:solid;border-color:transparent;border-width:42px;border-image:url(img/card_frame.webp) 190 stretch}
#turnMe .ic{position:relative;width:110px;height:96px;margin:0 auto 6px}
#turnMe .ic svg{position:absolute;left:0;top:0;width:110px;height:96px}
#turnMe .ic img{position:absolute;left:30px;top:22px;width:60px;height:60px;transform-origin:50% 60%;animation:tmRoll 3.6s ease-in-out infinite;will-change:transform}
#turnMe.ccw .ic svg{transform:scaleX(-1)}
#turnMe:not(.ok) .ic img{animation:none;visibility:hidden}
#turnMe.ccw .ic img{animation-name:tmRollB}
@keyframes tmRollB{0%,15%{transform:translateX(26px) rotate(90deg)}45%{transform:translateX(0) rotate(0)}52%{transform:translateY(-6px) scale(.96,1.05)}60%{transform:translateY(0) scale(1.06,.94)}68%,80%{transform:none}100%{transform:translateX(26px) rotate(90deg)}}
@keyframes tmRoll{0%,15%{transform:translateX(-26px) rotate(-90deg)}45%{transform:translateX(0) rotate(0)}52%{transform:translateY(-6px) scale(.96,1.05)}60%{transform:translateY(0) scale(1.06,.94)}68%,80%{transform:none}100%{transform:translateX(-26px) rotate(-90deg)}}
#turnMe h2{margin:0 0 4px;font:400 26px "IM Fell English",Georgia,serif;color:#f3d29a;text-shadow:0 2px 4px rgba(0,0,0,.6)}
#turnMe p{margin:0;font:400 18px "EB Garamond",Georgia,serif;line-height:1.25}`;
  document.head.appendChild(st);
  const add = () => {
    const d = document.createElement('div'); d.id = 'turnMe';
    // the witch-hat pumpkin rolls in, tips upright and hops (owner's picture, Dec 2026)
    d.innerHTML = `<div class="tm"><div class="ic" aria-hidden="true"><svg viewBox="0 0 110 96">
<path d="M22 30 A34 34 0 0 1 52 10" fill="none" stroke="#d9a066" stroke-width="3" stroke-linecap="round"/>
<path d="M48 4 L54 10 L47 15" fill="none" stroke="#d9a066" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<line x1="18" y1="84" x2="96" y2="84" stroke="#5a3a22" stroke-width="2" stroke-linecap="round"/></svg>
<img src="img/turn_pumpkin.webp" alt="" width="60" height="60"></div>
<h2>Turn me upright</h2><p>Your shelves look best standing tall.</p></div>`;
    document.body.appendChild(d);
    // turned the other way (top of the phone to the right): pumpkin and arrow turn the other way too
    // the pumpkin waits two frames for the direction to be known, then starts its loop from the beginning (no jump mid-roll)
    const mq = matchMedia('(orientation:landscape)'); let last = null;
    const side = () => { const o = window.orientation, a = screen.orientation && screen.orientation.angle,
        ccw = o !== undefined ? o === -90 : a === 270, key = mq.matches + ':' + ccw;
      if (key === last) return; last = key;
      d.classList.remove('ok'); d.classList.toggle('ccw', ccw);
      requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('ok'))); };
    side(); addEventListener('orientationchange', side); addEventListener('resize', side);
    if (mq.addEventListener) mq.addEventListener('change', side);
  };
  document.body ? add() : addEventListener('DOMContentLoaded', add);
})();
