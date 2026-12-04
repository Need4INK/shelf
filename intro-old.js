/* Bibbidi Bobbidi Boo — Moonlit Mist & Smoke-Word Intro
   Uses existing app markup, CSS classes and intro.txt.
   The final word waits for html.ready before dissolving.
*/
(function () {
  'use strict';

  const ov = document.getElementById('intro');
  const root = document.documentElement;

  let destroyed = false;
  let raf = 0;

  // Public API: call ready() when the app is ready.
  window.BibbidiIntro = {
    ready() {
      root.classList.add('ready');
    },

    destroy() {
      if (destroyed) return;
      destroyed = true;

      if (raf) cancelAnimationFrame(raf);
      removeEventListener('resize', size);

      if (ov) ov.remove();

      root.classList.remove('intro-on');
      root.style.removeProperty('background');

      if (document.body) {
        document.body.style.removeProperty('background');
      }
    }
  };

  /* ---------- Hidden measuring mode: open index.html#introperf in a new Safari tab.
     Records every frame and what else happened, then shows a report. Off otherwise. ---------- */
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
      `Shelf intro perf — ${navigator.userAgent.match(/OS [\d_]+/) || ''}, ${screen.width}x${screen.height}`,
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

  function buildTimed(it) {
    const t = performance.now();
    it.m = buildWordModel(it.w, it.i, it.spec);
    if (ip) ip.mark(`built word "${it.w}" (${(performance.now() - t).toFixed(0)} ms)`, t);
  }

  if (!ov) return;

  let seen = false;

  try {
    seen = sessionStorage.getItem('intro.shown') === '1';
    sessionStorage.setItem('intro.shown', '1');
  } catch (e) {}

  if (seen || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ov.remove();
    root.classList.remove('intro-on');
    return;
  }

  root.classList.add('intro-on');

  const CFG = {
    mistClearDur: 3.9,
    wispFuzz: 0.90,

    words: [
      { start: 1.5, grow: 0.3, hold: 0.1, fade: 1.0 },
      { start: 2.5, grow: 0.3, hold: 0.1, fade: 1.0 }
    ],

    last: {
      gap: 0.9,
      grow: 0.3,
      hold: 0.45,   // Boo stays readable a moment before it dissolves
      fade: 1.0     // its poof unfolds over the whole cover phase
    },

    // Ending: Boo's poof grows into the full-screen mist (cover),
    // the mist rests (settle), then clears over Home (clear).
    end: {
      cover: 1.0,
      settle: 0,
      clear: 2.1
    }
  };

  const LAYOUT = [
    {
      dx: -0.013,
      dy: -0.128,
      rot: -12.1 * Math.PI / 180,
      scale: 1
    },
    {
      dx: 0.064,
      dy: 0.012,
      rot: 10.2 * Math.PI / 180,
      scale: 1
    },
    {
      dx: 0.030,
      dy: -0.091,
      rot: -9.4 * Math.PI / 180,
      scale: 2
    }
  ];

  const FONT =
    'IntroFell, "Palatino Linotype", "Book Antiqua", Georgia, serif';

  const SLOW = location.hash === '#slowintro' ? 6 : 1;

  // Intro clock speed (1 = original timing, about 7.9 s with the ending).
  const SPEED = 1;

  const cv = ov.querySelector('canvas');
  if (!cv) {
    ov.remove();
    root.classList.remove('intro-on');
    return;
  }

  const ctx = cv.getContext('2d');

  let W = 1;
  let H = 1;
  let DPR = 1;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const sm = (a, b, v) => {
    const x = clamp((v - a) / Math.max(0.0001, b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };

  function mulberry32(seed) {
    let a = seed >>> 0;

    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;

      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Opening mist ---------- */

  const mg = document.createElement('canvas');
  const gx = mg.getContext('2d');

  let puffs = null;
  let spr = null;
  let mistDone = false;

  function mistGrad(x, w, h) {
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);

    g.addColorStop(0, '#faf7ff');
    g.addColorStop(1, '#beb0dc');

    x.save();
    x.translate(w / 2, h * 0.46);
    x.scale(w * 0.526, h * 0.957);
    x.fillStyle = g;
    x.fillRect(-2, -2, 4, 4);
    x.restore();
  }

  function makeSprites() {
    return [0, 1, 2, 3].map(() => {
      const s = document.createElement('canvas');
      const x = s.getContext('2d');

      s.width = s.height = 128;

      for (let i = 0; i < 16; i++) {
        const a = Math.random() * 6.28;
        const d = Math.sqrt(Math.random()) * 36;

        const cx = 64 + Math.cos(a) * d;
        const cy = 64 + Math.sin(a) * d * 0.8;
        const r = 10 + Math.random() * 16;

        const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);

        g.addColorStop(0, 'rgba(255,255,255,.3)');
        g.addColorStop(0.6, 'rgba(255,255,255,.2)');
        g.addColorStop(1, 'rgba(255,255,255,0)');

        x.fillStyle = g;
        x.fillRect(0, 0, 128, 128);
      }

      return s;
    });
  }

  function makePuffs() {
    const P = [];
    const cols = 7;
    const rows = Math.ceil(cols * H / W) + 1;
    const cw = W / (cols - 1);
    const ch = H / (rows - 1);

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = (i + (Math.random() - 0.5) * 0.8) * cw;
        const y = (j + (Math.random() - 0.5) * 0.8) * ch;

        const dx = x - W / 2;
        const dy = y - H * 0.46;
        const L = Math.hypot(dx, dy) + 1;

        P.push({
          x,
          y,
          ux: dx / L,
          uy: dy / L,
          L,
          s: spr[P.length % 4],
          r: W * (0.17 + Math.random() * 0.15),
          rot: Math.random() * 6.28,
          spin: (Math.random() - 0.5) * 1.4,
          ph: Math.random() * 6.28,
          go: Math.min(1, L / (H * 0.5)) * 0.28 + Math.random() * 0.1,
          sp: 0.55 + Math.random() * 0.6
        });
      }
    }

    return P;
  }

  function mistDraw(T) {
    if (mistDone) return;

    const p = T / CFG.mistClearDur;

    if (p >= 1) {
      mistDone = true;
      puffs = null;

      ov.classList.remove('mist');
      root.classList.add('misted');

      root.style.removeProperty('background');

      if (document.body) {
        document.body.style.removeProperty('background');
      }

      return;
    }

    mistLayer(p);
    // Keep the matching CSS mist underneath until the canvas is really on
    // screen (a few smooth frames): at launch iOS can take a few hundred ms
    // to show it, and the plain page colour flashed through meanwhile.
    if (smooth >= 3 || T > 0.5) ov.classList.remove('mist');

    // Page colour behind the overlay: write it only when it really changes,
    // and at most every 50 ms, so Home isn't restyled on every frame.
    const now = performance.now();
    if (now - bgAt < 50) return;

    const f = Math.pow(1 - p, 2);
    const col =
      `rgb(${14 + 176 * f | 0},${4 + 172 * f | 0},${22 + 198 * f | 0})`;

    if (col === bgCol) return;
    bgCol = col;
    bgAt = now;

    root.style.setProperty('background', col, 'important');

    if (document.body) {
      document.body.style.setProperty('background', col, 'important');
    }
  }

  let bgCol = '';
  let bgAt = -1e9;

  /* The mist itself at progress p (0 = full screen, 1 = gone).
     Used by the opening and again by the ending, over Home. */
  function mistBuf() {
    const gw = Math.max(1, Math.min(960, Math.ceil(W * DPR)));
    const gh = Math.max(1, Math.min(960, Math.ceil(H * DPR)));

    if (mg.width !== gw || mg.height !== gh) {
      mg.width = gw;
      mg.height = gh;
    }

    return gw / W;
  }

  function mistLayer(p, P) {
    if (!spr) spr = makeSprites();
    if (!P) P = puffs || (puffs = makePuffs());

    const k = mistBuf();
    const gw = mg.width;
    const gh = mg.height;

    gx.globalCompositeOperation = 'source-over';
    gx.clearRect(0, 0, gw, gh);
    gx.fillStyle = '#fff';

    gx.globalAlpha = 1 - sm(0, 0.22, p);

    if (gx.globalAlpha > 0) {
      gx.fillRect(0, 0, gw, gh);
    }

    const e = 1 - Math.pow(1 - p, 2.2);

    for (const q of P) {
      const a = 1 - sm(q.go, q.go + 0.5, p);
      if (a <= 0.01) continue;

      const go = (W * 0.16 + q.L * 0.45) * q.sp * e;

      const x =
        q.x +
        q.ux * go +
        Math.sin(p * 4.2 + q.ph) * W * 0.05 * p;

      const y =
        q.y +
        q.uy * go * 0.8 -
        H * 0.13 * q.sp * e;

      const r = q.r * (1 + 1.1 * e);

      gx.globalAlpha = a;
      gx.save();
      gx.translate(x * k, y * k);
      gx.rotate(q.rot + q.spin * p);
      gx.drawImage(q.s, -r * k, -r * k, r * 2 * k, r * 2 * k);
      gx.restore();
    }

    gx.globalAlpha = 1;
    gx.globalCompositeOperation = 'source-in';

    mistGrad(gx, gw, gh);

    gx.globalCompositeOperation = 'source-over';

    ctx.drawImage(mg, 0, 0, W, H);
  }

  /* Ending cloud at c (0 = just Boo's poof, 1 = full screen).
     The same puffs later clear in mistLayer: each starts small at Boo,
     drifts out to its place (near ones first) and grows. At c = 1 the
     frame is identical to mistLayer(0, P), so there is no handoff. */
  function endCloud(c, P, bx, by) {
    if (!spr) spr = makeSprites();

    const k = mistBuf();
    const gw = mg.width;
    const gh = mg.height;

    gx.globalCompositeOperation = 'source-over';
    gx.clearRect(0, 0, gw, gh);

    gx.globalAlpha = sm(0.6, 1, c);
    if (gx.globalAlpha > 0) {
      gx.fillStyle = '#fff';
      gx.fillRect(0, 0, gw, gh);
    }

    for (const q of P) {
      const t = clamp((c - q.d) / (1 - q.d), 0, 1);
      if (t <= 0) continue;

      const e = sm(0, 1, t);
      const x = q.sx + (q.x - q.sx) * e;
      const y = q.sy + (q.y - q.sy) * e;
      const r = q.r * (0.6 + 0.4 * e);

      gx.globalAlpha = sm(0, 0.85, t);
      gx.save();
      gx.translate(x * k, y * k);
      gx.rotate(q.rot - q.spin * (1 - e) * 0.6);
      gx.drawImage(q.s, -r * k, -r * k, r * 2 * k, r * 2 * k);
      gx.restore();
    }

    gx.globalAlpha = 1;
    gx.globalCompositeOperation = 'source-in';
    mistGrad(gx, gw, gh);
    gx.globalCompositeOperation = 'source-over';

    ctx.drawImage(mg, 0, 0, W, H);
  }

  let endPuffs = null;

  function makeEndPuffs(bx, by) {
    const P = makePuffs();
    const far = Math.hypot(W, H);

    // Near puffs set off first, with a little randomness so the edge
    // of the growing cloud stays ragged; each starts somewhere in Boo.
    for (const q of P) {
      q.d = 0.45 * Math.min(1, Math.hypot(q.x - bx, q.y - by) / far) +
        Math.random() * 0.15;
      // Start part of the way out, so puffs bloom in place more than they fly.
      q.sx = bx + (q.x - bx) * 0.5 + (Math.random() - 0.5) * W * 0.15;
      q.sy = by + (q.y - by) * 0.5 + (Math.random() - 0.5) * H * 0.05;
    }

    return P;
  }

  /* ---------- Fuzzy multi-lobed wisp sprites ---------- */

  const wispSprites = (function (fuzz) {
    const f = clamp(fuzz, 0.2, 2.5);
    const diff = 0.65 + 0.35 * f;

    return [0, 1, 2, 3, 4, 5, 6, 7].map(idx => {
      const s = document.createElement('canvas');
      s.width = s.height = 64;

      const x = s.getContext('2d');

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + idx * 0.71;
        const dist = (4.5 + ((i * 3 + idx) % 4) * 2.8) * diff;

        const cx = 32 + Math.cos(ang) * dist;
        const cy = 32 + Math.sin(ang) * dist;
        const rad = (11.5 + ((i + idx) % 3) * 3.4) * diff;

        const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);

        g.addColorStop(0, 'rgba(252,249,255,.44)');
        g.addColorStop(0.35, 'rgba(232,224,248,.25)');
        g.addColorStop(0.7, 'rgba(196,180,228,.08)');
        g.addColorStop(1, 'rgba(196,180,228,0)');

        x.fillStyle = g;
        x.fillRect(0, 0, 64, 64);
      }

      const core = x.createRadialGradient(32, 32, 0, 32, 32, 16 * diff);

      core.addColorStop(0, 'rgba(246,240,255,.36)');
      core.addColorStop(0.55, 'rgba(218,204,245,.14)');
      core.addColorStop(1, 'rgba(218,204,245,0)');

      x.fillStyle = core;
      x.fillRect(0, 0, 64, 64);

      return s;
    });
  })(CFG.wispFuzz);

  function makePuffCloudNodes(fs, wordWidth, index) {
    const rand = mulberry32(7331 + index * 2111);
    const nodes = [];
    const count = 26;

    const rx = clamp((wordWidth / Math.max(1, fs)) * 0.14, 0.18, 0.30);
    const ry = 0.17;

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.45;
      const d = Math.pow(rand(), 0.58);

      nodes.push({
        nx: Math.cos(a) * d * rx,
        ny: Math.sin(a) * d * ry,
        vx: Math.cos(a) * (0.10 + rand() * 0.12),
        vy: Math.sin(a) * (0.09 + rand() * 0.11) - (0.03 + rand() * 0.035),
        baseR: 0.26 + rand() * 0.12,
        ph: rand() * Math.PI * 2,
        alpha: 0.42 + rand() * 0.24
      });
    }

    return nodes;
  }

  function buildWordModel(text, index, spec) {
    const baseFs = Math.min(W * 0.1725, H * 0.1725);
    const fs = baseFs * spec.scale;
    const fuzz = clamp(CFG.wispFuzz, 0.2, 2.5);

    const normFs = baseFs * Math.pow(spec.scale, 0.55);
    const densityScale = 1 / Math.pow(Math.max(0.5, spec.scale), 0.45);
    const fuzzAlphaScale = 1 / Math.pow(fuzz, 0.52);

    const sFs = Math.min(normFs, 96);
    const mctx = document.createElement('canvas').getContext('2d');

    mctx.font = `italic 600 ${sFs.toFixed(2)}px ${FONT}`;

    const mw = Math.max(20, mctx.measureText(text).width);

    const rawW = mw + sFs * 1.1;
    const rawH = sFs * 1.75;
    const fit = Math.min(1, 220 / Math.max(rawW, rawH));

    const bw = Math.max(48, Math.ceil(rawW * fit));
    const bh = Math.max(48, Math.ceil(rawH * fit));
    const drawFs = sFs * fit;
    const worldScale = fs / drawFs;

    const off = document.createElement('canvas');
    off.width = bw;
    off.height = bh;

    const octx = off.getContext('2d');

    octx.font = `italic 600 ${drawFs.toFixed(2)}px ${FONT}`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillStyle = '#fff';
    octx.fillText(text, bw * 0.5, bh * 0.52);

    const data = octx.getImageData(0, 0, bw, bh).data;
    const total = bw * bh;

    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);

    let head = 0;
    let tail = 0;

    const push = n => {
      if (!visited[n] && data[n * 4 + 3] < 48) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    };

    for (let x = 0; x < bw; x++) {
      push(x);
      push((bh - 1) * bw + x);
    }

    for (let y = 0; y < bh; y++) {
      push(y * bw);
      push(y * bw + bw - 1);
    }

    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % bw;
      const cy = (cur / bw) | 0;

      if (cx > 0) push(cur - 1);
      if (cx + 1 < bw) push(cur + 1);
      if (cy > 0) push(cur - bw);
      if (cy + 1 < bh) push(cur + bw);
    }

    const rand = mulberry32(5501 + index * 4099);
    const step = Math.max(1.8, drawFs / 32);
    const rawPts = [];

    for (let y = 1; y < bh - 1; y += step) {
      for (let x = 1; x < bw - 1; x += step) {
        const idx = Math.round(y) * bw + Math.round(x);
        const aVal = data[idx * 4 + 3];

        if (aVal > 84 && !visited[idx]) {
          rawPts.push({
            x: (x - bw * 0.5) * worldScale,
            y: (y - bh * 0.52) * worldScale,
            baseR: normFs * (0.088 + rand() * 0.056),
            core: (aVal < 215 ? 0.56 : 0.88) * densityScale * 0.64 * fuzzAlphaScale,
            ph: rand() * Math.PI * 2,
            ang: rand() * Math.PI * 2,
            sprIdx: Math.floor(rand() * wispSprites.length)
          });
        }
      }
    }

    const maxPts = Math.round(520 * Math.pow(densityScale, 0.6));

    const pts =
      rawPts.length > maxPts
        ? rawPts.filter(() => rand() < maxPts / rawPts.length)
        : rawPts;

    const halo = document.createElement('canvas');
    halo.width = bw;
    halo.height = bh;

    const hx = halo.getContext('2d');

    hx.save();
    hx.font = `italic 600 ${drawFs.toFixed(2)}px ${FONT}`;
    hx.textAlign = 'center';
    hx.textBaseline = 'middle';
    hx.shadowColor = '#c3b4e2';
    hx.shadowBlur = Math.max(8, drawFs * 0.26);
    hx.fillStyle = `rgba(235,228,250,${(0.20 * densityScale).toFixed(3)})`;
    hx.fillText(text, bw * 0.5, bh * 0.52);
    hx.restore();

    hx.save();
    hx.globalCompositeOperation = 'destination-in';
    hx.translate(bw * 0.5, bh * 0.5);
    hx.scale(bw * 0.5, bh * 0.5);

    const mk = hx.createRadialGradient(0, 0, 0.58, 0, 0, 1);

    mk.addColorStop(0, 'rgba(255,255,255,1)');
    mk.addColorStop(0.65, 'rgba(255,255,255,.35)');
    mk.addColorStop(1, 'rgba(255,255,255,0)');

    hx.fillStyle = mk;
    hx.beginPath();
    hx.arc(0, 0, 1, 0, Math.PI * 2);
    hx.fill();
    hx.restore();

    const puffBuf = document.createElement('canvas');
    puffBuf.width = puffBuf.height = 280;

    const worldWordW = mw * (fs / sFs);
    const puffDrawW = Math.max(worldWordW * 1.9, fs * 3.5);

    return {
      index,
      fs,
      dx: spec.dx,
      dy: spec.dy,
      rot: spec.rot,
      pts,
      halo,
      haloW: bw * worldScale,
      haloH: bh * worldScale,
      puffBuf,
      puffCtx: puffBuf.getContext('2d'),
      puffNodes: makePuffCloudNodes(fs, worldWordW, index),
      puffDrawW,
      puffDrawH: Math.max(fs * 3.1, puffDrawW * 0.88)
    };
  }

  function drawWord(it, now, cover) {
    const tm = it.t;
    const age = now - tm.start;
    const totalDur = tm.grow + tm.hold + tm.fade;

    if (age < 0 || age > totalDur) return;

    if (!it.m) {
      buildTimed(it);
    }

    const model = it.m;
    const idx = it.i;

    const cx = W * 0.5 + model.dx * W;
    const cy = H * 0.5 + model.dy * H;

    const conv = 1 - sm(0, 0.18, age);
    const sc = 0.82 + 0.32 * sm(0, Math.max(0.05, tm.grow), age);

    const inHold = age >= tm.grow && age < tm.grow + tm.hold;

    const holdElapsed = clamp(age - tm.grow, 0, tm.hold);

    const puffAge = Math.max(0, age - (tm.grow + tm.hold));
    const p = clamp(puffAge / Math.max(0.01, tm.fade), 0, 1);

    const tremorAmp = inHold
      ? 1
      : (puffAge > 0 ? Math.max(0, 1 - p * 4.5) : 0.2 * sm(tm.grow * 0.4, tm.grow, age));

    const tx = Math.sin(now * 28 + idx) * 1.1 * tremorAmp;
    const ty = Math.cos(now * 23 + idx) * 0.9 * tremorAmp;

    const wispAlpha =
      sm(0, 0.15, age) * (1 - (it.fin ? sm(0.02, 0.3, p) : sm(0, 0.25, p)));
    const fuzz = clamp(CFG.wispFuzz, 0.2, 2.5);

    ctx.save();
    ctx.translate(cx + tx, cy + ty);
    ctx.rotate(model.rot);

    if (wispAlpha > 0.002) {
      ctx.save();
      ctx.scale(sc, sc);

      ctx.globalAlpha =
        wispAlpha * (inHold ? 0.94 + 0.08 * Math.sin(now * 14 + idx) : 0.84);

      ctx.drawImage(
        model.halo,
        -model.haloW * 0.5,
        -model.haloH * 0.5,
        model.haloW,
        model.haloH
      );

      const scatter = model.fs * 0.56 * conv * (0.65 + 0.35 * fuzz);
      const driftAmt = model.fs * 0.024 * (0.65 + 0.35 * fuzz);

      for (const pt of model.pts) {
        const wx =
          pt.x +
          Math.cos(pt.ang) * scatter +
          Math.sin(now * 2.4 + pt.ph) * driftAmt;

        const wy =
          pt.y +
          Math.sin(pt.ang) * scatter +
          Math.cos(now * 2.1 + pt.ph) * driftAmt -
          holdElapsed * model.fs * 0.013;

        const r = pt.baseR * fuzz * (1 + conv * 0.55);

        ctx.globalAlpha = clamp(wispAlpha * pt.core, 0, 1);

        ctx.drawImage(
          wispSprites[pt.sprIdx % wispSprites.length],
          wx - r,
          wy - r,
          r * 2,
          r * 2
        );
      }

      ctx.restore();
    }

    if (puffAge > 0) {
      // Boo's poof swells and melts into the growing mist cloud.
      const puffAlpha =
        sm(0, 0.2, p) * (it.fin ? 1 - sm(0.3, 0.75, cover) : 1 - sm(0.32, 1, p));
      const fill = it.fin ? 1 + 0.8 * sm(0, 0.75, cover) : 1;

      if (puffAlpha > 0.002) {
        const pc = model.puffCtx;

        pc.clearRect(0, 0, 280, 280);
        pc.globalCompositeOperation = 'source-over';

        if (!spr) spr = makeSprites();

        const swell = 1 + 0.45 * sm(0, 1, p);
        const nodes = model.puffNodes;

        for (let i = 0; i < nodes.length; i++) {
          const q = nodes[i];

          const px =
            140 +
            (q.nx + q.vx * p + Math.sin(p * 3.4 + q.ph) * 0.032 * p) * 280;

          const py =
            140 +
            (q.ny + q.vy * p + Math.cos(p * 3 + q.ph) * 0.032 * p) * 280;

          const rad = q.baseR * swell * 140;

          pc.save();
          pc.translate(px, py);
          pc.rotate(q.ph + p);
          pc.globalAlpha = q.alpha;

          pc.drawImage(
            spr[i % 4],
            -rad,
            -rad,
            rad * 2,
            rad * 2
          );

          pc.restore();
        }

        pc.globalCompositeOperation = 'destination-in';

        const ef = pc.createRadialGradient(140, 140, 28, 140, 140, 136);

        ef.addColorStop(0, 'rgba(255,255,255,1)');
        ef.addColorStop(0.55, 'rgba(255,255,255,.52)');
        ef.addColorStop(0.85, 'rgba(255,255,255,.12)');
        ef.addColorStop(1, 'rgba(255,255,255,0)');

        pc.fillStyle = ef;
        pc.beginPath();
        pc.arc(140, 140, 136, 0, Math.PI * 2);
        pc.fill();

        // Every poof is mist lavender, so the whole intro is one palette
        // from the opening mist to the closing one.
        const tint = pc.createRadialGradient(140, 140, 0, 140, 140, 140);
        tint.addColorStop(0, '#faf7ff');
        tint.addColorStop(1, '#d6cbea');

        pc.globalCompositeOperation = 'source-atop';
        pc.fillStyle = tint;
        pc.fillRect(0, 0, 280, 280);

        pc.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = puffAlpha;

        ctx.drawImage(
          model.puffBuf,
          -model.puffDrawW * 0.5 * fill,
          -model.puffDrawH * 0.5 * fill,
          model.puffDrawW * fill,
          model.puffDrawH * fill
        );
      }
    }

    ctx.restore();
  }

  let seq = [];

  function size() {
    // Size from the overlay's real box: it runs under the notch and home
    // bar (safe areas), so innerHeight is too short and stretched the canvas.
    const bx = ov.getBoundingClientRect();
    W = Math.max(1, bx.width || innerWidth);
    H = Math.max(1, bx.height || innerHeight);
    DPR = Math.min(devicePixelRatio || 1, 1.5);

    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    puffs = null;

    for (const it of seq) {
      it.m = null;
    }
  }

  size();
  addEventListener('resize', size);
  // iOS can settle the Home Screen app's full height after launch without a
  // resize event; follow the overlay's real box so circles stay round.
  if (window.ResizeObserver) new ResizeObserver(() => {
    const b = ov.getBoundingClientRect();
    if (Math.abs(b.width - W) > 0.5 || Math.abs(b.height - H) > 0.5) size();
  }).observe(ov);

  /* ---------- Load words from intro.txt ---------- */

  const parse = t =>
    t.split(/\r?\n/).map(w => w.trim()).filter(Boolean).slice(0, 6);

  let words = null;

  try {
    words = JSON.parse(localStorage.getItem('intro.words') || 'null');
  } catch (e) {}

  if (!Array.isArray(words) || !words.length) {
    words = ['bibiddi', 'bobiddi', 'boo'];
  }

  const fresh = fetch('intro.txt', { cache: 'no-store' })
    .then(r => r.ok ? r.text() : null)
    .then(t => {
      const w = t && parse(t);

      if (w && w.length) {
        try {
          localStorage.setItem('intro.words', JSON.stringify(w));
        } catch (e) {}

        return w;
      }

      return null;
    })
    .catch(() => null);

  function setWords(list) {
    const n = list.length;

    seq = list.map((w, i) => {
      const fin = i === n - 1 && n > 1;

      const base = CFG.words[i] || {
        start: CFG.words[0].start + i * 1.0,
        grow: 0.3,
        hold: 0.1,
        fade: 1.0
      };

      return {
        w: String(w),
        i,
        spec: fin ? LAYOUT[2] : LAYOUT[i % 2],
        fin,
        t: fin ? null : { ...base },
        m: null
      };
    });

    const L = seq[n - 1];

    if (L.fin) {
      const prev = seq[n - 2].t;

      L.t = {
        start: prev.start + CFG.last.gap,
        grow: CFG.last.grow,
        hold: CFG.last.hold,
        fade: CFG.last.fade
      };
    }
  }

  setWords(words);

  /* ---------- Animation clock ---------- */

  let T = 0;
  let lastTs = 0;
  let smooth = 0; // smooth frames in a row (canvas is being shown)
  let wordsOn = false;
  let out = false;

  /*
    Each word waits for a tap ("cast the spell"). Taps are counted, so
    quick taps play the words on their usual schedule; while a word
    waits, a faint lavender ripple pulses in the lower third.
  */
  let taps = 0;
  let waiting = false;
  let waitT = 0;
  let ripA = 0;
  let ripT = 0;

  ov.addEventListener('pointerdown', e => {
    if (out) return;
    e.preventDefault();
    if (taps < seq.length) taps++;
    if (ip) ip.mark('tap ' + taps);
  });

  function drawRipple(dt) {
    waitT = waiting ? waitT + dt : 0;

    const target = waiting && wordsOn && waitT > 0.4 ? 1 : 0;
    ripA += (target - ripA) * Math.min(1, dt * (target ? 2.5 : 8));
    if (ripA < 0.01) { ripA = 0; ripT = 0; return; }
    ripT += dt;

    // Same spot for every word: centred in the lower third of the screen.
    const R0 = Math.min(W, H) * 0.13;
    const x = W * 0.5;
    const y = H * 5 / 6 - R0; // raised by half its diameter (fixed spot)
    const PER = 2.6;          // life of one ring
    const GAP = PER / 2;      // a new ring every 1.3 s (2 alive at once)
    const GATHER = 0.35;      // light gathers into a dot, then the ring leaves
    const ECHO = 0.18;        // smaller echo ring follows the main one

    // Gentle build-up: the longer a word waits, the slightly bigger and
    // brighter the ripple (full after ~6 s, capped, still faint).
    const grow = Math.min(1, Math.max(0, waitT - 0.4) / 6);
    const R = R0 * (1 + 0.2 * grow);
    const lum = ripA * (1 + 0.3 * grow);

    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = '#d6cbea';

    // Two strokes per ring = soft halo + crisp line (no gradients).
    const ring = (r, a, w) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.globalAlpha = a * 0.12;
      ctx.lineWidth = 7 * w;
      ctx.stroke();
      ctx.globalAlpha = a * 0.4;
      ctx.lineWidth = 1.5 * w;
      ctx.stroke();
    };

    // Rings born at k*GAP + GATHER; only the last two can still be alive.
    const k = Math.floor(ripT / GAP);
    for (let j = k - 1; j <= k; j++) {
      if (j < 0) continue;
      const born = j * GAP + GATHER;

      // Main ring: fast out, slow settle (easeOutCubic).
      const p = (ripT - born) / PER;
      if (p >= 0 && p < 1) {
        const e = 1 - (1 - p) * (1 - p) * (1 - p);
        ring(R * (0.15 + e), lum * Math.min(1, p * 6) * (1 - p) * (1 - p), 1);
      }

      // Echo: smaller, fainter, shorter-lived.
      const q = (ripT - born - ECHO) / (PER * 0.8);
      if (q >= 0 && q < 1) {
        const e = 1 - (1 - q) * (1 - q) * (1 - q);
        ring(R * (0.1 + 0.6 * e), lum * 0.55 * Math.min(1, q * 6) * (1 - q) * (1 - q), 0.8);
      }
    }

    // Gathering dot: swells over GATHER, then fades as its ring leaves.
    const c = ripT - k * GAP;
    const d = c < GATHER
      ? (1 - Math.cos(Math.PI * c / GATHER)) / 2
      : Math.max(0, 1 - (c - GATHER) / 0.25);
    if (d > 0.01) {
      ctx.globalAlpha = lum * d * 0.18;
      ctx.beginPath();
      ctx.arc(x, y, 3 + 6 * d, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = lum * d * 0.55;
      ctx.beginPath();
      ctx.arc(x, y, 1 + 1.6 * d, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function frame(now) {
    if (destroyed) return;
    if (ip) {
      ip.f.push(now);
      if (!ip.r && root.classList.contains('ready')) { ip.r = 1; ip.mark('Home says ready'); }
    }

    const dt = lastTs
      ? Math.min(0.05, Math.max(0, (now - lastTs) / 1000)) * SPEED / SLOW
      : 0;

    smooth = lastTs && now - lastTs < 45 ? smooth + 1 : 0;
    lastTs = now;
    T += dt;

    // The next untapped word (and all after it) waits for its tap.
    waiting = taps < seq.length && T >= seq[taps].t.start;
    if (waiting) {
      const d = T - seq[taps].t.start;
      for (let j = taps; j < seq.length; j++) seq[j].t.start += d;
    }

    ctx.clearRect(0, 0, W, H);

    const L = seq[seq.length - 1];
    const lt = L.t;

    // Ending clock: starts when Boo poofs (only after html.ready).
    const endT = wordsOn ? T - (lt.start + lt.grow + lt.hold) : -1;
    const clearT = endT - CFG.end.cover - CFG.end.settle;

    if (endT >= CFG.end.cover && endPuffs) {
      // Full-screen mist rests, then the same puffs clear over Home.
      if (!out) {
        out = true;
        mistDone = true;
        ov.classList.remove('mist');
        ov.classList.add('out');
        root.classList.remove('intro-on');
        root.style.removeProperty('background');
        if (document.body) document.body.style.removeProperty('background');
      }

      const q = clamp(clearT / CFG.end.clear, 0, 1);

      if (q >= 1) {
        endPuffs = null;
        ov.remove();
        if (ip) { ip.mark('intro gone'); setTimeout(perfReport, 400); }
        return;
      }

      // Ease in, so the clearing starts from rest instead of a jolt.
      mistLayer(q * q * (2 - q), endPuffs);
      raf = requestAnimationFrame(frame);
      return;
    }

    ctx.fillStyle = '#0e0416';
    ctx.fillRect(0, 0, W, H);

    mistDraw(T);
    drawRipple(dt);

    if (wordsOn) {
      /*
        The final word holds until the app adds html.ready.
        There is deliberately no timeout: the intro cannot reveal
        the app before the app itself says it is ready.
      */

      if (
        T >= lt.start + lt.grow + lt.hold &&
        !out &&
        !root.classList.contains('ready')
      ) {
        lt.hold += dt;
      }

      const cover = endT > 0 ? clamp(endT / CFG.end.cover, 0, 1) : 0;

      for (const it of seq) {
        drawWord(it, T, cover);
      }

      // Boo's cloud spreads into the full-screen mist.
      if (cover > 0) {
        const bx = W * 0.5 + L.spec.dx * W;
        const by = H * 0.5 + L.spec.dy * H;

        if (!endPuffs) endPuffs = makeEndPuffs(bx, by);
        endCloud(cover, endPuffs, bx, by);
      }
    }

    raf = requestAnimationFrame(frame);
  }

  // Mist pieces are ready before the first frame, not built during it.
  const tm = performance.now();
  spr = makeSprites();
  puffs = makePuffs();
  if (ip) ip.mark(`built mist (${(performance.now() - tm).toFixed(0)} ms)`, tm);

  raf = requestAnimationFrame(frame);

  /* ---------- Wait for fonts and latest words ---------- */

  const font = document.fonts
    ? document.fonts.load('italic 64px IntroFell').catch(() => {})
    : null;

  Promise.race([
    Promise.all([
      font,
      Promise.race([
        fresh,
        new Promise(resolve => setTimeout(resolve, 350))
      ])
    ]),
    new Promise(resolve => setTimeout(resolve, 500))
  ]).then(([, w] = []) => {
    if (destroyed) return;

    if (Array.isArray(w) && w.length) {
      setWords(w);
    }

    wordsOn = true;
    if (ip) ip.mark('font + words loaded');

    // Build the words now, one per task, in the quiet time before the
    // first one appears, instead of on the frame it pops in. Only once
    // the real font is in, so they look exactly as before.
    Promise.resolve(font).then(() => {
      const prep = i => {
        if (destroyed || i >= seq.length) return;
        const it = seq[i];
        if (!it.m && T < it.t.start) buildTimed(it);
        setTimeout(() => prep(i + 1), 0);
      };
      prep(0);
    });
  });

})();
