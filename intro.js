/* Intro on app launch only (not when coming back from another screen). Words come from intro.txt
   (one per line, edited by the owner — don't change its contents). The last word waits for Home
   to be ready (html.ready), then floats away and the intro fades into Home. Never longer than ~6 s. */
(function () {
  'use strict';

  const ov = document.getElementById('intro');
  if (!ov) return;

  let seen = false;
  try {
    seen = sessionStorage.getItem('intro.shown') === '1';
    sessionStorage.setItem('intro.shown', '1');
  } catch (e) {}

  if (seen || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    ov.remove();
    document.documentElement.classList.remove('intro-on');
    return;
  }

  document.documentElement.classList.add('intro-on');

  const cv = ov.querySelector('canvas');
  if (!cv) {
    ov.remove();
    document.documentElement.classList.remove('intro-on');
    return;
  }

  const c = cv.getContext('2d');
  const D = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0;
  let H = 0;

  const size = () => {
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    cv.width = Math.round(W * D);
    cv.height = Math.round(H * D);
    c.setTransform(D, 0, 0, D, 0, 0);
    puffs = null;
  };
  size();
  window.addEventListener('resize', size);

  const SLOW = location.hash === '#slowintro' ? 6 : 1;
  const WISP_FUZZ = 1.5;
  const MIST = 1.8;
  const WORDS_AT = 1.2;
  const BEAT = 0.28;
  const FORM = 0.68;

  const root = document.documentElement;
  const mS = performance.now();
  const started = mS;
  const mg = document.createElement('canvas');
  const gx = mg.getContext('2d');

  let puffs = null;
  let spr = null;
  let wispSprites = null;
  let begun = 0;
  let seq = [];
  let t0 = 0;
  let last = 0;
  let endAt = null;
  let sparks = [];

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
    const rows = Math.ceil(cols * H / Math.max(1, W)) + 1;
    const cw = W / Math.max(1, cols - 1);
    const ch = H / Math.max(1, rows - 1);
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
          go: Math.min(1, L / Math.max(1, H * 0.5)) * 0.28 + Math.random() * 0.1,
          sp: 0.55 + Math.random() * 0.6
        });
      }
    }
    return P;
  }

  function mistDraw(now) {
    const p = (now - mS) / 1000 / SLOW / MIST;
    if (p >= 1) {
      if (puffs) {
        puffs = null;
        ov.classList.remove('mist');
        root.classList.add('misted');
        root.style.removeProperty('background');
        if (document.body) document.body.style.removeProperty('background');
      }
      return false;
    }
    if (!spr) spr = makeSprites();
    if (!puffs) puffs = makePuffs();

    const gw = Math.ceil(W);
    const gh = Math.ceil(H);
    const k = gw / Math.max(1, W);
    if (mg.width !== gw || mg.height !== gh) {
      mg.width = gw;
      mg.height = gh;
    }

    gx.globalCompositeOperation = 'source-over';
    gx.clearRect(0, 0, gw, gh);
    gx.fillStyle = '#fff';
    gx.globalAlpha = 1 - sm(0, 0.22, p);
    if (gx.globalAlpha > 0) gx.fillRect(0, 0, gw, gh);

    const e = 1 - Math.pow(1 - p, 2.2);
    for (const q of puffs) {
      const a = 1 - sm(q.go, q.go + 0.5, p);
      if (a <= 0.01) continue;
      const go = (W * 0.16 + q.L * 0.45) * q.sp * e;
      const x = q.x + q.ux * go + Math.sin(p * 4.2 + q.ph) * W * 0.05 * p;
      const y = q.y + q.uy * go * 0.8 - H * 0.13 * q.sp * e;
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

    c.drawImage(mg, 0, 0, W, H);
    ov.classList.remove('mist');

    const f = Math.pow(1 - p, 2);
    const col = `rgb(${14 + 176 * f | 0},${4 + 172 * f | 0},${22 + 198 * f | 0})`;
    root.style.setProperty('background', col, 'important');
    if (document.body) document.body.style.setProperty('background', col, 'important');
    return true;
  }

  function makeFuzzyWispSprites(fuzz) {
    const f = clamp(fuzz, 0.2, 2.5);
    const diff = 0.65 + 0.35 * f;
    return [0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
      const s = document.createElement('canvas');
      s.width = s.height = 64;
      const x = s.getContext('2d');
      const lobes = 6;
      for (let i = 0; i < lobes; i++) {
        const ang = (i / lobes) * Math.PI * 2 + idx * 0.71;
        const dist = (4.5 + ((i * 3 + idx) % 4) * 2.8) * diff;
        const cx = 32 + Math.cos(ang) * dist;
        const cy = 32 + Math.sin(ang) * dist;
        const rad = (11.5 + ((i + idx) % 3) * 3.4) * diff;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0.00, 'rgba(252, 249, 255, 0.44)');
        g.addColorStop(0.35, 'rgba(232, 224, 248, 0.25)');
        g.addColorStop(0.70, 'rgba(196, 180, 228, 0.08)');
        g.addColorStop(1.00, 'rgba(196, 180, 228, 0.00)');
        x.fillStyle = g;
        x.fillRect(0, 0, 64, 64);
      }
      const core = x.createRadialGradient(32, 32, 0, 32, 32, 16 * diff);
      core.addColorStop(0.0, 'rgba(246, 240, 255, 0.36)');
      core.addColorStop(0.55, 'rgba(218, 204, 245, 0.14)');
      core.addColorStop(1.0, 'rgba(218, 204, 245, 0.00)');
      x.fillStyle = core;
      x.fillRect(0, 0, 64, 64);
      return s;
    });
  }

  const parse = (t) => t.split(/\r?\n/).map((w) => w.trim()).filter(Boolean).slice(0, 6);
  let words = null;
  try {
    words = JSON.parse(localStorage.getItem('intro.words') || 'null');
  } catch (e) {}
  if (!Array.isArray(words) || !words.length) words = ['bibiddi', 'bobiddi', 'boo'];

  const fresh = fetch('intro.txt', { cache: 'no-store' })
    .then((r) => (r.ok ? r.text() : null))
    .then((t) => {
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

  const GAP = 0.085;
  const FONT_STACK = 'IntroFell, "IM Fell English", Georgia, serif';

  function spaced(x, word, cx, cy, fs) {
    const ws = [...word].map((ch) => x.measureText(ch).width);
    const tot = ws.reduce((a, b) => a + b, 0) + GAP * fs * (ws.length - 1);
    let px = cx - tot / 2;
    x.textAlign = 'left';
    [...word].forEach((ch, i) => {
      x.fillText(ch, px, cy);
      px += ws[i] + GAP * fs;
    });
    return tot;
  }

  function wisps(word, k, index) {
    const scale = k || 1;
    const baseFs = Math.min(66, W * 0.165);
    let fs = baseFs * scale;
    const setF = (x) => {
      x.font = `italic ${fs}px ${FONT_STACK}`;
      x.textBaseline = 'middle';
    };

    const oc = document.createElement('canvas');
    const o = oc.getContext('2d');
    setF(o);
    const width = () => [...word].reduce((a, ch) => a + o.measureText(ch).width, 0) + GAP * fs * ([...word].length - 1);
    let mw = width();
    if (mw > W * 0.8) {
      fs *= W * 0.8 / mw;
      setF(o);
      mw = width();
    }

    const effectiveScale = fs / Math.max(1, baseFs);
    const normFs = baseFs * Math.pow(effectiveScale, 0.55);
    const densityScale = 1 / Math.pow(Math.max(0.5, effectiveScale), 0.45);

    const w = Math.ceil(mw + fs * 0.8);
    const h = Math.ceil(fs * 1.6);
    oc.width = w;
    oc.height = h;
    setF(o);
    o.fillStyle = '#fff';
    spaced(o, word, w / 2, h / 2 + fs * 0.04, fs);

    const px = o.getImageData(0, 0, w, h).data;
    const st = Math.max(2, Math.round(fs / 31));
    const u = fs / 64;
    const E = 1;
    const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 110;

    const out = new Uint8Array(w * h);
    const stack = [];
    for (let x = 0; x < w; x++) {
      stack.push(x, 0, x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      stack.push(0, y, w - 1, y);
    }
    while (stack.length) {
      const y = stack.pop();
      const x = stack.pop();
      const i = y * w + x;
      if (x < 0 || y < 0 || x >= w || y >= h || out[i] || px[i * 4 + 3] > 110) continue;
      out[i] = 1;
      stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
    }

    const G = Math.max(2, Math.round(fs * 0.028));
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
    const near = (x, y) => dirs.some(([a, b]) => inside(Math.round(x + a * G), Math.round(y + b * G)) || inside(Math.round(x + a * G / 2), Math.round(y + b * G / 2)));

    const rand = mulberry32(5501 + index * 4099);
    const rawPts = [];
    for (let y = 0; y < h; y += st) {
      for (let x = 0; x < w; x += st) {
        if ((inside(x, y) && inside(x - E, y) && inside(x + E, y) && inside(x, y - E) && inside(x, y + E) || out[y * w + x] && near(x, y)) && rand() < 0.85) {
          const L = Math.hypot(x - w / 2, (y - h / 2) * 1.6) + 1;
          const sp = fs * (2.2 + rand() * 3.2);
          const j = (rand() - 0.5) * 0.9;
          const ca = Math.cos(j);
          const sa = Math.sin(j);
          const ux = (x - w / 2) / L;
          const uy = ((y - h / 2) * 1.6) / L;

          rawPts.push({
            x: x - w / 2,
            y: y - h / 2,
            dx: 0,
            dy: 0,
            r: (normFs / Math.max(1, baseFs)) * (1.25 + rand() * 1.15),
            d: rand(),
            p: rand() * 6.28,
            vx: (rand() - 0.5) * 16 * u,
            vy: -(8 + rand() * 18) * u,
            bx: (ux * ca - uy * sa) * sp,
            by: (ux * sa + uy * ca) * sp - fs * 0.6,
            core: densityScale,
            sprIdx: Math.floor(rand() * 8)
          });
        }
      }
    }

    const maxPts = Math.round(780 * Math.pow(densityScale, 0.6));
    const pts = rawPts.length > maxPts
      ? rawPts.filter(() => rand() < maxPts / rawPts.length)
      : rawPts;

    const hc = document.createElement('canvas');
    const hx = hc.getContext('2d');
    const pad = Math.ceil(fs * 0.6);
    hc.width = w + pad * 2;
    hc.height = h + pad * 2;
    setF(hx);
    hx.shadowColor = `rgba(205, 185, 255, ${(0.85 * densityScale).toFixed(3)})`;
    hx.shadowBlur = fs * 0.24 * (0.7 + 0.3 * WISP_FUZZ);
    hx.shadowOffsetX = 20000;
    hx.fillStyle = '#fff';
    spaced(hx, word, hc.width / 2 - 20000, hc.height / 2 + fs * 0.04, fs);

    return { pts, fs, halo: hc };
  }

  function puff(n, fs, it) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      const v = (70 + Math.random() * 170) * fs / 64;
      const ox = (Math.random() - 0.5) * fs * 2.6;
      const oy = (Math.random() - 0.5) * fs * 0.6;
      sparks.push({
        x: it.dx + ox * Math.cos(it.rot),
        y: it.dy + ox * Math.sin(it.rot) + oy,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 12,
        a: 0.9,
        r: (0.7 + Math.random() * 1.1) * fs / 64
      });
    }
  }

  function begin(list) {
    if (!wispSprites) wispSprites = makeFuzzyWispSprites(WISP_FUZZ);
    const fin = (i) => i === list.length - 1 && i > 0;
    seq = list.map((w, i) => ({
      w,
      s: i * 3 * BEAT + (fin(i) ? 0.64 : 0),
      f: FORM,
      data: null,
      puffed: 0,
      dx: (i % 2 ? 1 : -1) * W * (0.02 + Math.random() * 0.045),
      dy: (i % 2 ? -1 : 1) * H * (0.025 + Math.random() * 0.045),
      rot: (i % 2 ? 1 : -1) * (5 + Math.random() * 6) * Math.PI / 180
    }));
    last = performance.now();
    t0 = Math.max(last, mS + WORDS_AT * SLOW * 1000);
    begun = 1;
    requestAnimationFrame(frame);
  }

  (function mloop(now) {
    if (begun) return;
    c.clearRect(0, 0, W, H);
    if (mistDraw(now)) requestAnimationFrame(mloop);
  })(performance.now());

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000) / SLOW;
    last = now;
    const T = (now - t0) / 1000 / SLOW;
    const ready = root.classList.contains('ready');
    const lastI = seq.length - 1;

    if (endAt === null && lastI >= 0 && T >= seq[lastI].s + 3 * BEAT && (ready || (now - started) / 1000 / SLOW > 5)) {
      endAt = T;
    }

    c.clearRect(0, 0, W, H);
    mistDraw(now);

    for (let i = 0; i < seq.length; i++) {
      const it = seq[i];
      if (T < it.s) continue;
      if (!it.data) it.data = wisps(it.w, i === lastI ? 2 : 1, i);

      const D_DATA = it.data;
      const u = D_DATA.fs / 64;
      const lt = T - it.s;
      const dis = i === lastI ? (endAt === null ? null : endAt - it.s) : 3 * BEAT;
      const kw = dis === null || lt < dis ? 0 : lt - dis;

      if (kw > 0 && !it.puffed) {
        it.puffed = 1;
        puff(40, D_DATA.fs, it);
      }

      c.save();
      c.translate(W / 2 + it.dx, H * 0.46 + it.dy);
      c.rotate(it.rot);

      const ha = Math.min(1, lt / it.f) ** 2 * Math.max(0, 1 - kw / 0.7) * 0.12 + (kw > 0 && kw < 0.28 ? Math.sin(kw / 0.28 * Math.PI) * 0.5 : 0);
      if (ha > 0.01) {
        c.globalAlpha = ha;
        c.drawImage(D_DATA.halo, -D_DATA.halo.width / 2, -D_DATA.halo.height / 2);
      }

      for (const q of D_DATA.pts) {
        const uq = clamp((lt - q.d * it.f * 0.3) / (it.f * 0.7), 0, 1);
        const e = uq * uq * (3 - 2 * uq);
        const gq = (1 - e) * (1 - e);
        const k = Math.max(0, kw - q.d * 0.12);

        if (k > 0) {
          const f = Math.exp(-k * 4.5);
          q.dx += q.bx * f * dt;
          q.dy += q.by * f * dt;
          q.dy += dt * q.vy * k * 1.4;
          q.dx += dt * (q.vx * k + Math.sin(T * 1.8 + q.p + q.y * 0.06 / u) * (3 + k * 8) * u);
        }

        const wob = Math.sin(T * 1.9 + q.p) * D_DATA.fs * 0.016 * (0.7 + 0.3 * WISP_FUZZ);
        const lift = -Math.max(0, lt - it.f * 0.6) * D_DATA.fs * 0.05 * (0.5 + q.d);
        const a = e * Math.sqrt(e) * (k > 0 ? (k < 0.07 ? 1 + k / 0.07 * 0.5 : 1.5 * Math.max(0, 1 - (k - 0.07) / 0.62)) / (1 + k * 1.8) : 1);
        if (a <= 0.01) continue;

        const r = q.r * (1 + k * 2.6 + gq * 2.2) * (k > 0 ? 3.1 : 2.4) * (0.65 + 0.35 * WISP_FUZZ);
        c.globalAlpha = clamp(0.42 * a * q.core * (0.88 - 0.12 * WISP_FUZZ), 0, 1);
        c.drawImage(wispSprites[q.sprIdx], q.x + q.dx + wob - r, q.y + q.dy + lift - r, r * 2, r * 2);
      }

      c.restore();
    }

    c.save();
    c.translate(W / 2, H * 0.46);
    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.92;
      s.vy = s.vy * 0.92 + 20 * dt;
      s.a -= dt * 1.1;
      if (s.a <= 0) continue;
      c.globalAlpha = s.a;
      c.drawImage(wispSprites[0], s.x - s.r * 3, s.y - s.r * 3, s.r * 6, s.r * 6);
    }
    c.restore();

    sparks = sparks.filter((s) => s.a > 0);
    c.globalAlpha = 1;

    if (endAt !== null && T > endAt + 0.25 && !ov.classList.contains('out')) {
      ov.classList.add('out');
      root.classList.remove('intro-on');
    }
    if (endAt !== null && T > endAt + 2.2 && !sparks.length) {
      ov.remove();
      return;
    }

    requestAnimationFrame(frame);
  }

  const font = document.fonts ? document.fonts.load('italic 64px IntroFell').catch(() => {}) : null;
  Promise.race([
    Promise.all([font, Promise.race([fresh, new Promise((r) => setTimeout(r, 350))])]),
    new Promise((r) => setTimeout(r, 500))
  ]).then(([, w] = []) => begin(Array.isArray(w) && w.length ? w : words));
})();
