/* Shelf launch intro (rebuilt from scratch Dec 2026; the old one is intro-old.js, unused).
   The lavender mist (same as the launch image) clears and the first word forms as it fades.
   Each word stays still while a lavender light pulses inside its smoke, until a tap anywhere; the tap
   bursts it in a soft poof and the next word forms.
   The last word's poof grows into a full-screen mist, which clears over Home once Home is ready.
   Words come from intro.txt.

   Built to be cheap on the phone:
   - every soft shape (mist puffs, smoke wisps, glows, each finished word) is drawn into small
     pictures once, before it is needed; a frame only places and fades them;
   - a waiting word is 2 ready pictures cross-faded (living smoke) + its lit copy, not hundreds of wisps;
   - the mist has its own half-resolution canvas, drawn only while it moves;
   - the words canvas wipes only the area drawn last frame;
   - Home stays hidden (not combined into the screen) until the closing mist covers everything.
   All timings are in CFG. */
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
    firstWord: 1.5,   // word 1 starts forming, while the mist fades
    form: 0.3,        // a word gathers out of scattered smoke
    pulseAfter: 0.4,  // then, after this pause, a light starts to pulse inside it (inviting a tap)
    pulsePer: 1.8,    // one pulse of the light inside
    pulseGrow: 6,     // the light gets a little stronger over this many seconds of waiting
    poof: 1.4,        // a tapped word goes poof: a soft cloud that melts away
    nextAfter: 0.25,  // the next word starts forming this long after the tap
    cover: 1.0,       // the last word's poof grows into the full-screen mist
    clear: 2.1        // that mist clears over Home
  };
  // where each word sits (fraction of the screen from the centre), its tilt and size
  const LAYOUT = [
    { dx: -0.013, dy: -0.128, rot: -12.1, scale: 1 },
    { dx: 0.064, dy: 0.012, rot: 10.2, scale: 1 },
    { dx: 0.030, dy: -0.091, rot: -9.4, scale: 2 }      // the last word
  ];
  // the pulse: the word stays still and a lavender light glows up and dims inside its smoke
  // (only inside the letters, like the light in the ghost's heart: nothing glows outside them)
  const GLOW = {
    edge: '#8a55c2',    // the outer wisps: deep violet, like the shadowed folds of lit smoke
    glow: '#e9b6f6',    // the light spreading through the smoke: pink-lavender
    heart: '#fff2ff',   // its heart, along the very middle of the strokes: almost white
    peak: 0.9,          // the light's strength at the top of a pulse
    soft: 0.13          // how softly the light's edge follows the letters (in letter heights)
  };
  // the formed words drift, softly (magic, not a dance): a very slow wave runs through each word
  // (letters rise, dip and tilt a touch in turn), and the whole word floats and sways a hair. Sizes in letter heights, times in seconds.
  const MOVE = { wave: 0.012, waves: 0.5, wavePer: 6.5, tilt: 0.25, bob: 0.015, bobPer: 6.2, sway: 0.6, swayPer: 7.5 };
  // the poof: a soft cloud that gathers where the word was and melts away, mostly in place
  // (the original intro's cloud, calmer): its size (× the original), how far its puffs drift and
  // swell, how slowly the word melts into it
  const POOF = { size: 0.8, drift: 0.45, swell: 0.2, melt: 0.5 };
  // the letters: a little bigger and bolder than the original intro's, with their holes kept open
  const MEAT = { size: 1.12, bold: 0.05 };   // size × ; extra stroke width (in letter heights)
  const FUZZ = 0.9;          // how soft the smoke letters are
  const GROWN = 1.14;        // a formed word's size (it gathers from 0.82 of this)
  const FONT = '"IM Fell English", "Palatino Linotype", Georgia, serif';
  const font = px => `italic 600 ${px.toFixed(2)}px ${FONT}`;
  const SLOW = location.hash === '#slowintro' ? 6 : 1;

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
  // the mist clearing: p 0 = full screen, 1 = gone (opening, and again at the end over Home)
  function mistClear(p, P) {
    mistStart(1 - sm(0, 0.22, p));
    const e = 1 - Math.pow(1 - p, 2.2);
    for (const q of P) {
      const go = (W * 0.16 + q.L * 0.45) * q.sp * e;
      puff(q.s,
        q.x + q.ux * go + Math.sin(p * 4.2 + q.ph) * W * 0.05 * p,
        q.y + q.uy * go * 0.8 - H * 0.13 * q.sp * e,
        q.r * (1 + 1.1 * e), q.rot + q.spin * p, 1 - sm(q.go, q.go + 0.5, p));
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
    mistStart(sm(0.6, 1, c));
    for (const q of P) {
      const t = clamp((c - q.d) / (1 - q.d), 0, 1);
      if (t <= 0) continue;
      const e = sm(0, 1, t);
      puff(q.s, q.sx + (q.x - q.sx) * e, q.sy + (q.y - q.sy) * e, q.r * (0.6 + 0.4 * e), q.rot - q.spin * (1 - e) * 0.6, sm(0, 0.85, t));
    }
    mistEnd();
  }

  /* ---------- words ---------- */
  let seq = [];
  function buildWord(w) {
    const t0 = performance.now(), spec = w.spec, i = w.i, text = w.text;
    const baseFs = Math.min(W, H) * 0.1725 * MEAT.size, fs = baseFs * spec.scale;
    const normFs = baseFs * Math.pow(spec.scale, 0.55);
    const dens = 1 / Math.pow(Math.max(0.5, spec.scale), 0.45), fuzzA = 1 / Math.pow(FUZZ, 0.52);

    // find the letters' shape on a small canvas (at most 220 px)
    const sFs = Math.min(normFs, 96), sc = canvas(8, 8).getContext('2d');
    sc.font = font(sFs);
    const mw = Math.max(20, sc.measureText(text).width);
    const rawW = mw + sFs * 1.1, rawH = sFs * 1.75, fit = Math.min(1, 220 / Math.max(rawW, rawH));
    const bw = Math.max(48, Math.ceil(rawW * fit)), bh = Math.max(48, Math.ceil(rawH * fit)), dFs = sFs * fit, k = fs / dFs;
    sc.canvas.width = bw; sc.canvas.height = bh;
    const ink = (x, f) => {          // the letters, made bolder by an outline of the same colour
      x.font = font(f); x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineJoin = 'round'; x.lineWidth = f * MEAT.bold; x.strokeStyle = x.fillStyle;
      x.fillText(text, 0, 0); if (MEAT.bold > 0) x.strokeText(text, 0, 0);
    };
    sc.fillStyle = '#fff'; sc.translate(bw / 2, bh * 0.52); ink(sc, dFs); sc.setTransform(1, 0, 0, 1, 0, 0);
    const data = sc.getImageData(0, 0, bw, bh).data;

    const rand = rng(5501 + i * 4099), step = Math.max(1.8, dFs / 32), raw = [];
    let maxR = 0;
    for (let y = 1; y < bh - 1; y += step) for (let x = 1; x < bw - 1; x += step) {
      const a = data[(Math.round(y) * bw + Math.round(x)) * 4 + 3];
      if (a <= 84) continue;
      const r = normFs * (0.088 + rand() * 0.056) * FUZZ;
      if (r > maxR) maxR = r;
      raw.push({ x: (x - bw / 2) * k, y: (y - bh * 0.52) * k, r, a: (a < 215 ? 0.56 : 0.88) * dens * 0.64 * fuzzA,
        ph: rand() * 6.283, ang: rand() * 6.283, s: wispSpr[Math.floor(rand() * 8)], sp: 0.6 + rand() * 0.8 });
    }
    const maxPts = Math.round(520 * Math.pow(dens, 0.6) * MEAT.size * MEAT.size * (1 + MEAT.bold * 5));   // same density as the original
    const pts = raw.length > maxPts ? raw.filter(() => rand() < maxPts / raw.length) : raw;

    // soft glow behind the letters (blurred once)
    const halo = canvas(bw, bh), hx = halo.getContext('2d');
    hx.shadowColor = '#c3b4e2'; hx.shadowBlur = Math.max(8, dFs * 0.26);
    hx.fillStyle = `rgba(235,228,250,${(0.2 * dens).toFixed(3)})`;
    hx.translate(bw / 2, bh * 0.52); ink(hx, dFs); hx.setTransform(1, 0, 0, 1, 0, 0);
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
    // the formed word, letter by letter, so the letters can move on their own. For each letter:
    // A = its smoke (still: no drifting); L = its inner light
    // (a soft light along the middle of its strokes, drawn with a shadow only: the letter is off-canvas)
    const chars = [...text], full = sc.measureText(text).width, pad = maxR * 1.6 + m.drift;
    const cen = [];
    let pre = '';
    for (const ch of chars) {
      if (ch.trim()) cen.push({ ch, cx: (sc.measureText(pre).width + sc.measureText(ch).width / 2 - full / 2) * k, pts: [] });
      pre += ch;
    }
    for (const p of pts) {             // each wisp belongs to the nearest letter
      let best = cen[0];
      for (const c of cen) if (Math.abs(c.cx - p.x) < Math.abs(best.cx - p.x)) best = c;
      best.pts.push(p);
    }
    const hpad = pad;
    m.letters = cen.map((L, j) => {
      const b0 = j ? (cen[j - 1].cx + L.cx) / 2 : -1e5, b1 = j < cen.length - 1 ? (L.cx + cen[j + 1].cx) / 2 : 1e5;
      let x0 = L.cx - fs * 0.35, x1 = L.cx + fs * 0.35;
      for (const p of L.pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); }
      x0 = Math.max(x0 - hpad, b0 - hpad); x1 = Math.min(x1 + hpad, b1 + hpad);
      const lw = x1 - x0, lh = m.hh + pad * 2, ox = (x0 + x1) / 2, o = { ox, cx: L.cx, w: lw, h: lh, j };
      {
        const c = o.A = canvas(lw * R, lh * R), x = c.getContext('2d');
        x.setTransform(R, 0, 0, R, c.width / 2 - ox * R, c.height / 2);
        wisps(x, L.pts, 0, 0, m.drift, 1);
      }
      // the letter lit from within (like smoke with a light inside it): its own smoke, deep violet in its
      // outer wisps, glowing pale pink-white where the light is, along the middle of its strokes (blurred
      // letters drawn with their shadow only, the letters themselves off-canvas, kept to the smoke)
      const c = o.L = canvas(lw * R, lh * R), x = c.getContext('2d'), off = c.width * 2;
      x.drawImage(o.A, 0, 0);
      x.globalCompositeOperation = 'source-atop';
      x.fillStyle = GLOW.edge; x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = '#000'; x.shadowOffsetX = off;
      x.setTransform(R * k, 0, 0, R * k, c.width / 2 + (L.cx - ox) * R - off, c.height / 2);
      x.font = font(dFs); x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = GLOW.glow; x.shadowBlur = fs * GLOW.soft * R;
      x.fillText(L.ch, 0, 0);                                                // the light spreading through it...
      x.shadowColor = GLOW.heart; x.shadowBlur = fs * GLOW.soft * 0.6 * R;
      x.fillText(L.ch, 0, 0);                                                // ...and its bright heart
      return o;
    });
    m.span = Math.max(fs, cen.length > 1 ? cen[cen.length - 1].cx - cen[0].cx : fs);
    m.left = cen.length ? cen[0].cx : 0;
    // the poof: a cloud of lavender puffs around the word
    const prand = rng(7331 + i * 2111), N = 26, worldW = mw * (fs / sFs);
    const rx = clamp((worldW / fs) * 0.14, 0.18, 0.3);
    m.pw = Math.max(worldW * 1.9, fs * 3.5) * POOF.size; m.ph = Math.max(fs * 3.1, m.pw * 0.88 / POOF.size) * POOF.size;
    m.nodes = [];
    for (let j = 0; j < N; j++) {
      const a = (j / N) * 6.283 + (prand() - 0.5) * 0.45, d = Math.pow(prand(), 0.58);
      m.nodes.push({ nx: Math.cos(a) * d * rx, ny: Math.sin(a) * d * 0.17,
        vx: Math.cos(a) * (0.1 + prand() * 0.12), vy: Math.sin(a) * (0.09 + prand() * 0.11) - (0.03 + prand() * 0.035),
        r: 0.26 + prand() * 0.12, ph: prand() * 6.283, a: 0.42 + prand() * 0.24, s: mistSpr[j % 4] });
    }
    for (let j = 0; j < 6; j++) {       // a fuller middle, so it is a puff, not a ring
      const a = prand() * 6.283, d = prand() * 0.35;
      m.nodes.push({ nx: Math.cos(a) * d * rx, ny: Math.sin(a) * d * 0.17,
        vx: Math.cos(a) * 0.04, vy: -0.03 - prand() * 0.02,
        r: 0.24 + prand() * 0.1, ph: prand() * 6.283, a: 0.38 + prand() * 0.2, s: mistSpr[j % 4] });
    }
    m.buf = canvas(280, 280); m.bx = m.buf.getContext('2d');   // the poof is drawn here, then placed
    m.reach = Math.max(m.hw / 2 + pad, ...m.letters.map(o => Math.hypot(Math.abs(o.ox) + o.w / 2, o.h / 2))) * GROWN + fs * (MOVE.wave + MOVE.bob) * 2 + fs * 0.2;
    w.m = m;
    if (ip) ip.mark(`built word ${i + 1} (${(performance.now() - t0).toFixed(0)} ms)`, t0);
  }
  // glow + smoke wisps; conv 1 = scattered, 0 = formed; u = which way the smoke has drifted
  function smoke(x, m, conv, u, alpha, bare) {
    if (!bare) {
      x.globalAlpha = alpha * 0.84;
      x.drawImage(m.halo, -m.hw / 2, -m.hh / 2, m.hw, m.hh);
    }
    wisps(x, m.pts, m.scatter * conv, u, m.drift, alpha, 1 + conv * 0.55);
  }
  function wisps(x, list, sc, u, dr, alpha, grow = 1) {
    for (const p of list) {
      const r = p.r * grow;
      x.globalAlpha = clamp(alpha * p.a, 0, 1);
      x.drawImage(p.s,
        p.x + Math.cos(p.ang) * sc + Math.sin(u + p.ph) * dr - r,
        p.y + Math.sin(p.ang) * sc + Math.cos(u + p.ph) * dr - r, r * 2, r * 2);
    }
  }

  // words canvas: wipe only what was drawn last frame
  let wipe = [];
  function wordsFrame() {
    wx.setTransform(R, 0, 0, R, 0, 0);
    for (const b of wipe) wx.clearRect(b[0], b[1], b[2], b[3]);
    wipe = [];
    for (const w of seq) {
      if (w.done || T < w.at) continue;
      if (!w.m) buildWord(w);
      if (drawWord(w)) {
        const m = w.m, r = w.tap == null ? m.reach : Math.max(m.reach, Math.hypot(m.pw, m.ph) / 2 * (w.last ? 1.8 : 1) + 2);
        wipe.push([m.x - r, m.y - r, r * 2, r * 2]);
      } else w.done = true;
    }
  }
  function drawWord(w) {
    const m = w.m, age = T - w.at;
    // the poof's progress (the original intro's timing): 0 until tapped
    const p = w.tap == null ? 0 : clamp((T - w.tap) / CFG.poof, 0, 1);
    const cover = w.last && w.tap != null ? clamp((T - w.tap) / CFG.cover, 0, 1) : 0;
    if (w.tap != null && (w.last ? cover >= 1 : p >= 1)) return false;
    wx.setTransform(R, 0, 0, R, m.x * R, m.y * R);
    wx.rotate(m.rot);

    // the word: still; it fades as its poof takes over
    const a = w.tap == null ? 1 : 1 - (w.last ? sm(0.02, 0.3, p) : sm(0.05, POOF.melt, p));
    if (a > 0.002) {
      if (age < CFG.form) {
        // gathering out of scattered smoke (drawn live, only for these few frames)
        const sc = GROWN * (0.82 + 0.18 * sm(0, CFG.form, age));
        wx.scale(sc, sc);
        smoke(wx, m, 1 - sm(0, 0.18, age), 0, sm(0, 0.15, age) * a);
        wx.scale(1 / sc, 1 / sc);
      } else {
        const t = age - CFG.form, tw = t - CFG.pulseAfter;
        // the light inside: glows up and dims, a little stronger the longer the word waits
        let glow = 0;
        if (tw > 0) glow = sm(0, 0.6, tw) * (0.75 + 0.25 * Math.min(1, tw / CFG.pulseGrow)) * (1 - Math.cos(tw * 6.283 / CFG.pulsePer)) / 2 * a * GLOW.peak;
        // the movement (eases in from the still, just-formed word): the whole word bobs and sways,
        // and a slow wave runs through it, each letter rising, dipping and tilting in turn
        const ws = sm(0, 2.5, t), f = m.fs, T2 = 6.283;
        wx.save();
        wx.rotate(MOVE.sway * Math.PI / 180 * Math.sin(t * T2 / MOVE.swayPer + 1) * ws);
        wx.translate(0, MOVE.bob * f * Math.sin(t * T2 / MOVE.bobPer) * ws);
        wx.scale(GROWN, GROWN);
        wx.globalAlpha = a * 0.84;            // the word's soft glow, whole (it moves with the word)
        wx.drawImage(m.halo, -m.hw / 2, -m.hh / 2, m.hw, m.hh);
        const kx = T2 * MOVE.waves / m.span, amp = MOVE.wave * f * ws;
        for (const o of m.letters) {
          const ph = kx * (o.cx - m.left) - t * T2 / MOVE.wavePer;
          wx.save();
          wx.translate(o.ox, amp * Math.sin(ph));
          wx.rotate(Math.atan(amp * kx * Math.cos(ph)) * MOVE.tilt);
          wx.globalAlpha = a; wx.drawImage(o.A, -o.w / 2, -o.h / 2, o.w, o.h);                                // the smoke at rest
          if (glow > 0.004) { wx.globalAlpha = glow; wx.drawImage(o.L, -o.w / 2, -o.h / 2, o.w, o.h); }   // ...lit from within
          wx.restore();
        }
        wx.restore();
      }
    }
    if (w.tap == null) return true;

    // the poof: the original intro's soft round cloud (puffs in a small picture, given a soft edge
    // and the lavender, then placed); the last one swells and melts into the closing mist
    const ca = sm(0, 0.3, p) * (w.last ? 1 - sm(0.3, 0.75, cover) : 1 - sm(0.4, 1, p));
    if (ca > 0.002) {
      const b = m.bx, swell = 1 + POOF.swell * sm(0, 1, p), dp = p * POOF.drift;
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalCompositeOperation = 'source-over';
      b.clearRect(0, 0, 280, 280);
      for (const q of m.nodes) {
        const x = 140 + (q.nx + q.vx * dp + Math.sin(p * 3.4 + q.ph) * 0.032 * dp) * 280;
        const y = 140 + (q.ny + q.vy * dp + Math.cos(p * 3 + q.ph) * 0.032 * dp) * 280;
        const rad = q.r * swell * 140, c = Math.cos(q.ph + dp), n = Math.sin(q.ph + dp);
        b.setTransform(c, n, -n, c, x, y);
        b.globalAlpha = q.a;
        b.drawImage(q.s, -rad, -rad, rad * 2, rad * 2);
      }
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalAlpha = 1;
      b.globalCompositeOperation = 'destination-in'; b.drawImage(poofMask, 0, 0);
      b.globalCompositeOperation = 'source-atop'; b.drawImage(poofTint, 0, 0);
      b.globalCompositeOperation = 'source-over';
      const fill = w.last ? 1 + 0.8 * sm(0, 0.75, cover) : 1;
      wx.globalAlpha = ca;
      wx.drawImage(m.buf, -m.pw * fill / 2, -m.ph * fill / 2, m.pw * fill, m.ph * fill);
    }
    return true;
  }

  /* ---------- taps: anywhere; each one bursts the word that is showing ---------- */
  ov.addEventListener('pointerdown', e => {
    e.preventDefault();
    const w = seq.find(w => w.tap == null && T >= w.at);
    if (!w) return;
    w.tap = T;
    if (ip) ip.mark('tap word ' + (w.i + 1));
    const n = seq[w.i + 1];
    if (n) n.at = T + CFG.nextAfter;
    else coverAt = T;
  });

  /* ---------- clock ---------- */
  let T = 0, last = 0, smooth = 0, raf = 0;
  let done = false, opening = true, coverAt = -1, phase = 'words', clearAt = -1, words = null;
  const NEVER = 1e9;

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
        if (p < 1) mistClear(p, puffs);
        else {
          opening = false;
          mistStart(0);
          mc.style.visibility = 'hidden';
          root.classList.add('misted');
          if (ip) ip.mark('opening mist gone');
          if (!seq.length) { finish(); return; }     // no words could be loaded: straight to Home
        }
      }
      if (seq.length) wordsFrame();
      if (coverAt >= 0) {
        const L = seq[seq.length - 1].m;
        if (!endPuffs) {
          endPuffs = makeEndPuffs(L.x, L.y);
          mc.style.visibility = '';
          ov.classList.add('cover');
        }
        const c = clamp((T - coverAt) / CFG.cover, 0, 1);
        mistCover(c, endPuffs);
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
    } else if (phase === 'hold') {
      // wait for Home to be ready (pictures, fonts, books) and for the phone to have drawn it once
      // (its first frames are slow; under the still, full mist nobody sees them): 4 smooth frames in a row
      if (root.classList.contains('ready') && smooth >= 4) { phase = 'clear'; clearAt = T; if (ip) ip.mark('mist clears over Home'); }
    } else {
      const q = clamp((T - clearAt) / CFG.clear, 0, 1);
      if (q >= 1) { finish(); return; }
      mistClear(q * q * (2 - q), endPuffs);   // eases in, so it starts from rest
    }
    raf = requestAnimationFrame(frame);
  }

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    ov.remove();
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
    words = String(t || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 3);
    if (ip) ip.mark(`font + ${words.length} words loaded`);
    if (!words.length) { if (!opening) finish(); return; }
    const n = words.length;
    seq = words.map((text, i) => ({
      text, i, last: i === n - 1, spec: i === n - 1 && n > 1 ? LAYOUT[2] : LAYOUT[i % 2],
      at: i ? NEVER : Math.max(CFG.firstWord, T + 0.05), tap: null, m: null, done: false
    }));
    const prep = i => { if (i < seq.length && phase === 'words') { if (!seq[i].m) buildWord(seq[i]); setTimeout(() => prep(i + 1), 0); } };
    setTimeout(() => prep(0), 0);
  });
})();
