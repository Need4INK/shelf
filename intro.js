
/*
  BIBBIDI BOBBIDI BOO
  Cinematic smoke spell intro

  Public API:
    window.BibbidiIntro.ready()
    window.BibbidiIntro.destroy()

  The curtain is released only after:
    1. The animation has completed.
    2. The application has called ready().
*/

(function () {
  'use strict';

  const root = document.documentElement;
  const reducedMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let overlay = document.getElementById('intro');

  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'intro';
    document.body.appendChild(overlay);
  }

  let destroyed = false;
  let appReady = false;
  let animationComplete = false;
  let raf = 0;
  let resizeHandler = null;

  // Keep the API available to the application.
  window.BibbidiIntro = {
    ready() {
      appReady = true;
      tryRelease();
    },

    destroy() {
      cleanup();
    }
  };

  function cleanup() {
    if (destroyed) return;
    destroyed = true;

    cancelAnimationFrame(raf);

    if (resizeHandler) {
      window.removeEventListener('resize', resizeHandler);
    }

    overlay?.remove();
    root.classList.remove('intro-on', 'misted', 'ready');
    document.body.classList.remove('intro-on');

    root.style.removeProperty('background');
    document.body.style.removeProperty('background');
  }

  function tryRelease() {
    if (!animationComplete || !appReady || destroyed) return;

    overlay.classList.add('out');
    root.classList.remove('intro-on');

    setTimeout(() => {
      if (!destroyed) cleanup();
    }, 500);
  }

  // Once per browser session.
  let alreadyShown = false;

  try {
    alreadyShown = sessionStorage.getItem('intro.shown') === '1';
    sessionStorage.setItem('intro.shown', '1');
  } catch (e) {}

  if (alreadyShown || reducedMotion) {
    overlay.remove();
    root.classList.remove('intro-on');
    return;
  }

  root.classList.add('intro-on');
  document.body.classList.add('intro-on');

  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    height: '100dvh',
    zIndex: '2147483647',
    background: '#090711',
    overflow: 'hidden',
    pointerEvents: 'all',
    opacity: '1',
    visibility: 'visible'
  });

  let canvas = overlay.querySelector('canvas');

  if (!canvas) {
    canvas = document.createElement('canvas');
    overlay.appendChild(canvas);
  }

  const ctx = canvas.getContext('2d', {
    alpha: false,
    desynchronized: true
  });

  let W = 1;
  let H = 1;
  let DPR = 1;

  const TAU = Math.PI * 2;
  const START = 0;
  const FOG_END = 0.8;
  const WORD1_END = 1.6;
  const WORD2_END = 2.5;
  const WORD3_END = 3.5;
  const SPELL_END = 4.5;

  const FONT =
    'italic 600 100px IntroFell, "Palatino Linotype", "Book Antiqua", Georgia, serif';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function resize() {
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);

    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    buildWordTargets();
  }

  // --------------------------------------------------
  // Smoke particle system
  // --------------------------------------------------

  const PARTICLE_COUNT = () =>
    W < 600 ? 1050 : 2100;

  let particles = [];
  let targets = {
    first: [],
    second: [],
    final: []
  };

  function makeWordTarget(word, scale = 1) {
    const off = document.createElement('canvas');
    const oc = off.getContext('2d');

    const fontSize = Math.min(W * 0.155, H * 0.17, 150) * scale;

    off.width = Math.ceil(Math.min(W * 0.92, fontSize * word.length * 0.9));
    off.height = Math.ceil(fontSize * 2.2);

    oc.font = `italic 600 ${fontSize}px IntroFell, "Palatino Linotype", "Book Antiqua", Georgia, serif`;
    oc.textAlign = 'center';
    oc.textBaseline = 'middle';
    oc.fillStyle = '#fff';
    oc.fillText(word, off.width / 2, off.height / 2);

    const image = oc.getImageData(0, 0, off.width, off.height);
    const points = [];

    // Invisible text mask: particles use it only as a target.
    const step = W < 600 ? 3 : 2.5;

    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < off.width; x += step) {
        const alpha = image.data[(y * off.width + x) * 4 + 3];

        if (alpha > 90) {
          points.push({
            x: x - off.width / 2,
            y: y - off.height / 2
          });
        }
      }
    }

    return points;
  }

  function buildWordTargets() {
    targets.first = makeWordTarget('BIBBIDI', 1);
    targets.second = makeWordTarget('BOBBIDI', 1);
    targets.final = makeWordTarget('BOO!', 1.24);

    const count = PARTICLE_COUNT();

    particles = Array.from({ length: count }, () => ({
      x: W / 2 + random(-W * 0.42, W * 0.42),
      y: H / 2 + random(-H * 0.4, H * 0.4),

      vx: random(-0.4, 0.4),
      vy: random(-0.4, 0.4),

      size: random(3, 10),
      alpha: random(0.18, 0.7),
      phase: random(0, TAU),
      speed: random(0.6, 1.5),
      seed: random(0, 1000)
    }));
  }

  // --------------------------------------------------
  // Soft vapor rendering
  // --------------------------------------------------

  function drawVapor(x, y, radius, alpha, phase) {
    const pulse = 1 + Math.sin(phase) * 0.12;
    const r = radius * pulse;

    const gradient = ctx.createRadialGradient(
      x, y, 0,
      x, y, r
    );

    gradient.addColorStop(0, `rgba(249,245,255,${alpha * 0.38})`);
    gradient.addColorStop(0.24, `rgba(220,203,255,${alpha * 0.25})`);
    gradient.addColorStop(0.55, `rgba(169,134,245,${alpha * 0.11})`);
    gradient.addColorStop(1, 'rgba(169,134,245,0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function targetFor(points, index) {
    if (!points.length) return { x: W / 2, y: H / 2 };

    const p = points[index % points.length];

    return {
      x: W / 2 + p.x,
      y: H / 2 + p.y - H * 0.015
    };
  }

  function interpolateTarget(a, b, amount, swirl, index, time) {
    const angle = time * 2.1 + index * 0.017;
    const radius = Math.sin(amount * Math.PI) * swirl;

    return {
      x: a.x + (b.x - a.x) * amount +
        Math.cos(angle) * radius,

      y: a.y + (b.y - a.y) * amount +
        Math.sin(angle) * radius
    };
  }

  function updateParticle(p, target, time, energy = 1) {
    const dx = target.x - p.x;
    const dy = target.y - p.y;

    // Organic curl field: prevents rigid, mechanical movement.
    const n1 = Math.sin(p.y * 0.012 + time * 1.7 + p.seed);
    const n2 = Math.cos(p.x * 0.010 - time * 1.4 + p.seed);

    const curlX = n1 * 0.8 * energy;
    const curlY = n2 * 0.8 * energy;

    p.vx += dx * 0.009 + curlX * 0.06;
    p.vy += dy * 0.009 + curlY * 0.06;

    p.vx *= 0.91;
    p.vy *= 0.91;

    p.x += p.vx;
    p.y += p.vy;
  }

  // --------------------------------------------------
  // Opening veil: full-screen layered fog
  // --------------------------------------------------

  function drawOpeningFog(time) {
    const fade = 1 - smooth(0, FOG_END, time);

    if (fade <= 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';

    // Opaque opening veil.
    ctx.fillStyle = `rgba(246,242,255,${fade})`;
    ctx.fillRect(0, 0, W, H);

    // Multiple overlapping vapor masses.
    for (let i = 0; i < 38; i++) {
      const phase = i * 2.17;
      const x =
        W * (0.5 + Math.sin(phase + time * 0.32) * 0.48);

      const y =
        H * (0.5 + Math.cos(phase * 1.4 + time * 0.24) * 0.46);

      const radius = Math.max(W, H) * randomFogRadius(i);

      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);

      g.addColorStop(0, `rgba(255,255,255,${0.17 * fade})`);
      g.addColorStop(0.4, `rgba(222,211,247,${0.11 * fade})`);
      g.addColorStop(1, 'rgba(210,194,241,0)');

      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  function randomFogRadius(i) {
    return 0.12 + ((i * 37) % 17) / 100;
  }

  // --------------------------------------------------
  // Continuous spell choreography
  // --------------------------------------------------

  function drawSmokeWord(time, points, alpha, energy, scale = 1) {
    if (!points.length || alpha <= 0) return;

    const count = particles.length;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const target = targetFor(points, i);

      updateParticle(p, target, time, energy);

      const distance = Math.hypot(target.x - p.x, target.y - p.y);
      const near = 1 - clamp(distance / 150, 0, 1);

      const visibility = alpha * (0.24 + near * 0.76) * p.alpha;

      const radius = p.size * (0.65 + near * 0.8) * scale;

      drawVapor(
        p.x,
        p.y,
        radius,
        visibility,
        time * p.speed + p.phase
      );

      // Fine drifting vapor highlights.
      if (i % 7 === 0) {
        ctx.fillStyle = `rgba(249,245,255,${visibility * 0.22})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.6, radius * 0.12), 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawTransformation(time, from, to, progress, energy) {
    const count = particles.length;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < count; i++) {
      const p = particles[i];

      const a = targetFor(from, i);
      const b = targetFor(to, i);

      const target = interpolateTarget(
        a,
        b,
        progress,
        W * 0.075,
        i,
        time
      );

      updateParticle(p, target, time, energy);

      const distance = Math.hypot(target.x - p.x, target.y - p.y);
      const near = 1 - clamp(distance / 170, 0, 1);

      const radius = p.size * (0.7 + near * 0.85);

      drawVapor(
        p.x,
        p.y,
        radius,
        (0.35 + near * 0.65) * p.alpha,
        time * p.speed + p.phase
      );
    }

    ctx.restore();
  }

  // --------------------------------------------------
  // Final release: BOO! becomes an expanding cloud
  // --------------------------------------------------

  function drawFinalRelease(time) {
    const progress = clamp((time - WORD3_END) / (SPELL_END - WORD3_END), 0, 1);
    const expand = smooth(0, 1, progress);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      const angle = p.phase + p.seed;
      const velocity = 1.5 + (i % 13) * 0.12;

      p.vx += Math.cos(angle) * 0.12 * velocity;
      p.vy += Math.sin(angle) * 0.12 * velocity;

      p.vx *= 0.985;
      p.vy *= 0.985;

      p.x += p.vx * (1 + expand * 3);
      p.y += p.vy * (1 + expand * 3);

      const alpha = (1 - smooth(0.05, 1, progress)) * p.alpha;
      const radius = p.size * (1 + expand * 1.7);

      drawVapor(
        p.x,
        p.y,
        radius,
        alpha,
        time * p.speed + p.phase
      );
    }

    ctx.restore();
  }

  // --------------------------------------------------
  // Main animation loop
  // --------------------------------------------------

  let startTime = 0;
  let lastTime = 0;
  let clock = 0;

  function frame(timestamp) {
    if (destroyed) return;

    if (!startTime) {
      startTime = timestamp;
      lastTime = timestamp;
    }

    const dt = Math.min(0.033, (timestamp - lastTime) / 1000);
    lastTime = timestamp;
    clock += dt;

    const time = clock;

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#090711';
    ctx.fillRect(0, 0, W, H);

    // Atmospheric background.
    const atmosphere = ctx.createRadialGradient(
      W * 0.5, H * 0.48, 0,
      W * 0.5, H * 0.48, Math.max(W, H) * 0.72
    );

    atmosphere.addColorStop(0, '#171020');
    atmosphere.addColorStop(0.6, '#0e0917');
    atmosphere.addColorStop(1, '#090711');

    ctx.fillStyle = atmosphere;
    ctx.fillRect(0, 0, W, H);

    if (time < FOG_END) {
      drawOpeningFog(time);
    }

    if (time >= FOG_END && time < WORD1_END) {
      const a = smooth(FOG_END, FOG_END + 0.3, time);
      drawSmokeWord(time, targets.first, a, 1.0);
    }

    if (time >= WORD1_END && time < WORD2_END) {
      const p = smooth(WORD1_END, WORD2_END, time);
      drawTransformation(time, targets.first, targets.second, p, 1.25);
    }

    if (time >= WORD2_END && time < WORD3_END) {
      const p = smooth(WORD2_END, WORD2_END + 0.55, time);
      drawTransformation(time, targets.second, targets.final, p, 1.65);
    }

    if (time >= WORD3_END && time < SPELL_END) {
      drawFinalRelease(time);
    }

    // Subtle atmospheric particles remain on the dark curtain.
    if (time >= SPELL_END) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (let i = 0; i < 65; i++) {
        const x = (i * 173.3 + time * (i % 3 + 2)) % W;
        const y = (i * 97.7 + Math.sin(time + i) * 8) % H;
        const a = 0.04 * (1 - (time - SPELL_END) * 0.12);

        if (a > 0) {
          ctx.fillStyle = `rgba(220,203,255,${a})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.1, 0, TAU);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    if (time >= SPELL_END && !animationComplete) {
      animationComplete = true;
      tryRelease();
    }

    if (!destroyed) {
      raf = requestAnimationFrame(frame);
    }
  }

  resizeHandler = resize;
  window.addEventListener('resize', resizeHandler, { passive: true });

  resize();

  // Allow the custom font to load without blocking the curtain.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!destroyed) buildWordTargets();
    });
  }

  raf = requestAnimationFrame(frame);

})();
