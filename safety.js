/* Backup safety: automatic snapshots, the .zip backup file (with a manifest and checksums), and checking a backup.
   Needs store.js (and zip.js for .zip files). Loaded by the Backup page, and by store.js on any page when a snapshot is due.
   Safety.auto() · snapshot(reason) → { snap, skipped } · list() · snapData(id) → { data, covers }
   Safety.makeZip() → { file (shelf_backup_1|2|3.zip), manifest, missing } · markShared(made) · Safety.check(arrayBuffer) → report (changes nothing) · storage()
   Snapshots live in their own IndexedDB 'shelf-snap' on this phone. They help after a mistake, NOT after Shelf is removed
   from the Home Screen or its website data is cleared (they go too) — only a saved .zip file survives that. */
const Safety = (() => {
  const KEEP = 5, SNAP_FORMAT = 1, ZIP_FORMAT = 3, DAY = 864e5;
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }, TYPE = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
  const enc = new TextEncoder(), dec = new TextDecoder();
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
  const appVersion = () => { const m = document.querySelector('meta[name="app-version"]'); return m ? m.content : ''; };
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  function tx(db, stores, mode, fn) {
    return new Promise((res, rej) => {
      let t; try { t = db.transaction(stores, mode); } catch (e) { rej(e); return; }
      let out, r; try { r = fn(t); } catch (e) { try { t.abort(); } catch (x) {} }
      Promise.resolve(r).then(v => { out = v; }, () => { try { t.abort(); } catch (x) {} });
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error || new Error('failed')); t.onabort = () => rej(t.error || new Error('cut off'));
    });
  }
  let dbp = null;
  function open() {
    if (!dbp) {
      dbp = new Promise((res, rej) => {
        const r = indexedDB.open('shelf-snap', 1);
        r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('snaps', { keyPath: 'id' }); d.createObjectStore('pics'); };
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
      dbp.catch(() => { dbp = null; });
    }
    return dbp;
  }
  const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  const sha = async d => hex(await crypto.subtle.digest('SHA-256', d instanceof Blob ? await d.arrayBuffer() : d));
  const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  // one fingerprint of the whole collection (books, covers' stamps, removed list): same → nothing changed
  const fingerprint = (books, removed) => sha(enc.encode(JSON.stringify({ books: [...books].sort(byId), removed: removed || {} })));
  const counts = (books, covers, removed) => ({ books: books.length, owned: books.filter(b => b.status !== 'wishlist').length,
    wishlist: books.filter(b => b.status === 'wishlist').length, rated: books.filter(b => b.rating).length, covers, removed: Object.keys(removed || {}).length });
  const picKey = b => b.id + '|' + b.cover;   // a cover version: shared by every snapshot that has it
  const done = () => { ls('shelf.snapAt', String(Date.now())); ls('shelf.changes', '0'); };
  const changed = () => { try { document.dispatchEvent(new CustomEvent('shelf-snap')); } catch (e) {} };

  /* valid snapshots, newest first (made in one transaction and marked complete, so a cut-off one never shows) */
  async function list() {
    const db = await open(), all = await tx(db, 'snaps', 'readonly', t => req(t.objectStore('snaps').getAll()));
    return all.filter(ok).sort((a, b) => b.created - a.created);
  }
  const ok = s => s && s.complete === true && s.format === SNAP_FORMAT && Array.isArray(s.books) && s.hash;
  /* the newest valid snapshot only (ids are creation times, so walk back from the last key) */
  async function latest() {
    const db = await open();
    return tx(db, 'snaps', 'readonly', t => new Promise((res, rej) => {
      const r = t.objectStore('snaps').openCursor(null, 'prev');
      r.onsuccess = () => { const c = r.result; if (!c) return res(null); if (ok(c.value)) return res(c.value); c.continue(); };
      r.onerror = () => rej(r.error);
    }));
  }
  async function snapshot(reason = 'auto') {
    const { data, covers } = await Store.backupWithCovers();
    const hash = await fingerprint(data.books, data.removed), last = await latest();
    if (last && last.hash === hash) { done(); return { skipped: true, snap: last }; }   // nothing changed since the last one
    const withPic = data.books.filter(b => covers.has(b.id));
    const created = Date.now(), json = JSON.stringify({ books: data.books, removed: data.removed });
    const snap = { id: created, created, reason, complete: true, format: SNAP_FORMAT, appVersion: appVersion(), dbVersion: Store.DB_VERSION, hash,
      counts: counts(data.books, withPic.length, data.removed), books: data.books, removed: data.removed, pics: withPic.map(picKey),
      size: json.length + withPic.reduce((s, b) => s + covers.get(b.id).size, 0) };
    const db = await open();
    try {
      await tx(db, ['snaps', 'pics'], 'readwrite', t => {
        const ps = t.objectStore('pics');
        return Promise.all(withPic.map(b => req(ps.count(picKey(b))).then(c => { if (!c) ps.put(covers.get(b.id), picKey(b)); })))
          .then(() => { t.objectStore('snaps').put(snap); });
      });
    } catch (e) { ls('shelf.snapError', JSON.stringify({ at: Date.now(), msg: String((e && e.name) || e) })); throw e; }
    ls('shelf.snapError', null); done();
    await prune().catch(() => {});
    changed(); return { snap };
  }
  /* keep the newest 5; covers no snapshot needs any more are deleted */
  async function prune() {
    const keep = (await list()).slice(0, KEEP), ids = new Set(keep.map(s => s.id)), need = new Set([].concat(...keep.map(s => s.pics || [])));
    const db = await open();
    await tx(db, ['snaps', 'pics'], 'readwrite', t => Promise.all([
      req(t.objectStore('snaps').getAllKeys()).then(ks => ks.forEach(k => { if (!ids.has(k)) t.objectStore('snaps').delete(k); })),
      req(t.objectStore('pics').getAllKeys()).then(ks => ks.forEach(k => { if (!need.has(k)) t.objectStore('pics').delete(k); }))]));
  }
  /* a snapshot, checked (fingerprint + every cover there), as a backup the normal restore can use */
  async function snapData(id) {
    const db = await open();
    const [s, pics] = await tx(db, ['snaps', 'pics'], 'readonly', t => req(t.objectStore('snaps').get(id)).then(s =>
      Promise.all(((s && s.pics) || []).map(k => req(t.objectStore('pics').get(k)))).then(p => [s, p])));
    if (!s || s.complete !== true || !Array.isArray(s.books)) throw new Error('This snapshot is incomplete.');
    if (await fingerprint(s.books, s.removed) !== s.hash) throw new Error('This snapshot is damaged (checksum differs).');
    const covers = new Map(); let lost = 0;
    s.pics.forEach((k, i) => { if (pics[i]) covers.set(k.slice(0, k.lastIndexOf('|')), pics[i]); else lost++; });
    if (lost) throw new Error(`This snapshot is missing ${lost} cover${lost > 1 ? 's' : ''}.`);
    return { data: { app: 'shelf', format: ZIP_FORMAT, saved: s.created, books: s.books, removed: s.removed || {} }, covers, snap: s };
  }
  /* called by store.js when one is due: about once a day when opened (if anything changed), or after 50 changes */
  async function auto() {
    const now = Date.now(), lock = +ls('shelf.snapLock') || 0;
    if (lock > now - 60000) return null;   // another page is already making one
    const last = +ls('shelf.snapAt') || 0, n = +ls('shelf.changes') || 0;
    if (!(n >= 50 || (now - last >= DAY && (n > 0 || !last)))) return null;
    ls('shelf.snapLock', String(now));
    try {
      if (!(await Store.all()).length) { done(); return null; }
      return await snapshot(n >= 50 ? 'after 50 changes' : 'daily');
    } finally { ls('shelf.snapLock', null); }
  }

  /* the .zip backup: manifest.json + backup.json (same as format 2) + covers/<id>.jpg */
  const day = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  /* rolling names shelf_backup_1/2/3.zip: saving over the oldest keeps 3 in Files (the date is inside the file);
     the slot moves on only when a backup really went through the Share sheet */
  const nextSlot = () => (+ls('backup.slot') || 0) % 3 + 1;
  async function makeZip() {
    const { data, covers, missing } = await Store.backupWithCovers(), files = [{ name: 'backup.json', data: enc.encode(JSON.stringify(data, null, 2)) }];
    const sums = {}; sums['backup.json'] = await sha(files[0].data);
    /* covers in groups of 20: read the bytes once for the checksums, then let them go; the zip holds the stored
       picture itself (no copy), so memory stays at about one group at a time */
    const list_ = [...covers], GROUP = 20;
    for (let i = 0; i < list_.length; i += GROUP)
      files.push(...await Promise.all(list_.slice(i, i + GROUP).map(async ([id, bl]) => {
        const name = 'covers/' + encodeURIComponent(id) + '.' + (EXT[bl.type] || 'jpg'), bytes = new Uint8Array(await bl.arrayBuffer());
        sums[name] = await sha(bytes);
        return { name, data: bl, crc: Zip.crc32(bytes) };
      })));
    const manifest = { app: 'Shelf', appVersion: appVersion(), backupFormat: ZIP_FORMAT, dbVersion: Store.DB_VERSION, created: new Date(data.saved).toISOString(),
      categories: ['books', 'wishlist', 'ratings', 'genres', 'covers', 'removed'], counts: counts(data.books, covers.size, data.removed),
      checksums: { algorithm: 'SHA-256', files: sums } };
    files.unshift({ name: 'manifest.json', data: enc.encode(JSON.stringify(manifest, null, 2)) });
    return { file: new File([Zip.make(files)], `shelf_backup_${nextSlot()}.zip`, { type: 'application/zip' }), manifest, missing };
  }
  /* open a backup file and check everything; changes nothing. report.ok → report.data / report.covers can be restored */
  async function check(buf) {
    const r = { ok: false, problems: [], warnings: [] }, u = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
    if (!(u[0] === 0x50 && u[1] === 0x4b)) { r.problems.push('This isn’t a Shelf backup (.zip) file.'); return r; }
    let z; try { z = await Zip.read(buf); } catch (e) { r.problems.push('The file is damaged or incomplete — it can’t be opened.'); return r; }
    let man = null;
    if (z.has('manifest.json')) { try { man = JSON.parse(dec.decode(z.get('manifest.json'))); } catch (e) { r.problems.push('Its manifest is damaged.'); } }
    const j = z.get('backup.json');
    if (!z.has('backup.json')) { r.problems.push('No book list inside — not a Shelf backup.'); return r; }
    if (!j) { r.problems.push('The book list inside is damaged.'); return r; }
    let data; try { data = JSON.parse(dec.decode(j)); } catch (e) { r.problems.push('The book list inside is damaged.'); return r; }
    if (!data || !Array.isArray(data.books)) { r.problems.push('Not a Shelf backup.'); return r; }
    if (data.format > ZIP_FORMAT || (man && man.backupFormat > ZIP_FORMAT)) { r.problems.push('Made by a newer version of Shelf — update the app first.'); return r; }
    if (data.format !== 2 && data.format !== 3) { r.problems.push('Made by a much older version of Shelf (without saved covers); it can’t be restored.'); return r; }
    if (data.format === 3 && !man) r.problems.push('Its manifest is missing.');
    const badCovers = new Set();
    for (const n of z.bad) if (/^covers\//.test(n)) badCovers.add(n); else if (n !== 'backup.json' && n !== 'manifest.json') r.warnings.push(`${n} is damaged.`);
    if (man && man.checksums && man.checksums.files) {
      for (const [n, want] of Object.entries(man.checksums.files)) {
        const d = z.get(n);
        if (d === undefined) { if (/^covers\//.test(n)) badCovers.add(n); else r.problems.push(`${n} is missing.`); continue; }
        if (!d || (await sha(d)) !== want) { if (/^covers\//.test(n)) badCovers.add(n); else r.problems.push(`${n} doesn’t match its checksum.`); }
      }
      const c = man.counts || {};
      if (c.books !== undefined && c.books !== data.books.length) r.problems.push(`It should hold ${c.books} books but has ${data.books.length}.`);
    }
    const covers = new Map();
    for (const [n, d] of z) { const m = n.match(/^covers\/(.+)\.(\w+)$/); if (m && d && !badCovers.has(n)) covers.set(decodeURIComponent(m[1]), new Blob([d], { type: TYPE[m[2].toLowerCase()] || 'image/jpeg' })); }
    const noId = data.books.filter(b => !b || !b.id).length;
    if (noId) r.warnings.push(`${noId} entr${noId > 1 ? 'ies' : 'y'} without an id will be skipped.`);
    const books = data.books.filter(b => b && b.id), lost = books.filter(b => Store.hasPic(b.cover) && !covers.has(b.id)).length;
    if (lost) r.warnings.push(`${lost} cover${lost > 1 ? 's are' : ' is'} missing or damaged — ${lost > 1 ? 'those books' : 'that book'} will get the plain cover.`);
    r.data = data; r.covers = covers;
    r.summary = { format: data.format, created: data.saved || (man && Date.parse(man.created)) || 0, appVersion: (man && man.appVersion) || '',
      checked: man ? 'checksums' : 'crc', ...counts(books, books.filter(b => covers.has(b.id) && Store.hasPic(b.cover)).length, data.removed) };
    r.ok = !r.problems.length;
    return r;
  }
  /* persistent storage: asked / really granted, and space used */
  async function storage() {
    const st = navigator.storage || {}; let persisted = null, est = null, k = {};
    try { persisted = st.persisted ? await st.persisted() : null; } catch (e) {}
    try { est = st.estimate ? await st.estimate() : null; } catch (e) {}
    try { k = JSON.parse(ls('shelf.persist') || '{}') || {}; } catch (e) {}
    return { supported: !!st.persisted, persisted, asked: k.asked || 0, usage: est ? est.usage : null, quota: est ? est.quota : null };
  }
  /* a backup file went through the Share sheet: counts as the last backup; the Home note waits for new changes */
  function markShared(made) {
    const now = Date.now(); ls('backup.saved', String(now)); if ((made || now) > (+ls('backup.confirmed') || 0)) ls('backup.confirmed', String(made || now));
    ls('backup.changes', '0'); ls('backup.snooze', null); ls('backup.slot', String(nextSlot()));
  }
  const lastError = () => { try { return JSON.parse(ls('shelf.snapError') || 'null'); } catch (e) { return null; } };
  return { markShared, auto, snapshot, list, snapData, prune, makeZip, check, storage, lastError, KEEP };
})();
