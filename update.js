/* Updates, all or nothing. release.json (made by tools/release.py) lists every file of a release with its fingerprint.
   ShelfUpdate.check(): when the web has a different release from the one saved on the phone, the files that differ
   are downloaded and checked first. Only when every one arrived and matches are they saved, release.json last (the
   mark that the install is complete). Anything missing or wrong: nothing is saved, the phone keeps the release it
   has, and the next check tries again. Reloads (at most once per release) only when this page runs older code.
   Used by Home (home.js) and Add. Needs nothing else. */
const ShelfUpdate = (() => {
  const CACHE = 'shelf-v3', MARK = 'release.json';
  const url = f => new URL(f, location.href), key = f => { const u = url(f); return u.origin + u.pathname; };
  const fresh = f => { const u = url(f); u.search = 'check=' + Date.now(); return u.href; };   // past every cache
  const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  const sha = async buf => hex(await crypto.subtle.digest('SHA-256', buf));
  let busy = null;
  const check = () => busy || (busy = run().catch(() => false).finally(() => { busy = null; }));

  async function run() {
    if (!('caches' in window) || !window.crypto || !crypto.subtle) return false;
    const r = await fetch(fresh(MARK), { cache: 'no-store' });
    if (!r.ok) return false;
    const text = await r.text(), man = JSON.parse(text);
    if (!man || !man.release || !man.files) return false;
    const c = await caches.open(CACHE);
    let before = '';
    try { const o = await c.match(key(MARK)); if (o) before = (JSON.parse(await o.text()) || {}).release || ''; } catch (e) {}
    if (before !== man.release) {
      // which files differ from the phone's copies (checked here on the phone: unchanged ones aren't downloaded again)
      const todo = [];
      for (const [f, want] of Object.entries(man.files)) {
        const hit = await c.match(key(f));
        if (!hit || await sha(await hit.arrayBuffer()) !== want) todo.push([f, want]);
      }
      // download them all and check every one; one missing or wrong → stop here, nothing saved
      const got = await Promise.all(todo.map(async ([f, want]) => {
        const res = await fetch(fresh(f), { cache: 'no-store' });
        if (!res.ok) throw new Error(f);
        const keep = res.clone();
        if (await sha(await res.arrayBuffer()) !== want) throw new Error(f);
        return [f, keep];
      }));
      // outside files (barcode scanner): saved if missing; never holds up an update
      for (const x of man.external || []) {
        try { if (!(await c.match(x, { ignoreVary: true }))) { const res = await fetch(x, { mode: 'cors' }); if (res.ok) await c.put(x, res); } } catch (e) {}
      }
      // everything arrived and matches: save it all, and the mark last
      for (const [f, res] of got) await c.put(key(f), res);
      await c.put(key(MARK), new Response(text, { headers: { 'Content-Type': 'application/json' } }));
    }
    // this page is older than the release now saved: reload into it (once per release, so it can never loop)
    const page = location.pathname.split('/').pop() || 'index.html';
    const meta = document.querySelector('meta[name="app-version"]'), want = man.versions && man.versions[page];
    if (!((before && before !== man.release) || (want && meta && meta.content !== want))) return false;
    let tried = ''; try { tried = sessionStorage.getItem('shelf.reloadFor') || ''; } catch (e) {}
    if (tried === man.release) return false;
    try { sessionStorage.setItem('shelf.reloadFor', man.release); } catch (e) {}
    location.reload();
    return true;
  }
  return { check };
})();
