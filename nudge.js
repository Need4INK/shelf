/* Home only: a gentle "time for a backup" note, shown once per app opening, after the intro has fully finished.
   Shown if there are books and no backup was ever made, or the books changed since the last backup and it is 7+ days old;
   not when she chose "Remind me in a week" less than a week ago.
   "Backup now" opens the Share sheet straight from the tap (the file is packed while the note is on screen).
   Needs store.js; loads zip.js + safety.js only when the note is shown. */
(() => {
  const DAY = 864e5, WAIT = 7 * DAY;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
  const load = src => new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });

  async function due() {
    try { if (sessionStorage.getItem('backup.nudged')) return false; } catch (e) {}
    const now = Date.now();
    if ((+ls('backup.snooze') || 0) > now) return false;
    const books = await Store.all(), last = +ls('backup.confirmed') || 0; if (!books.length) return false;
    if (!last) return true;   // never backed up: ask on every opening (unless "Remind me in a week")
    return +ls('backup.changes') > 0 && now - last >= WAIT;
  }
  // after the intro is gone (or right away when it isn't shown), plus a moment so the Home settles first
  function afterIntro() {
    return new Promise(res => { const t = setInterval(() => { if (!document.getElementById('intro')) { clearInterval(t); setTimeout(res, 1500); } }, 300); });
  }

  function show() {
    const last = +ls('backup.confirmed') || 0;
    try { sessionStorage.setItem('backup.nudged', '1'); } catch (e) {}
    const css = document.createElement('style');
    css.textContent = `#nudge{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(8,2,12,.55);opacity:0;transition:opacity .25s}
#nudge.on{opacity:1}
#nudge .box{position:relative;width:100%;max-width:340px;box-sizing:border-box;padding:30px 30px 28px;border-radius:24px;text-align:center;color:#f3e3c3;
 background:linear-gradient(rgba(40,8,46,.25),rgba(20,4,26,.45)),url(img/panel.jpg) center/cover;box-shadow:0 12px 30px rgba(0,0,0,.6),inset 0 0 30px rgba(0,0,0,.4)}
#nudge .box::before{content:"";position:absolute;inset:0;pointer-events:none;border-style:solid;border-color:transparent;border-width:42px;border-image:url(img/card_frame.webp) 190 stretch}
#nudge .box>*{position:relative;z-index:1}
#nudge h2{margin:0 0 8px;font:400 23px "IM Fell English SC",Georgia,serif;color:#f1cf7c}
#nudge p{margin:0 0 18px;font:400 17px/1.35 "EB Garamond",Georgia,serif;opacity:.9}
#nudge button{display:block;width:100%;box-sizing:border-box;padding:12px;border-radius:999px;font:600 18px "EB Garamond",Georgia,serif;cursor:pointer}
#nudge .go{color:#2a1410;background:linear-gradient(180deg,#f3d29a,#d9a066);border:0;box-shadow:0 3px 8px rgba(0,0,0,.5)}
#nudge .go:disabled{opacity:.6}
#nudge .later{margin-top:10px;background:transparent;color:#f1cf7c;border:1.5px solid rgba(232,190,140,.6)}`;
    document.head.appendChild(css);
    const el = document.createElement('div'); el.id = 'nudge'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Backup');
    el.innerHTML = `<div class="box"><h2>Time for a backup</h2><p>${last ? 'You’ve changed your collection since the last backup.' : 'Your collection has no backup yet.'} Save a copy to Files or iCloud Drive to keep it safe.</p>
<button class="go" disabled>Getting it ready…</button><button class="later">Remind me in a week</button></div>`;
    document.body.appendChild(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    const go = el.querySelector('.go'), later = el.querySelector('.later'), msg = el.querySelector('p');
    const close = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 300); };
    later.onclick = () => { ls('backup.snooze', String(Date.now() + 7 * DAY)); close(); };
    let file = null, made = 0;
    load('zip.js').then(() => load('safety.js')).then(() => Safety.makeZip()).then(r => {
      file = r.file; made = Date.parse(r.manifest.created); ls('backup.made', String(made)); go.disabled = false; go.textContent = 'Backup now';
    }).catch(() => { msg.textContent = 'The backup couldn’t be prepared right now. You can make one on the Backup page.'; go.remove(); later.textContent = 'OK'; });
    const done = () => { Safety.markShared(made); go.remove(); later.remove(); msg.textContent = 'Backup saved ✓'; setTimeout(close, 1300); };
    go.onclick = () => {
      if (!file) return;
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).then(done).catch(() => {});   // closed the sheet: the note stays
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); done(); }
    };
  }

  const start = () => afterIntro().then(due).then(d => { if (d) show(); }).catch(() => {});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
