/* Shelf launch intro: "Moonlit Mist & Smoke-Word Intro", the original animation (git history before home-220)
   rebuilt on a lighter engine (Dec 2026): same look, timings and feel, smoother on the phone.
   The lavender mist (same as the launch image) clears. Each word waits for a tap anywhere (a faint
   ripple shows where, in the lower third; early taps count), then puffs out of smoke, swells a
   moment and goes poof. The last word's poof grows into a full-screen mist, which clears over Home
   once Home is ready. Words come from intro.txt.

   What makes it lighter than the original:
   - every soft shape (puffs, wisps, glows, the poof's edge and colour) is drawn once, not every frame;
   - the mist has its own half-resolution canvas, drawn only while it moves;
   - the words canvas wipes only the area drawn last frame;
   - the page's own colour is never restyled during the intro;
   - Home stays hidden (not combined into the screen) until the closing mist covers everything.
   All timings are in CFG (the original's values). */
(function () {
  'use strict';

  const root = document.documentElement;
  const ov = document.getElementById('intro');
  if (!ov) return;

  /* ---------- Hidden measuring mode: index.html#introperf in a new Safari tab.
     Records every frame and what happened, then shows a report to Copy into chat. ---------- */
  const ip = location.hash === '#introperf' ? (window.__ip = {
    f: [], m: [],
    mark(l, t) { this.m.push([t == null ? performance.now() : t, l]); }
  }) : null;
  if (ip) {
    ip.mark('intro.js runs');
    document.addEventListener('DOMContentLoaded', () => ip.mark('all page scripts done (DOMContentLoaded)'));
    addEventListener('load', () => ip.mark('page load event'));
  }
  function perfReport() {
    const f = ip.f, gaps = [];
    for (let i = 1; i < f.length; i++) gaps.push(f[i] - f[i - 1]);
    const med = gaps.slice().sort((a, b) => a - b)[gaps.length >> 1] || 16.7;
    const lim = Math.max(med * 1.6, 20);
    const s = v => (v / 1000).toFixed(2) + ' s';
    const out = [
      `Shelf intro perf (new intro) — ${navigator.userAgent.match(/OS [\d_]+/) || ''}, ${screen.width}x${screen.height}`,
      `frames ${f.length}, usual frame ${med.toFixed(1)} ms, slow = over ${lim.toFixed(0)} ms`,
      `first frame at ${s(f[0] || 0)}`, '', 'SLOW FRAMES (when · how long · what happened just before):'
    ];
    let slow = 0;
    for (let i = 1; i < f.length; i++) {
      const g = f[i] - f[i - 1];
      if (g <= lim) continue;
      slow++;
      const near = ip.m.filter(([t]) => t >= f[i - 1] - 60 && t <= f[i]).map(([, l]) => l);
      out.push(`${s(f[i - 1])} · ${g.toFixed(0)} ms · ${near.join(' | ') || '—'}`);
    }
    if (!slow) out.push('none');
    out.push('', 'TIMELINE:');
    for (const [t, l] of ip.m.slice().sort((a, b) => a[0] - b[0])) out.push(`${s(t)}  ${l}`);
    const txt = out.join('\n');
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:10px;z-index:99999;background:#000e;color:#cfc;font:11px/1.35 ui-monospace,monospace;padding:calc(var(--sat,env(safe-area-inset-top)) + 8px) 10px 10px;overflow:auto;white-space:pre-wrap;border-radius:10px';
    const b = (t, fn) => { const x = document.createElement('button'); x.textContent = t; x.style.cssText = 'font:14px system-ui;margin:0 8px 10px 0;padding:6px 12px'; x.onclick = fn; d.appendChild(x); };
    b('Copy', () => navigator.clipboard && navigator.clipboard.writeText(txt).then(() => { d.firstChild.textContent = 'Copied'; }));
    b('Close', () => d.remove());
    d.appendChild(document.createTextNode(txt));
    document.body.appendChild(d);
  }

  /* ---------- once per app opening (the page adds html.spell-on when it should play) ---------- */
  if (!root.classList.contains('spell-on')) { ov.remove(); return; }
  try { sessionStorage.setItem('intro.shown', '1'); } catch (e) {}

  /* ---------- settings ---------- */
  const CFG = {
    mistClear: 3.9,   // opening mist clears (s)
    firstWord: 1.5,   // word 1 may start here (after its tap)
    gap: 1.0,         // each next word may start this long after the previous one (after its tap)
    grow: 0.3,        // a word puffs out of a small cloud of smoke
    hold: 0.35,       // stays a moment, swelling (original 0.1, trembling; his wish: ~0.9 s on screen as a word)
    fade: 1.0,        // then goes poof
    last: { gap: 0.9, grow: 0.3, hold: 0.45 },   // the last word: readable a moment longer; its poof
                                                 // unfolds over the whole cover
    cover: 1.0,       // the last word's poof grows into the full-screen mist
    clear: 2.1        // that mist clears over Home
  };
  // where each word sits (fraction of the screen from the centre), its tilt and size
  const LAYOUT = [
    { dx: -0.013, dy: -0.128, rot: -12.1, scale: 1 },
    { dx: 0.000, dy: 0.012, rot: 10.2, scale: 1 },
    { dx: 0.030, dy: -0.091, rot: -9.4, scale: 2 }      // the last word
  ];
  const INFLATE = 0.08;      // how much a word swells before it pops (0.08 = 8%)
  const SIZE = 1.44;         // the words' size (the original's × this)
  const FUZZ = 0.9;          // how soft the smoke letters are
  const FONT = '"IM Fell English", "Palatino Linotype", Georgia, serif';
  const font = px => `italic 600 ${px.toFixed(2)}px ${FONT}`;
  const SLOW = location.hash === '#slowintro' ? 6 : 1;

  const backOut = x => { x -= 1; return 1 + x * x * (2.6 * x + 1.6); };   // overshoots a little, then settles
  const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
  const sm = (a, b, v) => { const x = clamp((v - a) / Math.max(1e-4, b - a), 0, 1); return x * x * (3 - 2 * x); };
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  /* ---------- canvases ---------- */
  const mc = ov.querySelector('#imist'), mx = mc.getContext('2d');      // mist, half resolution
  const wc = ov.querySelector('#iwords'), wx = wc.getContext('2d');     // words
  const M = 0.5;                                                       // mist pixels per screen point
  let W = 1, H = 1, R = 1, gradC = null, puffs = null;

  /* ---------- pictures drawn once ---------- */
  // soft white puffs (mist and poofs)
  const mistSpr = [0, 1, 2, 3].map(() => {
    const s = canvas(128, 128), x = s.getContext('2d');
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 36;
      const cx = 64 + Math.cos(a) * d, cy = 64 + Math.sin(a) * d * 0.8, r = 10 + Math.random() * 16;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(0.6, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }
    return s;
  });
  // the poof's soft round edge and its lavender, as pictures (the original intro made them every frame)
  const poofMask = canvas(280, 280), poofTint = canvas(280, 280);
  {
    let x = poofMask.getContext('2d'), g = x.createRadialGradient(140, 140, 28, 140, 140, 136);
    g.addColorStop(0, '#fff'); g.addColorStop(0.55, 'rgba(255,255,255,.52)');
    g.addColorStop(0.85, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(140, 140, 136, 0, 6.283); x.fill();
    x = poofTint.getContext('2d'); g = x.createRadialGradient(140, 140, 0, 140, 140, 140);
    g.addColorStop(0, '#faf7ff'); g.addColorStop(1, '#d6cbea');
    x.fillStyle = g; x.fillRect(0, 0, 280, 280);
  }
  // smoke wisps the letters are made of
  const wispSpr = [0, 1, 2, 3, 4, 5, 6, 7].map(idx => {
    const s = canvas(64, 64), x = s.getContext('2d'), diff = 0.65 + 0.35 * FUZZ;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + idx * 0.71, dist = (4.5 + ((i * 3 + idx) % 4) * 2.8) * diff;
      const cx = 32 + Math.cos(ang) * dist, cy = 32 + Math.sin(ang) * dist, rad = (11.5 + ((i + idx) % 3) * 3.4) * diff;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, 'rgba(252,249,255,.44)'); g.addColorStop(0.35, 'rgba(232,224,248,.25)');
      g.addColorStop(0.7, 'rgba(196,180,228,.08)'); g.addColorStop(1, 'rgba(196,180,228,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    }
    const core = x.createRadialGradient(32, 32, 0, 32, 32, 16 * diff);
    core.addColorStop(0, 'rgba(246,240,255,.36)'); core.addColorStop(0.55, 'rgba(218,204,245,.14)'); core.addColorStop(1, 'rgba(218,204,245,0)');
    x.fillStyle = core; x.fillRect(0, 0, 64, 64);
    return s;
  });

  /* ---------- sizes ---------- */
  function size() {
    // the overlay runs under the notch and home bar, so measure it, not the window
    const b = ov.getBoundingClientRect();
    W = Math.max(1, b.width || innerWidth); H = Math.max(1, b.height || innerHeight);
    R = Math.min(devicePixelRatio || 1, 1.5);
    mc.width = Math.ceil(W * M); mc.height = Math.ceil(H * M);
    wc.width = Math.round(W * R); wc.height = Math.round(H * R);
    // the mist colour, same as the launch image: drawn once, then only stamped over the puffs
    gradC = canvas(mc.width, mc.height);
    const g = gradC.getContext('2d'), gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, '#faf7ff'); gr.addColorStop(1, '#beb0dc');
    g.translate(gradC.width / 2, gradC.height * 0.46); g.scale(gradC.width * 0.526, gradC.height * 0.957);
    g.fillStyle = gr; g.fillRect(-2, -2, 4, 4);
    puffs = makePuffs();
    for (const w of seq) w.m = null;   // rebuilt at the new size when next drawn
    wipe = [];
  }

  /* ---------- mist ---------- */
  function makePuffs() {
    const P = [], cols = 7, rows = Math.ceil(cols * H / W) + 1, cw = W / (cols - 1), ch = H / (rows - 1);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = (i + (Math.random() - 0.5) * 0.8) * cw, y = (j + (Math.random() - 0.5) * 0.8) * ch;
      const dx = x - W / 2, dy = y - H * 0.46, L = Math.hypot(dx, dy) + 1;
      P.push({
        x, y, ux: dx / L, uy: dy / L, L, s: mistSpr[P.length % 4],
        r: W * (0.17 + Math.random() * 0.15), rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 1.4,
        ph: Math.random() * 6.28, go: Math.min(1, L / (H * 0.5)) * 0.28 + Math.random() * 0.1, sp: 0.55 + Math.random() * 0.6
      });
    }
    return P;
  }
  function puff(s, x, y, r, rot, a) {       // one rotated puff, without save/restore
    if (a <= 0.01) return;
    const c = Math.cos(rot) * M, n = Math.sin(rot) * M;
    mx.globalAlpha = a > 1 ? 1 : a;
    mx.setTransform(c, n, -n, c, x * M, y * M);
    mx.drawImage(s, -r, -r, r * 2, r * 2);
  }
  function mistStart(fill) {
    mx.setTransform(1, 0, 0, 1, 0, 0);
    mx.globalCompositeOperation = 'source-over';
    mx.clearRect(0, 0, mc.width, mc.height);
    if (fill > 0) { mx.globalAlpha = fill; mx.fillStyle = '#fff'; mx.fillRect(0, 0, mc.width, mc.height); }
  }
  function mistEnd() {               // colour everything drawn with the mist gradient
    mx.setTransform(1, 0, 0, 1, 0, 0);
    mx.globalAlpha = 1;
    mx.globalCompositeOperation = 'source-in';
    mx.drawImage(gradC, 0, 0);
    mx.globalCompositeOperation = 'source-over';
  }
  // each puff thins out gently and finishes as the mist does: the last ones linger and fade softly to
  // nothing (the original faded each over half the mist's time, so its end felt cut off)
  function fadeOut(go, p) {
    const x = clamp((p - go) / 0.62, 0, 1);       // go ≤ 0.38, so every puff is gone right at the end
    return (1 - x) * (1 - x) * (1 + 2 * x);       // smooth start, long soft tail, 0 at the very end
  }
  // the mist clearing: p 0 = full screen, 1 = gone (opening, and again at the end over Home)
  function mistClear(p, P) {
    mistStart(1 - sm(0, 0.22, p));
    const e = 1 - Math.pow(1 - p, 2.2);
    for (const q of P) {
      const go = (W * 0.16 + q.L * 0.45) * q.sp * e;
      puff(q.s,
        q.x + q.ux * go + Math.sin(p * 4.2 + q.ph) * W * 0.05 * p,
        q.y + q.uy * go * 0.8 - H * 0.13 * q.sp * e,
        q.r * (1 + 1.1 * e), q.rot + q.spin * p, fadeOut(q.go, p));
    }
    mistEnd();
  }
  // the closing cloud: c 0 = only the last word's poof, 1 = full screen (= mistClear(0))
  let endPuffs = null;
  function makeEndPuffs(bx, by) {
    const P = makePuffs(), far = Math.hypot(W, H);
    for (const q of P) {
      q.d = 0.45 * Math.min(1, Math.hypot(q.x - bx, q.y - by) / far) + Math.random() * 0.15;   // near ones first, ragged edge
      q.sx = bx + (q.x - bx) * 0.5 + (Math.random() - 0.5) * W * 0.15;                         // bloom part-way out
      q.sy = by + (q.y - by) * 0.5 + (Math.random() - 0.5) * H * 0.05;
    }
    return P;
  }
  function mistCover(c, P) {
    const fill = sm(0.6, 1, c);
    mistStart(fill);
    topReset(fill);
    for (const q of P) {
      const t = clamp((c - q.d) / (1 - q.d), 0, 1);
      if (t <= 0) continue;
      const e = sm(0, 1, t), x = q.sx + (q.x - q.sx) * e, y = q.sy + (q.y - q.sy) * e, r = q.r * (0.6 + 0.4 * e), a = sm(0, 0.85, t);
      puff(q.s, x, y, r, q.rot - q.spin * (1 - e) * 0.6, a);
      topAdd(x, y, r, a);
    }
    mistEnd();
    return topMist();
  }
  // how much mist there is just under the status bar (for the strip), worked out from the same puffs
  // as they are drawn (home-242: a fixed curve can't follow the random puffs; the strip lit up early)
  const TOP_X = [0.3, 0.44, 0.58], TOP_Y = 0.085, topLeft = [1, 1, 1];   // where: between the clock and the icons
  function topReset(fill) { topLeft.fill(1 - fill); }
  function topAdd(x, y, r, a) {
    if (a <= 0.01) return;
    const dy = (y - H * TOP_Y) / r;
    if (dy * dy >= 1) return;
    for (let i = 0; i < 3; i++) {
      const dx = (x - W * TOP_X[i]) / r, d2 = dx * dx + dy * dy;
      if (d2 < 1) topLeft[i] *= 1 - Math.min(1, a) * 0.7 * (1 - d2) * (1 - d2) * (1 - d2);   // a puff picture: dense middle, soft edge
    }
  }
  function topMist() { return 1 - (topLeft[0] + topLeft[1] + topLeft[2]) / 3; }

  /* ---------- words ---------- */
  let seq = [];
  function buildWord(w) {
    const t0 = performance.now(), spec = w.spec, i = w.i, text = w.text;
    const baseFs = Math.min(W, H) * 0.1725 * SIZE, fs = baseFs * spec.scale;
    const normFs = baseFs * Math.pow(spec.scale, 0.55);
    const dens = 1 / Math.pow(Math.max(0.5, spec.scale), 0.45), fuzzA = 1 / Math.pow(FUZZ, 0.52);

    // find the letters' shape on a small canvas (at most 220 px)
    const sFs = Math.min(normFs, 96), sc = canvas(8, 8).getContext('2d');
    sc.font = font(sFs);
    const mw = Math.max(20, sc.measureText(text).width);
    const rawW = mw + sFs * 1.1, rawH = sFs * 1.75, fit = Math.min(1, 220 / Math.max(rawW, rawH));
    const bw = Math.max(48, Math.ceil(rawW * fit)), bh = Math.max(48, Math.ceil(rawH * fit)), dFs = sFs * fit, k = fs / dFs;
    sc.canvas.width = bw; sc.canvas.height = bh;
    sc.font = font(dFs); sc.textAlign = 'center'; sc.textBaseline = 'middle'; sc.fillStyle = '#fff';
    sc.fillText(text, bw / 2, bh * 0.52);
    const data = sc.getImageData(0, 0, bw, bh).data;

    const rand = rng(5501 + i * 4099), step = Math.max(1.8, dFs / 32), raw = [];
    let maxR = 0;
    for (let y = 1; y < bh - 1; y += step) for (let x = 1; x < bw - 1; x += step) {
      const a = data[(Math.round(y) * bw + Math.round(x)) * 4 + 3];
      if (a <= 84) continue;
      const r = normFs * (0.088 + rand() * 0.056) * FUZZ;
      if (r > maxR) maxR = r;
      raw.push({ x: (x - bw / 2) * k, y: (y - bh * 0.52) * k, r, a: (a < 215 ? 0.56 : 0.88) * dens * 0.64 * fuzzA,
        ph: rand() * 6.283, ang: rand() * 6.283, s: wispSpr[Math.floor(rand() * 8)] });
    }
    const maxPts = Math.round(520 * Math.pow(dens, 0.6));
    const pts = raw.length > maxPts ? raw.filter(() => rand() < maxPts / raw.length) : raw;

    // soft glow behind the letters (blurred once)
    const halo = canvas(bw, bh), hx = halo.getContext('2d');
    hx.font = font(dFs); hx.textAlign = 'center'; hx.textBaseline = 'middle';
    hx.shadowColor = '#c3b4e2'; hx.shadowBlur = Math.max(8, dFs * 0.26);
    hx.fillStyle = `rgba(235,228,250,${(0.2 * dens).toFixed(3)})`;
    hx.fillText(text, bw / 2, bh * 0.52);
    hx.shadowBlur = 0; hx.globalCompositeOperation = 'destination-in';
    hx.translate(bw / 2, bh / 2); hx.scale(bw / 2, bh / 2);
    const mk = hx.createRadialGradient(0, 0, 0.58, 0, 0, 1);
    mk.addColorStop(0, '#fff'); mk.addColorStop(0.65, 'rgba(255,255,255,.35)'); mk.addColorStop(1, 'rgba(255,255,255,0)');
    hx.fillStyle = mk; hx.beginPath(); hx.arc(0, 0, 1, 0, 6.283); hx.fill();

    const m = {
      fs, pts, halo, hw: bw * k, hh: bh * k,
      scatter: fs * 0.56 * (0.65 + 0.35 * FUZZ), drift: fs * 0.024 * (0.65 + 0.35 * FUZZ),
      x: W * 0.5 + spec.dx * W, y: H * 0.5 + spec.dy * H, rot: spec.rot * Math.PI / 180
    };
    // the poof: a cloud of soft puffs around the word (the original's 26)
    const prand = rng(7331 + i * 2111), N = 26, worldW = mw * (fs / sFs);
    const rx = clamp((worldW / fs) * 0.14, 0.18, 0.3);
    m.pw = Math.max(worldW * 1.9, fs * 3.5); m.ph = Math.max(fs * 3.1, m.pw * 0.88);
    m.nodes = [];
    for (let j = 0; j < N; j++) {
      const a = (j / N) * 6.283 + (prand() - 0.5) * 0.45, d = Math.pow(prand(), 0.58);
      m.nodes.push({ nx: Math.cos(a) * d * rx, ny: Math.sin(a) * d * 0.17,
        vx: Math.cos(a) * (0.1 + prand() * 0.12), vy: Math.sin(a) * (0.09 + prand() * 0.11) - (0.03 + prand() * 0.035),
        r: 0.26 + prand() * 0.12, ph: prand() * 6.283, a: 0.42 + prand() * 0.24, s: mistSpr[j % 4] });
    }
    m.buf = canvas(280, 280); m.bx = m.buf.getContext('2d');   // the poof is drawn here, then placed
    m.reach = (Math.hypot(m.hw, m.hh) / 2 + maxR * 1.6) * 1.14 * 1.55 + m.scatter + m.drift + 4;
    w.m = m;
    if (ip) ip.mark(`built word ${i + 1} (${(performance.now() - t0).toFixed(0)} ms)`, t0);
  }

  // words canvas: wipe only what was drawn last frame
  let wipe = [];
  function wordsFrame(dt) {
    wx.setTransform(R, 0, 0, R, 0, 0);
    for (const b of wipe) wx.clearRect(b[0], b[1], b[2], b[3]);
    wipe = [];
    if (drawRipple(dt)) wipe.push(ripBox);
    for (const w of seq) {
      if (w.done || w.start == null || T < w.start) continue;
      if (!w.m) buildWord(w);
      if (drawWord(w)) {
        const m = w.m, r = Math.max(m.reach, Math.hypot(m.pw, m.ph) / 2 * (w.last ? 1.8 : 1) * (1 + INFLATE) + 2);
        wipe.push([m.x - r, m.y - r, r * 2, r * 2]);
      } else w.done = true;
    }
  }

  // one word: a small puff at its centre, the letters push out of it (home-240; before, the smoke
  // gathered in from around the word), it swells a moment (its smoke drifting up), then its soft poof
  function drawWord(w) {
    const m = w.m, age = T - w.start, g = w.grow, hold = w.hold;
    const puffAge = Math.max(0, age - (g + hold)), p = clamp(puffAge / CFG.fade, 0, 1);
    const cover = w.last && puffAge > 0 ? clamp(puffAge / CFG.cover, 0, 1) : 0;
    if (w.last ? cover >= 1 : p >= 1) return false;

    // while it holds, the word swells a little, faster towards the end (pressure building), then pops
    const held = clamp(age - g, 0, hold), x = clamp(held / w.swell, 0, 1), inflate = x * x;
    const scale = (0.82 + 0.32 * sm(0, Math.max(0.05, g), age)) * (1 + INFLATE * inflate);
    const wa = sm(0, 0.15, age) * (1 - (w.last ? sm(0.02, 0.3, p) : sm(0, 0.25, p)));

    wx.setTransform(R, 0, 0, R, m.x * R, m.y * R);
    wx.rotate(m.rot);
    if (age < 0.32) {   // the small puff the word comes out of: bursts, then fades as the letters sharpen
      const bt = age / 0.32, sb = Math.sqrt(bt);
      cloud(m, 0.15 + 0.5 * bt, 0.35 + 0.65 * sb, 0.35 + 0.55 * sb, 0.75 * sm(0, 0.06, age) * (1 - sm(0.25, 1, bt)));
    }
    if (wa > 0.002) {
      wx.scale(scale, scale);
      wx.globalAlpha = wa * (0.84 + 0.12 * inflate) * sm(0.08, 0.28, age);   // glow: after the puff; brightens as it swells
      wx.drawImage(m.halo, -m.hw / 2, -m.hh / 2, m.hw, m.hh);
      const dr = m.drift, rise = held * m.fs * 0.013, swell = 1 + 0.1 * inflate;
      for (const q of m.pts) {   // smoke starts packed at the centre and pushes out into the letters
        const t = clamp((age - q.ph * 0.008) / 0.28, 0, 1), f = 0.08 + 0.92 * backOut(t);
        const r = q.r * (1 + (1 - sm(0, 0.8, t)) * 0.7) * swell;
        wx.globalAlpha = clamp(wa * q.a * (0.55 + 0.45 * sm(0, 0.5, t)), 0, 1);
        wx.drawImage(q.s,
          q.x * f + Math.sin(T * 2.4 + q.ph) * dr - r,
          q.y * f + Math.cos(T * 2.1 + q.ph) * dr - rise - r, r * 2, r * 2);
      }
      wx.scale(1 / scale, 1 / scale);
    }
    if (puffAge <= 0) return true;

    // the poof: the original's soft round cloud (puffs in a small picture, given a soft edge and
    // the lavender, then placed); the last one swells and melts into the closing mist
    const ca = sm(0, 0.2, p) * (w.last ? 1 - sm(0.3, 0.75, cover) : 1 - sm(0.32, 1, p));
    if (ca > 0.002) cloud(m, p, 1 + 0.45 * sm(0, 1, p), (w.last ? 1 + 0.8 * sm(0, 0.75, cover) : 1) * (1 + INFLATE), ca);   // from the swollen word
    return true;
  }

  // a soft round cloud of puffs (drawn in a small picture, given a soft edge and the lavender, then
  // placed): the poof at progress p, size `fill`; also the small puff each word comes out of
  function cloud(m, p, swell, fill, alpha) {
    const b = m.bx;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'source-over';
    b.clearRect(0, 0, 280, 280);
    for (const q of m.nodes) {
      const x = 140 + (q.nx + q.vx * p + Math.sin(p * 3.4 + q.ph) * 0.032 * p) * 280;
      const y = 140 + (q.ny + q.vy * p + Math.cos(p * 3 + q.ph) * 0.032 * p) * 280;
      const rad = q.r * swell * 140, c = Math.cos(q.ph + p), n = Math.sin(q.ph + p);
      b.setTransform(c, n, -n, c, x, y);
      b.globalAlpha = q.a;
      b.drawImage(q.s, -rad, -rad, rad * 2, rad * 2);
    }
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalAlpha = 1;
    b.globalCompositeOperation = 'destination-in'; b.drawImage(poofMask, 0, 0);
    b.globalCompositeOperation = 'source-atop'; b.drawImage(poofTint, 0, 0);
    b.globalCompositeOperation = 'source-over';
    wx.globalAlpha = alpha;
    wx.drawImage(m.buf, -m.pw * fill / 2, -m.ph * fill / 2, m.pw * fill, m.ph * fill);
  }

  /* ---------- taps ("casting the spell"): anywhere, counted, so quick taps keep the usual pace ---------- */
  const taps = [];
  ov.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (phase !== 'words' || taps.length >= (seq.length || 6)) return;
    taps.push(T);
    if (ip) ip.mark('tap ' + taps.length);
  });
  // each word starts at its usual time, or at its tap if that comes later (then all later ones move too)
  function schedule() {
    let prev = null;
    for (const w of seq) {
      const base = prev == null ? Math.max(CFG.firstWord, wordsAt) : prev + (w.last ? CFG.last.gap : CFG.gap);
      w.base = base;
      w.start = taps.length > w.i ? Math.max(base, taps[w.i]) : null;
      if (w.start == null) return w;     // this one waits for its tap
      prev = w.start;
    }
    return null;
  }

  // while a word waits for its tap, a faint lavender ripple pulses in the lower third (the original's)
  let waitT = 0, ripA = 0, ripT = 0, ripBox = [0, 0, 0, 0];
  function drawRipple(dt) {
    const wt = waiting && T >= waiting.base;
    waitT = wt ? waitT + dt : 0;
    const target = wt && waitT > 0.4 ? 1 : 0;
    ripA += (target - ripA) * Math.min(1, dt * (target ? 2.5 : 8));
    if (ripA < 0.01) { ripA = 0; ripT = 0; return false; }
    ripT += dt;
    const R0 = Math.min(W, H) * 0.13, x = W * 0.5, y = H * 5 / 6 - R0;
    const PER = 2.6, GAP = PER / 2, GATHER = 0.35, ECHO = 0.18;
    const grow = Math.min(1, Math.max(0, waitT - 0.4) / 6), Rr = R0 * (1 + 0.2 * grow), lum = ripA * (1 + 0.3 * grow);
    wx.setTransform(R, 0, 0, R, 0, 0);
    wx.strokeStyle = wx.fillStyle = '#d6cbea';
    const ring = (r, a, lw) => {
      wx.beginPath(); wx.arc(x, y, r, 0, 6.283);
      wx.globalAlpha = a * 0.12; wx.lineWidth = 7 * lw; wx.stroke();
      wx.globalAlpha = a * 0.4; wx.lineWidth = 1.5 * lw; wx.stroke();
    };
    const k = Math.floor(ripT / GAP);
    for (let j = k - 1; j <= k; j++) {
      if (j < 0) continue;
      const born = j * GAP + GATHER;
      const p = (ripT - born) / PER;
      if (p >= 0 && p < 1) { const e = 1 - (1 - p) * (1 - p) * (1 - p); ring(Rr * (0.15 + e), lum * Math.min(1, p * 6) * (1 - p) * (1 - p), 1); }
      const q = (ripT - born - ECHO) / (PER * 0.8);
      if (q >= 0 && q < 1) { const e = 1 - (1 - q) * (1 - q) * (1 - q); ring(Rr * (0.1 + 0.6 * e), lum * 0.55 * Math.min(1, q * 6) * (1 - q) * (1 - q), 0.8); }
    }
    const c = ripT - k * GAP;
    const d = c < GATHER ? (1 - Math.cos(Math.PI * c / GATHER)) / 2 : Math.max(0, 1 - (c - GATHER) / 0.25);
    if (d > 0.01) {
      wx.globalAlpha = lum * d * 0.18; wx.beginPath(); wx.arc(x, y, 3 + 6 * d, 0, 6.283); wx.fill();
      wx.globalAlpha = lum * d * 0.55; wx.beginPath(); wx.arc(x, y, 1 + 1.6 * d, 0, 6.283); wx.fill();
    }
    const rb = Rr * 1.16 + 6;
    ripBox = [x - rb, y - rb, rb * 2, rb * 2];
    return true;
  }

  /* ---------- the strip under the clock and battery ----------
     In the Home Screen app that strip shows the page's own colour, not the intro, so (as the original
     did) it follows the mist: mist lavender ↔ dark, or ↔ the sky's colour at the end. Written only when
     it changes, at most 20 times a second. */
  const MIST_TOP = [216, 207, 235], DARK = [14, 4, 22];   // the mist's shade at the top (measured on his recording)
  // how much mist there is just under the strip while it clears over Home (by q), measured frame by
  // frame on his recordings (home-235/236); read between the points. (While the closing mist covers,
  // mistCover works it out from the puffs themselves.)
  const CLEAR_CURVE = [[0, 1], [0.3, 0.92], [0.4, 0.85], [0.45, 0.75], [0.5, 0.58], [0.55, 0.35], [0.6, 0.12], [0.7, 0], [1, 0]];
  function curve(pts, v) {
    for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) {
      const [a, fa] = pts[i - 1], [b, fb] = pts[i];
      return fa + (fb - fa) * (v - a) / (b - a);
    }
    return pts[pts.length - 1][1];
  }
  let bgCol = '', bgAt = -1e9;
  function stripColour(f, to) {          // f 1 = mist, 0 = `to`
    const now = performance.now();
    if (now - bgAt < 50 && f > 0.001 && f < 0.999) return;
    const c = to.map((v, i) => Math.round(v + (MIST_TOP[i] - v) * f)), col = `rgb(${c})`;
    if (col === bgCol) return;
    bgCol = col; bgAt = now;
    root.style.setProperty('background', col, 'important');
    if (document.body) document.body.style.setProperty('background', col, 'important');
  }
  function stripReset() {
    root.style.removeProperty('background');
    if (document.body) document.body.style.removeProperty('background');
    bgCol = '';
  }
  function skyTop() {                    // Home's sky colour at the top, as [r, g, b]
    const v = getComputedStyle(root).getPropertyValue('--skyTop').trim(), m = v.match(/\d+(\.\d+)?/g);
    if (m && m.length >= 3 && v.startsWith('rgb')) return m.slice(0, 3).map(Number);
    if (/^#[0-9a-f]{6}$/i.test(v)) return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16));
    return DARK;
  }

  /* ---------- clock ---------- */
  let T = 0, last = 0, smooth = 0, raf = 0;
  let sky = null, done = false, opening = true, phase = 'words', clearAt = -1, wordsAt = 0, waiting = null, words = null;

  function frame(now) {
    if (ip) {
      ip.f.push(now);
      if (!ip.r && root.classList.contains('ready')) { ip.r = 1; ip.mark('Home says ready'); }
    }
    const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) / SLOW : 0;
    smooth = last && now - last < 45 ? smooth + 1 : 0;
    last = now;
    T += dt;

    // the CSS mist (= launch image) stays under the canvas until the canvas is really on screen
    if (ov.classList.contains('mist') && (smooth >= 3 || T > 0.5)) ov.classList.remove('mist');

    if (phase === 'words') {
      if (opening) {
        const p = T / CFG.mistClear;
        if (p < 1) { mistClear(p, puffs); stripColour(1 - sm(0.15, 0.85, p), DARK); }   // curves fitted to the mist in his recording
        else {
          opening = false;
          stripReset();
          mistStart(0);
          mc.style.visibility = 'hidden';
          root.classList.add('misted');
          if (ip) ip.mark('opening mist gone');
          if (!seq.length) { finish(); return; }     // no words could be loaded: straight to Home
        }
      }
      if (seq.length) {
        waiting = schedule();
        // the last word stays readable until Home is ready (it never reveals an unready Home)
        const L = seq[seq.length - 1];
        if (L.start != null && T >= L.start + L.grow + L.hold && !root.classList.contains('ready') && !L.poofed) L.hold += dt;
        else if (L.start != null && T >= L.start + L.grow + L.hold) L.poofed = true;
        wordsFrame(dt);
        const coverAt = L.start != null && L.poofed ? L.start + L.grow + L.hold : -1;
        if (coverAt >= 0 && T >= coverAt) {
          const m = L.m;
          if (!endPuffs) {
            endPuffs = makeEndPuffs(m.x, m.y);
            mc.style.visibility = '';
            ov.classList.add('cover');
            if (ip) ip.mark('last word poofs: closing mist');
          }
          const c = clamp((T - coverAt) / CFG.cover, 0, 1);
          stripColour(mistCover(c, endPuffs), DARK);
          if (c >= 1) {
            // the screen is all mist: show Home under it now, so its first drawing is never seen
            phase = 'hold';
            wx.setTransform(1, 0, 0, 1, 0, 0); wx.clearRect(0, 0, wc.width, wc.height);
            wc.style.display = 'none';
            ov.classList.add('out');
            root.classList.remove('spell-on', 'misted');
            if (ip) ip.mark('closing mist full: Home shown under it');
          }
        }
      }
    } else if (phase === 'hold') {
      // wait for the phone to have drawn Home once (its first frames are slow; under the still,
      // full mist nobody sees them): 4 smooth frames in a row
      if (root.classList.contains('ready') && smooth >= 4) { phase = 'clear'; clearAt = T; if (ip) ip.mark('mist clears over Home'); }
    } else {
      const q = clamp((T - clearAt) / CFG.clear, 0, 1);
      if (q >= 1) { finish(); return; }
      const e = q * q * (3 - 2 * q);           // eases in and out: starts from rest, settles softly
      mistClear(e, endPuffs);
      // Home is showing now, and each change of the page colour makes the phone repaint it: so the strip
      // follows the mist in 8 small steps instead of ~40 (home-233 #introperf: 13 late frames with ~40;
      // 5 steps were visible jumps and stopped short of Home's colour). Rounded, so the last step lands on it.
      stripColour(Math.round(curve(CLEAR_CURVE, q) * 8) / 8, sky || (sky = skyTop()));
    }
    raf = requestAnimationFrame(frame);
  }

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    ov.remove();
    stripReset();
    root.classList.remove('spell-on', 'misted');
    if (ip) { ip.mark('intro gone'); setTimeout(perfReport, 400); }
  }

  /* ---------- start ---------- */
  size();
  if (window.ResizeObserver) new ResizeObserver(() => {
    // iOS can settle the Home Screen app's height a moment after launch, without a resize event
    const b = ov.getBoundingClientRect();
    if (Math.abs(b.width - W) > 0.5 || Math.abs(b.height - H) > 0.5) size();
  }).observe(ov);
  raf = requestAnimationFrame(frame);

  // words (intro.txt) and the letters' font; each word is built in the quiet time before it shows
  const fontP = document.fonts ? document.fonts.load(font(64)).catch(() => {}) : Promise.resolve();
  const textP = fetch('intro.txt').then(r => r.ok ? r.text() : '').catch(() => '');
  Promise.all([fontP, textP]).then(([, t]) => {
    words = String(t || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 6);
    if (ip) ip.mark(`font + ${words.length} words loaded`);
    if (!words.length) { if (!opening) finish(); return; }
    const n = words.length;
    wordsAt = T;
    seq = words.map((text, i) => {
      const last = i === n - 1 && n > 1;
      return { text, i, last, spec: last ? LAYOUT[2] : LAYOUT[i % 2], base: 0, start: null, m: null, done: false,
        grow: last ? CFG.last.grow : CFG.grow, hold: last ? CFG.last.hold : CFG.hold,
        swell: last ? CFG.last.hold : CFG.hold };   // how long it takes to swell (the last word may hold longer)
    });
    // build each word in the quiet time before it shows, one per task
    const prep = i => { if (i < seq.length && phase === 'words') { if (!seq[i].m) buildWord(seq[i]); setTimeout(() => prep(i + 1), 0); } };
    setTimeout(() => prep(0), 0);
  });
})();
