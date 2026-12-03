/* Blue & Yellow fairies — overlay on the Library page */
/**
         * ============================================================================
         * BLUE & YELLOW FAIRIES — AUTONOMOUS CANVAS SIMULATION
         * ============================================================================
         * 1. GUARANTEED IMMEDIATE STARTUP:
         *    - Idempotent `bootstrap()` guard (`isInitialized`) executes immediately
         *      and attaches `DOMContentLoaded` and `window.load` fallbacks.
         *
         * 2. FAIRY DESIGN & VISUALS:
         *    - Blue (#38bdf8) & Yellow (#fde047) glowing watercolor orbs with fuzzy
         *      stippled perimeters, translucent veined insectoid upper & lower wings,
         *      concentric swirl arcs, and falling fairy dust droplets over a nocturnal
         *      twilight forest gradient with drifting forest motes.
         *
         * 3. AUTONOMOUS FLIGHT & TAP-TO-PUFF CASCADE:
         *    - Fairies wander along multi-harmonic Lissajous waves with spring-damped
         *      velocity and mutual repulsion; never follow cursor movements or taps.
         *    - Tapping either fairy spawns a soft diffused radial puff cloud, puffs away
         *      its active words, triggers the second fairy's puff 0.45s later, and
         *      respawns both smoothly after 2.4s.
         *
         * 4. NATURAL SPEECH & STRICT ON-SCREEN BOUNDARY PROTECTION:
         *    - Every 3.0–5.0s, Blue speaks "we need more" (0.0s, 0.33s, 0.67s) followed
         *      at 1.0s by Yellow speaking "more more more" (1.0s, 1.33s, 1.67s) along
         *      varied left-to-right trajectories ("arc", "diag-up", "diag-down").
         *    - Pre-plans remaining phrase width so all 3 words fit comfortably inside
         *      safe horizontal/vertical margins, and clamps every word's rotated
         *      bounding box (including its glow) every single frame
         *      across spawn, mist drift, and puff-away expansion.
         * ============================================================================
         */
        (function () {
            'use strict';

            // ----------------------------------------------------------------
            // FAIRY DIALOGUE — [Blue (the Instigator), Yellow (the Enabler)]
            // To add more: append a pair. Keep each line short (2–5 words).
            // ----------------------------------------------------------------
            const FAIRY_DIALOGUE = [
                ['We need more books.', 'MUCH MUCH MORE!'],
                ["It's on sale!", "IT'S DESTINY!"],
                ['We should behave.', 'NEVER EVER!'],
                ['Just one more?', 'MAKE THAT FIVE!'],
                ['Look at that cover.', 'IT BELONGS TO US!'],
                ['We have enough books.', "That's a silly thought."],
                ['The budget looks nervous.', 'IGNORE THE BUDGET!'],
                ['Our shelves look lovely.', 'NEED MORE SHELVES!'],
                ["Don't check your wishlist.", 'TOO LATE!'],
                ['We built a kingdom.', 'OF PAPER AND MAGIC!'],
                ['Shall we browse?', 'UNTIL CLOSING TIME!'],
                ['We need self-control.', 'WE NEED HARDCOVERS!'],
                ["That one's a sequel...", 'BUY THE WHOLE SERIES!'],
                ['A special edition?', "I'M GOING TO FAINT!"],
                ['Sprayed edges, maybe?', "MY HEART CAN'T TAKE IT!"],
                ['Free shipping over fifty...', 'SO WE NEED THREE!'],
                ['The bookshop smells nice.', "LET'S MOVE IN!"],
                ["It's practically a bargain.", "IT'S BASICALLY FREE!"],
                ['Reading is self-care.', "DOCTOR'S ORDERS!"],
                ['Maybe a tiny peek?', 'THE WHOLE SHOP!'],
                ["We'll read it someday.", 'SOMEDAY IS SACRED!'],
                ['Floors hold books, right?', 'FLOORS ARE SHELVES!'],
                ['Do we own this one?', 'NOT YET!'],
                ['A new release today...', 'DROP EVERYTHING!'],
                ['Spines like company.', 'THEY NEED FRIENDS!'],
                ["What's one more box?", 'A TREASURE CHEST!'],
                ['The library misses us.', 'WE ARE THE LIBRARY!'],
                ["It's raining outside.", 'BOOK WEATHER!'],
                ["It's sunny outside.", 'ALSO BOOK WEATHER!'],
                ['We could reread one.', 'OR BUY TEN!'],
                ['Hide the receipt?', 'EAT THE RECEIPT!'],
                ['The author wrote more...', 'WE NEED THEM ALL!'],
                ['Gold foil lettering...', 'SHINY! MINE!'],
                ['Our wishlist is growing.', 'LIKE A GARDEN!'],
                ["Let's count our books.", "NUMBERS WON'T FIT!"],
                ['A signed copy...?', "I'M SCREAMING!"],
                ['The bag has room.', 'FILL IT UP!'],
                ['Just looking, honestly.', 'LIES! LOVELY LIES!'],
                ['This one smells old.', 'ANCIENT MAGIC!'],
                ['It whispered our name.', 'IT KNOWS US!'],
                ['Tiny shelf, big dreams.', 'BIGGER HOUSE!'],
                ['That dragon looks lonely.', 'ADOPT IT NOW!'],
                ['A witch on the cover!', "SHE'S FAMILY!"],
                ['Moons on the spine...', 'FATED, CLEARLY!'],
                ['Is that a box set?', 'THE HOLY GRAIL!'],
                ["Birthday's coming up...", 'BIRTHDAY MONTH!'],
                ['We could wait.', 'WAITING IS TORTURE!'],
                ['Our reading pile grows.', "IT'S A MOUNTAIN NOW!"],
                ['We should tidy shelves.', 'BY ADDING MORE!'],
                ['Book fair this weekend.', 'CLEAR THE CALENDAR!'],
                ['Another edition exists...', 'WE NEED BOTH!'],
                ['One for every mood?', 'AND EVERY WEATHER!'],
                ['The cat sat on it.', "IT'S BLESSED NOW!"],
                ["It's an investment, really.", 'IN HAPPINESS!'],
                ['Bookmarks need books.', "IT'S ONLY FAIR!"],
                ['Do we need a reason?', 'NO WE DO NOT!'],
                ['Look at those spines.', 'AAAAAAH!'],
                ['The used bookshop is open.', 'RUN!'],
                ['Maybe the paperback?', 'HARDCOVER OR NOTHING!'],
                ['Smell the new pages.', "I'M FLOATING!"],
                ['This one has maps!', 'AND MAYBE DRAGONS!'],
                ['The shelf has a gap.', 'A TRAGEDY!'],
                ['We deserve a treat.', 'A BOOK-SHAPED TREAT!'],
                ['Should we read first?', 'BUY FIRST!'],
                ['Our books look happy.', 'THEY LOVE US BACK!'],
                ['What a lovely collection.', 'BEST IN THE WORLD!'],
                ['Goodnight, little books.', 'SWEET DREAMS, BABIES!'],
                ['Every book is a door.', 'OPEN THEM ALL!'],
                ['Should we stop?', 'Stop what?'],
                ['Ask the budget?', "It's not invited."],
                ['Nobody needs to know.', 'OUR LITTLE SECRET!'],
                ['That shelf looks hungry.', 'FEED IT!'],
                ['Pretty please?', 'PRETTY PLEASE TIMES TEN!'],
                ['Just a small one?', 'A BIG SMALL ONE!'],
                ['Books are basically plants.', 'THEY NEED REPOTTING!'],
                ['Is that the postman?', 'PARCEL DAY!'],
                ['Remember that spooky one?', 'WE NEED ITS SISTERS!'],
                ['Wouldn\'t it look nice here?', 'PERFECT! BUY IT!'],
                ['Ooh, a little bookshop.', 'WE LIVE HERE NOW!']
            ];
            const RECENT_KEY = 'shelf.fairyRecent';
            const RECENT_MAX = Math.min(20, Math.floor(FAIRY_DIALOGUE.length / 2));

            // Random pair, never one of the last RECENT_MAX shown (remembered across visits)
            function pickDialoguePair() {
                let recent = [];
                try { recent = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch (e) {}
                if (!Array.isArray(recent)) recent = [];
                const recentSet = new Set(recent);
                const choices = [];
                for (let i = 0; i < FAIRY_DIALOGUE.length; i++) if (!recentSet.has(i)) choices.push(i);
                const idx = choices.length
                    ? choices[Math.floor(Math.random() * choices.length)]
                    : Math.floor(Math.random() * FAIRY_DIALOGUE.length);
                recent.push(idx);
                while (recent.length > RECENT_MAX) recent.shift();
                try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch (e) {}
                return FAIRY_DIALOGUE[idx];
            }
            function lineWords(line) { return String(line).trim().split(/\s+/).filter(Boolean); }
            // Reveal time per line: 3 words take 1.2 s; each extra word adds a little
            function speakDurationFor(words) { return 1.2 + Math.max(0, words.length - 3) * 0.32; }

            let isInitialized = false;

            function bootstrap() {
                if (isInitialized) return;

                if (!document.body) return;
                // Library overlay: fixed transparent layer above the shelves, below the bottom bar; never takes taps itself
                const canvas = document.createElement('canvas');
                canvas.id = 'fairyCanvas';
                canvas.setAttribute('aria-hidden', 'true');
                canvas.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:4;pointer-events:none;display:block';
                document.body.appendChild(canvas);
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                isInitialized = true;
                try { if (document.fonts) document.fonts.load('600 28px "Mali"'); } catch (e) {}

                // --------------------------------------------------------------------
                // 1. CENTRALIZED CONFIGURATION & FAIRY PALETTES
                // --------------------------------------------------------------------
                const CONFIG = {
                    dialogueMinDelaySec: 3.0,
                    dialogueMaxDelaySec: 5.0,
                    opportunisticMaxWaitSec: 1.4,
                    phraseSpeakDurationSec: 1.2,
                    // Time both lines stay fully readable after the last word appears
                    sentenceHoldDurationSec: 2.4,
                    wordFadeInSec: 0.45,
                    wordPuffStaggerSec: 0.2,
                    wordPuffFadeSec: 1.1,

                    secondFairyPuffDelayMs: 450,
                    respawnDelayMs: 2400,

                    minFairySeparationBase: 135,
                    fairyHitRadiusBase: 62,
                    wakeOffsetYBase: 58,
                    baseFontSizePx: 28,
                    // No outline any more: this is the room kept around each word for its soft glow
                    wordStrokeWidthBase: 6,
                    wordShadowColor: 'rgba(8, 12, 32, 0.55)',
                    // Dark halo that hugs the letters (not a blob), so words read on bright covers
                    wordHaloColor: 'rgba(8, 10, 28, 0.85)',
                    // Room kept between a word's glow and the screen edges, bar and header
                    wordGlowPad: 12,

                    // Strict viewport boundary padding for words + their glow
                    safeMarginXMin: 24,
                    safeMarginYMin: 36
                };

                const FAIRY_THEMES = {
                    blue: {
                        name: 'Blue',
                        words: ['we', 'want', 'more'],
                        haloInner: 'rgba(130, 240, 255, 0.92)',
                        haloMid: 'rgba(56, 189, 248, 0.45)',
                        haloOuter: 'rgba(14, 165, 233, 0)',
                        fuzzyEdgeColor: 'rgba(103, 232, 249, 0.55)',
                        wingTop: 'rgba(224, 247, 255, 0.28)',
                        wingBottom: 'rgba(34, 211, 238, 0.62)',
                        vein: 'rgba(255, 255, 255, 0.72)',
                        outline: 'rgba(186, 230, 253, 0.65)',
                        arc: 'rgba(125, 211, 252, 0.48)',
                        dustCore: '#e0f2fe',
                        dustHalo: 'rgba(34, 211, 238, 0.85)',
                        puffCloud: 'rgba(125, 211, 252, 0.34)',
                        wordFill: '#c4ecff',
                        wordGlow: 'rgba(56, 189, 248, 0.95)'
                    },
                    yellow: {
                        name: 'Yellow',
                        words: ['more', 'more', 'more'],
                        haloInner: 'rgba(254, 240, 138, 0.95)',
                        haloMid: 'rgba(250, 204, 21, 0.48)',
                        haloOuter: 'rgba(234, 179, 8, 0)',
                        fuzzyEdgeColor: 'rgba(253, 224, 71, 0.60)',
                        wingTop: 'rgba(254, 252, 232, 0.30)',
                        wingBottom: 'rgba(250, 204, 21, 0.58)',
                        vein: 'rgba(255, 255, 255, 0.78)',
                        outline: 'rgba(254, 240, 138, 0.65)',
                        arc: 'rgba(253, 224, 71, 0.50)',
                        dustCore: '#fef9c3',
                        dustHalo: 'rgba(250, 204, 21, 0.88)',
                        puffCloud: 'rgba(253, 224, 71, 0.34)',
                        wordFill: '#ffe07a',
                        wordGlow: 'rgba(245, 180, 30, 0.95)'
                    }
                };

                // --------------------------------------------------------------------
                // 2. VIEWPORT, HIGH-DPI SCALING & AMBIENT TWILIGHT MOTES
                // --------------------------------------------------------------------
                let width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 800);
                let height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 600);
                let dpr = Math.min(window.devicePixelRatio || 1, 2);
                let ambientMotes = [];

                function initAmbientMotes() {
                    ambientMotes = [];
                    const count = Math.min(90, Math.floor((width * height) / 18000));
                    for (let i = 0; i < count; i++) {
                        ambientMotes.push({
                            x: Math.random() * width,
                            y: Math.random() * height,
                            r: 0.8 + Math.random() * 2.2,
                            vx: (Math.random() - 0.5) * 0.25,
                            vy: -0.1 - Math.random() * 0.3,
                            alpha: 0.15 + Math.random() * 0.5,
                            phase: Math.random() * Math.PI * 2
                        });
                    }
                }

                // --------------------------------------------------------------------
                // 3. FAIRY ENTITIES & SCENE STATE
                // --------------------------------------------------------------------
                function createFuzzySeeds(count) {
                    const seeds = [];
                    for (let i = 0; i < count; i++) {
                        seeds.push({
                            angle: (i / count) * Math.PI * 2,
                            radiusOffset: (Math.random() - 0.5) * 7,
                            size: 2.5 + Math.random() * 4.5,
                            speed: 1.5 + Math.random() * 2.5,
                            phase: Math.random() * Math.PI * 2
                        });
                    }
                    return seeds;
                }

                function createFairy(id, theme, initX, initY, phaseOffset, freqX1, freqX2, freqY1, freqY2) {
                    const baseScale = Math.min(width, height) < 600 ? 0.8 : 1.0;
                    return {
                        id: id,
                        theme: theme,
                        x: initX,
                        y: initY,
                        vx: 0,
                        vy: 0,
                        targetX: initX,
                        targetY: initY,
                        scale: baseScale,
                        wingPhase: phaseOffset * 3.1,
                        hoverTime: phaseOffset * 2.4,
                        phaseOffset: phaseOffset,
                        freqX1: freqX1,
                        freqX2: freqX2,
                        freqY1: freqY1,
                        freqY2: freqY2,
                        tiltAngle: 0,
                        visible: false,   // hidden until a wobbling book is touched
                        fuzzySeeds: createFuzzySeeds(64),
                        speechSession: null
                    };
                }

                const blueFairy = createFairy('blue', FAIRY_THEMES.blue, width * 0.34, height * 0.42, 0.0, 0.42, 0.23, 0.76, 0.31);
                const yellowFairy = createFairy('yellow', FAIRY_THEMES.yellow, width * 0.66, height * 0.52, 1.85, 0.37, 0.29, 0.68, 0.39);
                const fairies = [blueFairy, yellowFairy];

                let dustParticles = [];
                let puffClouds = [];
                let activePhrases = [];

                let clockSec = 0;
                let lastFrameMs = performance.now();
                let frameDt = 1;            // F9: this frame's length in 60 fps frames (1 = 16.7 ms), so motion runs on time, not frame count
                // F9: per-frame easing factor k, made the same per second at any frame rate
                function ease(k, dt) { return 1 - Math.pow(1 - k, dt); }
                // F8: one soft dot per dust colour pair, drawn once and stamped (same gradient as before)
                const dustSprites = {};
                function dustSprite(core, halo) {
                    const key = core + '|' + halo;
                    let cv = dustSprites[key];
                    if (cv) return cv;
                    cv = document.createElement('canvas');
                    cv.width = cv.height = 128;
                    const q = cv.getContext('2d');
                    const g = q.createRadialGradient(64, 64, 4, 64, 64, 64);
                    g.addColorStop(0, core);
                    g.addColorStop(0.5, halo);
                    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
                    q.fillStyle = g;
                    q.fillRect(0, 0, 128, 128);
                    dustSprites[key] = cv;
                    return cv;
                }
                let moteBoxesValid = false; // F6: last frame was idle, mote boxes are current
                let loopRunning = false;    // F6: rAF loop is scheduled
                let delayedPuffTimerId = null;
                let respawnTimerId = null;

                const dialogueState = {
                    // Yellow flies over to Blue's line to answer it (see yellowApproachTarget)
                    approach: null,
                    nextCycleAtSec: 2.2,
                    waitingSinceSec: null,
                    pendingYellowAtSec: null,
                    pendingHoldUntilSec: null,
                    yellowTriggered: false,
                    lastTrajectoryStyle: null
                };

                // Lowest point words may reach: just above the bottom bar (refreshed on resize and per line)
                // and highest point: just below the title and book count
                let wordFloorY = height;
                let wordCeilY = 0;
                function refreshWordFloor() {
                    const bar = document.getElementById('tabbar');
                    let top = height;
                    if (bar) {
                        // the bar itself plus its pictures (the book art rises above the bar's edge)
                        [bar].concat(Array.prototype.slice.call(bar.querySelectorAll('img'))).forEach(function (el) {
                            const r = el.getBoundingClientRect();
                            if (r.height > 0 && r.top < top) top = r.top;
                        });
                    }
                    wordFloorY = top > height * 0.5 ? top - 4 : height;
                    const hdr = document.getElementById('hdr');
                    const hb = hdr ? hdr.getBoundingClientRect().bottom : 0;
                    wordCeilY = hb > 0 && hb < height * 0.5 ? hb + 4 : 0;
                }

                function handleResize() {
                    width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 800);
                    height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 600);
                    dpr = Math.min(window.devicePixelRatio || 1, 2);

                    canvas.width = width * dpr;
                    canvas.height = height * dpr;
                    // Same size in CSS as the drawing area: with 100vh the iPhone could stretch the drawing
                    // taller than the page, so words meant to stop above the bottom bar landed behind it
                    canvas.style.width = width + 'px';
                    canvas.style.height = height + 'px';
                    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                    moteBoxesValid = false;

                    const newScale = Math.min(width, height) < 600 ? 0.8 : 1.0;
                    fairies.forEach(function (f) {
                        f.scale = newScale;
                        f.x = Math.min(Math.max(f.x, 48), Math.max(48, width - 48));
                        f.y = Math.min(Math.max(f.y, 48), Math.max(48, height - 48));
                    });

                    // Re-clamp any currently visible words immediately upon resize
                    activePhrases.forEach(function (phrase) {
                        phrase.words.forEach(function (w) {
                            if (w.state === 'scheduled') return;
                            const clampedBase = clampWordPositionToViewport(phrase, w, w.baseX, w.baseY, 1.0);
                            w.baseX = clampedBase.x;
                            w.baseY = clampedBase.y;
                            const clampedLive = clampWordPositionToViewport(phrase, w, w.x, w.y, 1.0);
                            w.x = clampedLive.x;
                            w.y = clampedLive.y;
                        });
                    });

                    initAmbientMotes();
                }

                window.addEventListener('resize', handleResize);
                handleResize();

                // --------------------------------------------------------------------
                // 4. GEOMETRY, BOUNDARY CLAMPING & COLLISION HELPERS
                // --------------------------------------------------------------------
                function computeWanderTarget(fairy, t) {
                    const marginX = Math.max(75, width * 0.12);
                    const marginY = Math.max(75, height * 0.14);
                    const centerX = width * 0.5;
                    const centerY = height * 0.47;
                    const ampX = Math.max(60, (width * 0.5 - marginX) * 0.86);
                    const ampY = Math.max(50, (height * 0.5 - marginY) * 0.82);

                    const nx =
                        0.66 * Math.sin(t * fairy.freqX1 + fairy.phaseOffset) +
                        0.34 * Math.cos(t * fairy.freqX2 + fairy.phaseOffset * 1.7);
                    const ny =
                        0.64 * Math.sin(t * fairy.freqY1 + fairy.phaseOffset * 0.8) +
                        0.36 * Math.sin(t * fairy.freqY2 + fairy.phaseOffset * 2.1);

                    return {
                        x: Math.min(Math.max(centerX + nx * ampX, marginX), width - marginX),
                        y: Math.min(Math.max(centerY + ny * ampY, marginY), height - marginY)
                    };
                }

                /**
                 * Computes the exact axis-aligned half-extents of a rotated word glyph
                 * including its outer stroke width so not a single pixel can clip off-screen.
                 */
                function getWordOuterHalfExtents(phrase, w, scaleFactor) {
                    const sFactor = scaleFactor || 1.0;
                    const halfStroke = phrase.strokeWidth * 0.5;
                    const rawHalfW = (w.width * 0.5 + halfStroke) * sFactor;
                    const rawHalfH = (w.height * 0.5 + halfStroke) * sFactor;
                    const cosT = Math.abs(Math.cos(w.tilt || 0));
                    const sinT = Math.abs(Math.sin(w.tilt || 0));

                    return {
                        halfW: rawHalfW * cosT + rawHalfH * sinT,
                        halfH: rawHalfW * sinT + rawHalfH * cosT
                    };
                }

                /**
                 * Strictly clamps a word's center coordinates (x, y) inside safe viewport
                 * bounds `[safePadX + halfW, width - safePadX - halfW]` and vertically
                 * `[safePadY + halfH, height - safePadY - halfH]`.
                 */
                function clampWordPositionToViewport(phrase, w, candX, candY, scaleFactor) {
                    const ext = getWordOuterHalfExtents(phrase, w, scaleFactor);
                    const safePadX = Math.max(CONFIG.safeMarginXMin, Math.round(24 * phrase.scale));
                    const safePadY = Math.max(CONFIG.safeMarginYMin, Math.round(36 * phrase.scale));

                    const minX = Math.min(width * 0.5, safePadX + ext.halfW);
                    const maxX = Math.max(width * 0.5, width - safePadX - ext.halfW);
                    const glow = CONFIG.wordGlowPad * phrase.scale;
                    const minY = Math.min(height * 0.5, Math.max(safePadY, wordCeilY + glow) + ext.halfH);
                    const maxY = Math.max(height * 0.5, Math.min(height - safePadY, wordFloorY - glow) - ext.halfH);

                    return {
                        x: Math.min(Math.max(candX, minX), maxX),
                        y: Math.min(Math.max(candY, minY), maxY)
                    };
                }

                function distancePointToBox(px, py, bx, by, hw, hh) {
                    const dx = Math.max(0, Math.abs(px - bx) - hw);
                    const dy = Math.max(0, Math.abs(py - by) - hh);
                    return Math.hypot(dx, dy);
                }

                function boxesOverlap(ax, ay, ahw, ahh, bx, by, bhw, bhh) {
                    return Math.abs(ax - bx) < (ahw + bhw) && Math.abs(ay - by) < (ahh + bhh);
                }

                // --------------------------------------------------------------------
                // 5. NATURAL FLIGHT-INTEGRATED SPEECH (ARC & DIAGONAL TRAJECTORIES)
                // --------------------------------------------------------------------
                function selectSpeechTrajectoryStyle(fairy) {
                    const topSafeZone = Math.max(150, height * 0.28);
                    const bottomSafeZone = height - Math.max(150, height * 0.28);
                    let candidates = ['arc', 'diag-up', 'diag-down'];

                    if (fairy.y < topSafeZone) {
                        candidates = candidates.filter(function (s) { return s !== 'diag-up'; });
                    } else if (fairy.y > bottomSafeZone) {
                        candidates = candidates.filter(function (s) { return s !== 'diag-down'; });
                    }

                    if (dialogueState.lastTrajectoryStyle && candidates.length > 1) {
                        const nonRepeating = candidates.filter(function (s) {
                            return s !== dialogueState.lastTrajectoryStyle;
                        });
                        if (nonRepeating.length > 0) {
                            candidates = nonRepeating;
                        }
                    }

                    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
                    dialogueState.lastTrajectoryStyle = chosen;
                    return chosen;
                }

                function beginNaturalSpeechSession(fairy, startTimeSec, holdUntilSec, lineWordList, speakDurSec, forceArc) {
                    const words = lineWordList && lineWordList.length ? lineWordList : fairy.theme.words;
                    const speakDur = speakDurSec || CONFIG.phraseSpeakDurationSec;
                    const scale = fairy.scale;
                    let fontSize = Math.round(CONFIG.baseFontSizePx * scale);
                    const strokeWidth = Math.max(4.0, CONFIG.wordStrokeWidthBase * scale);
                    const baseGap = Math.round(16 * scale);
                    // Longer lines stay on the gentle arc so they read as one line
                    // Every line uses the gentle arc so it always reads as one line (the diagonals split short lines apart)
                    const trajectoryStyle = 'arc';
                    refreshWordFloor();
                    const safePadX = Math.max(CONFIG.safeMarginXMin, Math.round(24 * scale));
                    const maxAllowedSpan = Math.max(120, width - safePadX * 2 - strokeWidth);

                    function measureWords() {
                        ctx.save();
                        ctx.font = `600 ${fontSize}px "Mali", "Chalkboard SE", "Comic Sans MS", cursive, sans-serif`;
                        const list = words.map(function (text) {
                            const m = ctx.measureText(text);
                            const measuredAscent = m.actualBoundingBoxAscent || fontSize * 0.72;
                            const measuredDescent = m.actualBoundingBoxDescent || fontSize * 0.28;
                            return {
                                text: text,
                                width: Math.max(m.width, fontSize * 0.9),
                                height: Math.max(measuredAscent + measuredDescent, fontSize * 1.15)
                            };
                        });
                        ctx.restore();
                        return list;
                    }
                    let wordMetrics = measureWords();
                    // A long line on a narrow screen: shrink the text just enough to fit (never below 80%)
                    let tightSpan = 0;
                    wordMetrics.forEach(function (wm, i) { tightSpan += wm.width + (i ? 6 * scale : 0); });
                    if (tightSpan > maxAllowedSpan) {
                        fontSize = Math.max(Math.round(fontSize * 0.8), Math.floor(fontSize * maxAllowedSpan / tightSpan));
                        wordMetrics = measureWords();
                    }

                    let rawSpan = 0;
                    for (let i = 0; i < wordMetrics.length; i++) {
                        rawSpan += wordMetrics[i].width + (i < wordMetrics.length - 1 ? baseGap : 0);
                    }

                    const effectiveGap = rawSpan > maxAllowedSpan
                        ? Math.max(6 * scale, baseGap - (rawSpan - maxAllowedSpan) / Math.max(1, wordMetrics.length - 1))
                        : baseGap;

                    let totalSpan = 0;
                    for (let i = 0; i < wordMetrics.length; i++) {
                        totalSpan += wordMetrics[i].width + (i < wordMetrics.length - 1 ? effectiveGap : 0);
                    }

                    const firstHalfOuterW = wordMetrics[0].width * 0.5 + strokeWidth * 0.5;
                    const minStartX = safePadX + firstHalfOuterW;
                    const maxStartX = Math.max(minStartX, width - safePadX - totalSpan + firstHalfOuterW);
                    const anchorStartX = Math.min(Math.max(fairy.x - wordMetrics[0].width * 0.25, minStartX), maxStartX);

                    // Answering on Blue's line: go below it only if there is room above the bottom bar
                    const wakeBelow = forceArc
                        ? fairy.y + 110 * scale < wordFloorY - CONFIG.wordGlowPad * scale
                        : trajectoryStyle === 'diag-up'
                        ? fairy.y < height - Math.max(125, 130 * scale)
                        : fairy.y < height - Math.max(155, 165 * scale);
                    const wakeSignY = wakeBelow ? 1 : -1;

                    const availableRightSpan = Math.max(48 * scale, width - fairy.x - safePadX);
                    const glideBiasX = Math.min(totalSpan * 0.68, availableRightSpan);

                    let glideBiasY = 0;
                    let slopeTan = 0;
                    let archAmp = 0;

                    if (trajectoryStyle === 'diag-up') {
                        const angleRad = (22 + Math.random() * 9) * (Math.PI / 180);
                        slopeTan = -Math.tan(angleRad);
                        const maxUpRoom = Math.max(24 * scale, fairy.y - Math.max(85, height * 0.13));
                        glideBiasY = -Math.min(glideBiasX * Math.abs(slopeTan), maxUpRoom);
                    } else if (trajectoryStyle === 'diag-down') {
                        const angleRad = (22 + Math.random() * 9) * (Math.PI / 180);
                        slopeTan = Math.tan(angleRad);
                        const maxDownRoom = Math.max(24 * scale, height - Math.max(110, height * 0.16) - fairy.y);
                        glideBiasY = Math.min(glideBiasX * Math.abs(slopeTan), maxDownRoom);
                    } else {
                        archAmp = (wakeBelow ? -1 : 1) * Math.min(18 * scale, height * 0.028);
                        glideBiasY = archAmp;
                    }

                    const revealOffsets = wordMetrics.map(function (wm, i) { return speakDur * i / wordMetrics.length; });
                    const phraseRecord = {
                        fairyId: fairy.id,
                        trajectoryStyle: trajectoryStyle,
                        slopeTan: slopeTan,
                        archAmp: archAmp,
                        fontSize: fontSize,
                        strokeWidth: strokeWidth,
                        scale: scale,
                        effectiveGap: effectiveGap,
                        anchorStartX: anchorStartX,
                        wakeSignY: wakeSignY,
                        wordFill: fairy.theme.wordFill,
                        wordGlow: fairy.theme.wordGlow,
                        dustCore: fairy.theme.dustCore,
                        dustHalo: fairy.theme.dustHalo,
                        words: wordMetrics.map(function (wm, idx) {
                            return {
                                text: wm.text,
                                width: wm.width,
                                height: wm.height,
                                baseX: anchorStartX,
                                baseY: fairy.y + wakeSignY * CONFIG.wakeOffsetYBase * scale,
                                x: anchorStartX,
                                y: fairy.y + wakeSignY * CONFIG.wakeOffsetYBase * scale,
                                tilt: 0,
                                appearSec: startTimeSec + revealOffsets[idx],
                                puffAtSec: holdUntilSec + idx * CONFIG.wordPuffStaggerSec,
                                state: 'scheduled',
                                puffStartSec: 0,
                                puffDriftX: (Math.random() - 0.5) * 6,
                                puffDriftY: -6 - Math.random() * 5,
                                mistPhase: Math.random() * Math.PI * 2
                            };
                        })
                    };

                    activePhrases.push(phraseRecord);

                    fairy.speechSession = {
                        startSec: startTimeSec,
                        durationSec: speakDur,
                        trajectoryStyle: trajectoryStyle,
                        glideBiasX: glideBiasX,
                        glideBiasY: glideBiasY,
                        phrase: phraseRecord
                    };
                }

                function materializeWordInWake(phrase, wordIndex, owner, nowSec) {
                    const w = phrase.words[wordIndex];
                    const scale = phrase.scale;
                    const strokeHalf = phrase.strokeWidth * 0.5;
                    const otherFairy = owner.id === 'blue' ? yellowFairy : blueFairy;
                    const safePadX = Math.max(CONFIG.safeMarginXMin, Math.round(24 * scale));
                    const safePadY = Math.max(CONFIG.safeMarginYMin, Math.round(36 * scale));

                    // Compute exact total width required for this word and all remaining words
                    let remainingRightSpan = w.width * 0.5 + strokeHalf;
                    for (let k = wordIndex + 1; k < phrase.words.length; k++) {
                        remainingRightSpan += phrase.effectiveGap + phrase.words[k].width;
                    }

                    const minAllowedCenterX = safePadX + w.width * 0.5 + strokeHalf;
                    const maxAllowedCenterX = Math.max(minAllowedCenterX, width - safePadX - remainingRightSpan);

                    let targetX;
                    if (wordIndex === 0) {
                        const desiredFirstX = owner.x - 10 * scale;
                        targetX = Math.min(Math.max(desiredFirstX, minAllowedCenterX), maxAllowedCenterX);
                    } else {
                        const prev = phrase.words[wordIndex - 1];
                        const idealNextX = prev.baseX + prev.width * 0.5 + phrase.effectiveGap + w.width * 0.5;
                        const liveWakeX = owner.x - 8 * scale;
                        const desiredNextX = Math.max(liveWakeX, idealNextX);

                        if (desiredNextX <= maxAllowedCenterX) {
                            targetX = Math.max(desiredNextX, minAllowedCenterX);
                        } else {
                            // Compress gap slightly rather than pushing subsequent words off-screen
                            const tightNextX = prev.baseX + prev.width * 0.5 + Math.max(4 * scale, phrase.effectiveGap * 0.45) + w.width * 0.5;
                            targetX = Math.min(Math.max(tightNextX, minAllowedCenterX), maxAllowedCenterX);
                        }
                    }

                    const rawWakeY = owner.y + phrase.wakeSignY * CONFIG.wakeOffsetYBase * scale;
                    const halfOuterH = w.height * 0.5 + strokeHalf;
                    const glowPad = CONFIG.wordGlowPad * scale;
                    const minAllowedY = Math.max(safePadY, wordCeilY + glowPad) + halfOuterH;
                    const maxAllowedY = Math.max(minAllowedY, Math.min(height - safePadY, wordFloorY - glowPad) - halfOuterH);

                    let targetY;
                    if (wordIndex === 0) {
                        let minFirstY = minAllowedY;
                        let maxFirstY = maxAllowedY;
                        if (phrase.trajectoryStyle === 'diag-up') {
                            minFirstY = Math.min(maxAllowedY, minAllowedY + 68 * scale);
                        } else if (phrase.trajectoryStyle === 'diag-down') {
                            maxFirstY = Math.max(minAllowedY, maxAllowedY - 68 * scale);
                        }
                        targetY = Math.min(Math.max(rawWakeY, minFirstY), maxFirstY);
                    } else {
                        const prev = phrase.words[wordIndex - 1];
                        const stepDx = Math.max(12 * scale, targetX - prev.baseX);

                        if (phrase.trajectoryStyle === 'diag-up' || phrase.trajectoryStyle === 'diag-down') {
                            const diagDeltaY = stepDx * phrase.slopeTan;
                            const blendedY = (prev.baseY + diagDeltaY) * 0.78 + rawWakeY * 0.22;
                            const minStepY = phrase.trajectoryStyle === 'diag-up' ? -42 * scale : 10 * scale;
                            const maxStepY = phrase.trajectoryStyle === 'diag-up' ? -10 * scale : 42 * scale;
                            const clampedDeltaY = Math.min(Math.max(blendedY - prev.baseY, minStepY), maxStepY);
                            targetY = prev.baseY + clampedDeltaY;
                        } else {
                            const arcFactor = wordIndex % 2 === 1 ? 0.65 : -0.35;
                            const desiredArcY = prev.baseY + phrase.archAmp * arcFactor;
                            const longLine = phrase.words.length > 3;
                            const blendedY = longLine ? desiredArcY * 0.85 + rawWakeY * 0.15 : desiredArcY * 0.65 + rawWakeY * 0.35;
                            const maxVerticalStep = (longLine ? 8 : 20) * scale;
                            targetY = Math.min(Math.max(blendedY, prev.baseY - maxVerticalStep), prev.baseY + maxVerticalStep);
                        }
                        targetY = Math.min(Math.max(targetY, minAllowedY), maxAllowedY);
                    }

                    // Keep clear of both fairies' glowing orbs and wings
                    const hw = w.width * 0.5 + strokeHalf + 4 * scale;
                    const hh = w.height * 0.5 + strokeHalf + 4 * scale;
                    const fairiesToAvoid = [owner, otherFairy];

                    for (let fIdx = 0; fIdx < fairiesToAvoid.length; fIdx++) {
                        const f = fairiesToAvoid[fIdx];
                        if (!f.visible) continue;
                        const minClearance = (f.id === owner.id ? 54 : 66) * scale;
                        const dist = distancePointToBox(f.x, f.y, targetX, targetY, hw, hh);
                        if (dist < minClearance) {
                            const pushDir = targetY >= f.y ? 1 : -1;
                            targetY = Math.min(
                                Math.max(targetY + pushDir * (minClearance - dist + 4 * scale), minAllowedY),
                                maxAllowedY
                            );
                        }
                    }

                    // Prevent overlap with any other visible words on screen
                    for (let pIdx = 0; pIdx < activePhrases.length; pIdx++) {
                        const ap = activePhrases[pIdx];
                        for (let j = 0; j < ap.words.length; j++) {
                            const ow = ap.words[j];
                            if (ow === w || ow.state === 'scheduled') continue;
                            const ohw = ow.width * 0.5 + ap.strokeWidth * 0.5 + 4 * scale;
                            const ohh = ow.height * 0.5 + ap.strokeWidth * 0.5 + 4 * scale;
                            if (boxesOverlap(targetX, targetY, hw, hh, ow.x, ow.y, ohw, ohh)) {
                                const shiftY = targetY <= ow.y ? -(ohh + hh + 6 * scale) : (ohh + hh + 6 * scale);
                                targetY = Math.min(Math.max(targetY + shiftY, minAllowedY), maxAllowedY);
                            }
                        }
                    }

                    // Compute subtle calligraphic tilt aligned with trajectory
                    let tilt;
                    if (phrase.trajectoryStyle === 'diag-up' || phrase.trajectoryStyle === 'diag-down') {
                        const baseDiagAngle = Math.atan(phrase.slopeTan);
                        if (wordIndex > 0) {
                            const prev = phrase.words[wordIndex - 1];
                            const actualAngle = Math.atan2(targetY - prev.baseY, Math.max(12, targetX - prev.baseX));
                            tilt = Math.max(-0.24, Math.min(0.24, actualAngle * 0.55));
                        } else {
                            tilt = Math.max(-0.22, Math.min(0.22, baseDiagAngle * 0.5));
                        }
                    } else {
                        tilt = Math.max(-0.10, Math.min(0.10, owner.vy * 0.016));
                        if (wordIndex > 0) {
                            const prev = phrase.words[wordIndex - 1];
                            const slopeAngle = Math.atan2(targetY - prev.baseY, Math.max(12, targetX - prev.baseX));
                            tilt = Math.max(-0.11, Math.min(0.11, slopeAngle * 0.6));
                        }
                    }

                    w.tilt = tilt;

                    // Final authoritative viewport clamp accounting for rotated outer stroke box
                    const finalClamped = clampWordPositionToViewport(phrase, w, targetX, targetY, 1.0);
                    w.baseX = finalClamped.x;
                    w.baseY = finalClamped.y;
                    w.x = finalClamped.x;
                    w.y = finalClamped.y;
                    w.appearSec = nowSec;
                    w.state = 'visible';
                    buildWordSprite(phrase, w);

                    // Subtle dust sparkle at the fairy when releasing the word
                    for (let d = 0; d < 7; d++) {
                        const ang = (Math.PI * 2 * d) / 7 + Math.random() * 0.4;
                        const spd = 0.4 + Math.random() * 1.1;
                        dustParticles.push({
                            x: owner.x + (Math.random() - 0.5) * 14,
                            y: owner.y + (Math.random() - 0.5) * 14,
                            vx: Math.cos(ang) * spd,
                            vy: Math.sin(ang) * spd + 0.2,
                            size: (1.8 + Math.random() * 1.8) * scale,
                            life: 0.78,
                            decay: 0.024 + Math.random() * 0.012,
                            isBurst: true,
                            dustCore: phrase.dustCore,
                            dustHalo: phrase.dustHalo
                        });
                    }
                }

                // --------------------------------------------------------------------
                // 6. TAP-TO-PUFF CASCADE, RESPAWN & OPPORTUNISTIC SCHEDULER
                // --------------------------------------------------------------------
                function spawnPuffCloud(fairy) {
                    const s = fairy.scale;
                    puffClouds.push({
                        x: fairy.x,
                        y: fairy.y,
                        radius: 22 * s,
                        maxRadius: 112 * s,
                        alpha: 0.52,
                        color: fairy.theme.puffCloud
                    });

                    for (let j = 0; j < 6; j++) {
                        const lobeAngle = (Math.PI * 2 * j) / 6 + Math.random() * 0.4;
                        const lobeDist = 14 * s + Math.random() * 14 * s;
                        puffClouds.push({
                            x: fairy.x + Math.cos(lobeAngle) * lobeDist,
                            y: fairy.y + Math.sin(lobeAngle) * lobeDist,
                            radius: 14 * s,
                            maxRadius: (56 + Math.random() * 26) * s,
                            alpha: 0.40,
                            color: fairy.theme.puffCloud
                        });
                    }

                    for (let i = 0; i < 28; i++) {
                        const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.35;
                        const speed = 0.9 + Math.random() * 2.8;
                        dustParticles.push({
                            x: fairy.x + Math.cos(angle) * 10 * s,
                            y: fairy.y + Math.sin(angle) * 10 * s,
                            vx: Math.cos(angle) * speed,
                            vy: Math.sin(angle) * speed - 0.25,
                            size: (2.6 + Math.random() * 3.4) * s,
                            life: 1.0,
                            decay: 0.015 + Math.random() * 0.012,
                            isBurst: true,
                            dustCore: fairy.theme.dustCore,
                            dustHalo: fairy.theme.dustHalo
                        });
                    }
                }

                function puffWordsForFairy(fairyId) {
                    for (let pIdx = activePhrases.length - 1; pIdx >= 0; pIdx--) {
                        const phrase = activePhrases[pIdx];
                        if (phrase.fairyId !== fairyId) continue;

                        for (let i = phrase.words.length - 1; i >= 0; i--) {
                            const w = phrase.words[i];
                            if (w.state === 'scheduled') {
                                phrase.words.splice(i, 1);
                            } else if (w.state === 'visible') {
                                w.state = 'puffed';
                                w.puffStartSec = clockSec;
                                for (let s = 0; s < 8; s++) {
                                    const ang = (Math.PI * 2 * s) / 8 + Math.random() * 0.5;
                                    const spd = 0.6 + Math.random() * 1.4;
                                    dustParticles.push({
                                        x: w.x + (Math.random() - 0.5) * 18,
                                        y: w.y + (Math.random() - 0.5) * 10,
                                        vx: Math.cos(ang) * spd,
                                        vy: Math.sin(ang) * spd - 0.25,
                                        size: (1.8 + Math.random() * 2.0) * phrase.scale,
                                        life: 0.85,
                                        decay: 0.026 + Math.random() * 0.014,
                                        isBurst: true,
                                        dustCore: phrase.dustCore,
                                        dustHalo: phrase.dustHalo
                                    });
                                }
                            }
                        }

                        if (phrase.words.length === 0) {
                            activePhrases.splice(pIdx, 1);
                        }
                    }
                }

                function puffFairyAway(fairy) {
                    if (!fairy.visible) return;
                    spawnPuffCloud(fairy);
                    fairy.visible = false;
                    fairy.speechSession = null;
                    fairy.vx = 0;
                    fairy.vy = 0;
                    puffWordsForFairy(fairy.id);
                }

                // ---- Hiding place: a random book on the first 3 shelves wobbles and glows;
                //      touching it lets the fairies out. 10–15 s after they vanish, another book wobbles.
                const peekStyle = document.createElement('style');
                peekStyle.textContent =
                    '@keyframes fairyPeek{0%,30%,100%{transform:rotate(0)}4%{transform:rotate(-2.2deg)}8%{transform:rotate(2deg)}' +
                    '12%{transform:rotate(-1.4deg)}16%{transform:rotate(1deg)}20%{transform:rotate(-.5deg)}24%{transform:rotate(.3deg)}}' +
                    // Glow of the two fairies hiding behind the book: blue peeks out on the left, yellow on the right
                    '@keyframes fairyGlowIn{0%{opacity:0;transform:scale(.9)}100%{opacity:.6;transform:scale(.96)}}' +
                    '@keyframes fairyGlow{0%,100%{opacity:.6;transform:scale(.96)}50%{opacity:1;transform:scale(1.04)}}' +
                    '.slot .bk.fairy-peek{transform-origin:50% 100%;animation:fairyPeek 2.6s ease-in-out 2.4s infinite;position:relative;isolation:isolate}' +
                    '.slot .bk.fairy-peek::before{content:"";position:absolute;left:-38%;right:-38%;top:-10%;bottom:2%;z-index:-1;pointer-events:none;' +
                    'background:radial-gradient(closest-side at 22% 46%,rgba(160,245,255,1),rgba(56,189,248,.6) 50%,transparent),' +
                    'radial-gradient(closest-side at 78% 56%,rgba(254,240,138,1),rgba(250,204,21,.6) 50%,transparent);' +
                    'filter:blur(5px);animation:fairyGlowIn 2.4s ease-in both,fairyGlow 3.2s ease-in-out 2.4s infinite}';
                document.head.appendChild(peekStyle);

                let peekBook = null;
                let peekTimerId = null;

                function pickPeekBook() {
                    const shelves = Array.prototype.slice.call(document.querySelectorAll('#case .shelf'), 0, 3);
                    const books = [];
                    shelves.forEach(function (sh) { sh.querySelectorAll('.slot .bk').forEach(function (bk) { books.push(bk); }); });
                    return books.length ? books[Math.floor(Math.random() * books.length)] : null;
                }

                function schedulePeek(delayMs) {
                    if (peekTimerId !== null) window.clearTimeout(peekTimerId);
                    peekTimerId = window.setTimeout(function () {
                        peekTimerId = null;
                        if (blueFairy.visible || yellowFairy.visible) return;
                        const bk = pickPeekBook();
                        if (!bk) { schedulePeek(2000); return; }   // no books yet: keep checking quietly
                        peekBook = bk;
                        bk.classList.add('fairy-peek');
                    }, delayMs);
                }

                // The list re-draws when books change: if the wobbling book is gone, pick another at once
                window.setInterval(function () {
                    if (peekBook && !peekBook.isConnected) { peekBook = null; schedulePeek(300); }
                }, 1000);

                function releaseFairiesFrom(bk) {
                    bk.classList.remove('fairy-peek');
                    peekBook = null;
                    const rc = bk.getBoundingClientRect();
                    const cx = rc.left + rc.width * 0.5;
                    const cy = rc.top + rc.height * 0.45;
                    [blueFairy, yellowFairy].forEach(function (f, i) {
                        f.x = cx + (i ? 18 : -18);
                        f.y = cy;
                        f.vx = (i ? 2.5 : -2.5);
                        f.vy = -3;
                        f.speechSession = null;
                        f.visible = true;
                        spawnPuffCloud(f);
                    });
                    dialogueState.waitingSinceSec = null;
                    dialogueState.pendingYellowAtSec = null;
                    dialogueState.pendingHoldUntilSec = null;
                    dialogueState.yellowTriggered = false;
                    dialogueState.approach = null;
                    dialogueState.nextCycleAtSec = clockSec + 1.5;
                }

                function scheduleRespawnIfNeeded() {
                    schedulePeek(10000 + Math.random() * 5000);
                }

                schedulePeek(2000 + Math.random() * 2000);

                function handleFairyTap(tappedFairy, otherFairy) {
                    if (!tappedFairy.visible) return;

                    puffFairyAway(tappedFairy);

                    dialogueState.approach = null;
                    dialogueState.waitingSinceSec = null;
                    dialogueState.pendingYellowAtSec = null;
                    dialogueState.pendingHoldUntilSec = null;
                    dialogueState.yellowTriggered = false;

                    if (delayedPuffTimerId !== null) {
                        window.clearTimeout(delayedPuffTimerId);
                        delayedPuffTimerId = null;
                    }

                    if (otherFairy.visible) {
                        delayedPuffTimerId = window.setTimeout(function () {
                            delayedPuffTimerId = null;
                            puffFairyAway(otherFairy);
                            scheduleRespawnIfNeeded();
                        }, CONFIG.secondFairyPuffDelayMs);
                    } else {
                        scheduleRespawnIfNeeded();
                    }
                }

                function findTappedFairy(clientX, clientY) {
                    let closestFairy = null;
                    let bestDist = Infinity;

                    fairies.forEach(function (f) {
                        if (!f.visible) return;
                        const hitRadius = CONFIG.fairyHitRadiusBase * f.scale;
                        const dist = Math.hypot(clientX - f.x, clientY - f.y);
                        if (dist <= hitRadius && dist < bestDist) {
                            bestDist = dist;
                            closestFairy = f;
                        }
                    });

                    return closestFairy;
                }

                // Taps go to the page; only a tap on a fairy is taken (and its click kept from opening a book)
                let swallowClickUntil = 0;
                document.addEventListener('click', function (e) {
                    // A tap on the wobbling book lets the fairies out instead of opening it (click, so scrolling never counts)
                    if (peekBook && peekBook.isConnected && e.target && e.target.closest) {
                        const slot = e.target.closest('.slot');
                        if (slot && slot.contains(peekBook)) { e.preventDefault(); e.stopPropagation(); releaseFairiesFrom(peekBook); return; }
                    }
                    if (performance.now() < swallowClickUntil) { e.preventDefault(); e.stopPropagation(); swallowClickUntil = 0; }
                }, true);
                document.addEventListener('pointerdown', function (e) {
                    try {
                        if (e.target && e.target.closest && e.target.closest('#tabbar')) return;
                        const hitFairy = findTappedFairy(e.clientX, e.clientY);
                        if (!hitFairy) return;
                        swallowClickUntil = performance.now() + 700;
                        if (hitFairy.id === 'blue') {
                            handleFairyTap(blueFairy, yellowFairy);
                        } else if (hitFairy.id === 'yellow') {
                            handleFairyTap(yellowFairy, blueFairy);
                        }
                    } catch (err) {
                        // Ignore isolated pointer faults
                    }
                }, true);

                function updateDialogueScheduler(nowSec) {
                    if (!blueFairy.visible || !yellowFairy.visible) return;

                    if (
                        activePhrases.length === 0 &&
                        dialogueState.pendingYellowAtSec === null &&
                        nowSec >= dialogueState.nextCycleAtSec
                    ) {
                        if (dialogueState.waitingSinceSec === null) {
                            dialogueState.waitingSinceSec = nowSec;
                        }

                        const movingOrTurningRightward = blueFairy.vx >= -0.35;
                        const fallbackReached = (nowSec - dialogueState.waitingSinceSec) >= CONFIG.opportunisticMaxWaitSec;

                        if (movingOrTurningRightward || fallbackReached) {
                            dialogueState.waitingSinceSec = null;

                            const pair = pickDialoguePair();
                            const blueWords = lineWords(pair[0]);
                            const yellowWords = lineWords(pair[1]);
                            const blueDur = speakDurationFor(blueWords);
                            const yellowDur = speakDurationFor(yellowWords);
                            const extraWords = Math.max(0, blueWords.length + yellowWords.length - 6);
                            const yellowStartSec = nowSec + blueDur;
                            const holdUntilSec =
                                yellowStartSec + yellowDur + CONFIG.sentenceHoldDurationSec + extraWords * 0.35;

                            beginNaturalSpeechSession(blueFairy, nowSec, holdUntilSec, blueWords, blueDur);
                            dialogueState.approach = {
                                bluePhrase: blueFairy.speechSession ? blueFairy.speechSession.phrase : null,
                                startSec: nowSec,
                                speakStartSec: null,
                                speakDur: yellowDur
                            };
                            dialogueState.pendingYellowAtSec = yellowStartSec;
                            dialogueState.pendingHoldUntilSec = holdUntilSec;
                            dialogueState.pendingYellowWords = yellowWords;
                            dialogueState.pendingYellowDur = yellowDur;
                            dialogueState.yellowTriggered = false;

                            const puffEndSec =
                                holdUntilSec + CONFIG.wordPuffStaggerSec * (Math.max(blueWords.length, yellowWords.length) - 1) + CONFIG.wordPuffFadeSec;
                            dialogueState.nextCycleAtSec =
                                puffEndSec +
                                CONFIG.dialogueMinDelaySec +
                                Math.random() * (CONFIG.dialogueMaxDelaySec - CONFIG.dialogueMinDelaySec);
                        }
                    }

                    if (
                        !dialogueState.yellowTriggered &&
                        dialogueState.pendingYellowAtSec !== null &&
                        nowSec >= dialogueState.pendingYellowAtSec
                    ) {
                        // Yellow answers once she has flown close to Blue's line (or after 2 s at most)
                        const ap = yellowApproachTarget(nowSec);
                        const near = !ap || Math.hypot(yellowFairy.x - ap.x, yellowFairy.y - ap.y) < 85 * yellowFairy.scale;
                        const lateBy = nowSec - dialogueState.pendingYellowAtSec;
                        if (!near && lateBy < 2.0) return;

                        dialogueState.yellowTriggered = true;
                        // Blue's words wait for the answer: shift their fade and the next talk by the delay
                        if (dialogueState.approach && dialogueState.approach.bluePhrase) {
                            dialogueState.approach.bluePhrase.words.forEach(function (w) { w.puffAtSec += lateBy; });
                        }
                        if (dialogueState.pendingHoldUntilSec) dialogueState.pendingHoldUntilSec += lateBy;
                        dialogueState.nextCycleAtSec += lateBy;
                        const holdUntil =
                            dialogueState.pendingHoldUntilSec ||
                            nowSec + CONFIG.phraseSpeakDurationSec + CONFIG.sentenceHoldDurationSec;
                        dialogueState.pendingYellowAtSec = null;
                        if (dialogueState.approach) dialogueState.approach.speakStartSec = nowSec;
                        beginNaturalSpeechSession(yellowFairy, nowSec, holdUntil,
                            dialogueState.pendingYellowWords, dialogueState.pendingYellowDur, !!dialogueState.approach);
                    }
                }

                // --------------------------------------------------------------------
                // 7. RENDERING PIPELINE (TWILIGHT FOREST, FAIRY ANATOMY, PARTICLES & WORDS)
                // --------------------------------------------------------------------
                // F6: true when only the ambient motes are on the canvas
                // (no fairy, sparkle, puff or word), so a frame only needs
                // to repaint the small spots the motes occupy.
                function sceneIsIdle() {
                    return !blueFairy.visible && !yellowFairy.visible &&
                        dustParticles.length === 0 && puffClouds.length === 0 &&
                        activePhrases.length === 0;
                }

                function drawBackground(nowMs) {
                    // Transparent: the Library's own background shows through
                    const idle = sceneIsIdle();
                    if (idle && moteBoxesValid) {
                        // Wipe only where each mote was drawn last frame
                        ambientMotes.forEach(function (m) {
                            if (m.bw) ctx.clearRect(m.bx, m.by, m.bw, m.bw);
                        });
                    } else {
                        ctx.clearRect(0, 0, width, height);
                    }
                    moteBoxesValid = idle;

                    fairies.forEach(function (f) {
                        if (!f.visible) return;
                        // F7: the glow is fully transparent beyond its radius,
                        // so fill only its bounding box (same pixels on screen)
                        const R = 230 * f.scale;
                        const ambientGlow = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, R);
                        ambientGlow.addColorStop(0, f.theme.haloMid);
                        ambientGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
                        ctx.fillStyle = ambientGlow;
                        ctx.fillRect(f.x - R, f.y - R, R * 2, R * 2);
                    });

                    ambientMotes.forEach(function (m) {
                        m.x += (m.vx + Math.sin(nowMs * 0.001 + m.phase) * 0.15) * frameDt;
                        m.y += m.vy * frameDt;
                        if (m.y < -10) m.y = height + 10;
                        if (m.x < -10) m.x = width + 10;
                        if (m.x > width + 10) m.x = -10;

                        const twinkle = 0.5 + 0.5 * Math.sin(nowMs * 0.0025 + m.phase);
                        ctx.beginPath();
                        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
                        ctx.fillStyle = `rgba(186, 230, 253, ${m.alpha * twinkle})`;
                        ctx.fill();
                        // Remember a whole-pixel box (with margin) for the idle wipe
                        m.bx = Math.floor(m.x - m.r - 2);
                        m.by = Math.floor(m.y - m.r - 2);
                        m.bw = Math.ceil(m.r * 2 + 4) + 1;
                    });
                }

                function drawWing(fairy, options) {
                    const { length, widthFactor, baseAngle, flapAngle, squashX, isUpper, mirrorSign } = options;
                    const theme = fairy.theme;

                    ctx.save();
                    ctx.rotate(baseAngle + flapAngle * mirrorSign);
                    ctx.scale(mirrorSign * squashX, 1);

                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    if (isUpper) {
                        ctx.bezierCurveTo(
                            length * 0.25, -length * widthFactor * 0.95,
                            length * 0.78, -length * widthFactor * 0.85,
                            length, -length * 0.08
                        );
                        ctx.bezierCurveTo(
                            length * 0.85, length * widthFactor * 0.65,
                            length * 0.30, length * widthFactor * 0.55,
                            0, 0
                        );
                    } else {
                        ctx.bezierCurveTo(
                            length * 0.25, -length * widthFactor * 0.85,
                            length * 0.85, -length * widthFactor * 0.75,
                            length, 0
                        );
                        ctx.bezierCurveTo(
                            length * 0.85, length * widthFactor * 0.75,
                            length * 0.25, length * widthFactor * 0.85,
                            0, 0
                        );
                    }
                    ctx.closePath();

                    const wingGrad = ctx.createLinearGradient(0, 0, length, 0);
                    wingGrad.addColorStop(0, theme.wingBottom);
                    wingGrad.addColorStop(0.7, theme.wingTop);
                    wingGrad.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
                    ctx.fillStyle = wingGrad;
                    ctx.fill();

                    // No vein or outline lines on the wings
                    ctx.restore();
                }

                function drawSwirlArcs(fairy, nowMs) {
                    ctx.save();
                    ctx.strokeStyle = fairy.theme.arc;
                    ctx.lineCap = 'round';

                    const baseRadius = 31 * fairy.scale;
                    const rot = nowMs * 0.0008 + fairy.phaseOffset;

                    const arcs = [
                        { r: baseRadius, start: -0.6 + rot, end: 0.45 + rot, w: 1.2 },
                        { r: baseRadius + 6 * fairy.scale, start: 1.8 - rot * 0.8, end: 2.85 - rot * 0.8, w: 1.0 },
                        { r: baseRadius + 11 * fairy.scale, start: 2.1 + rot * 0.6, end: 3.3 + rot * 0.6, w: 0.9 },
                        { r: baseRadius + 4 * fairy.scale, start: -2.4 - rot, end: -1.65 - rot, w: 1.1 }
                    ];

                    arcs.forEach(function (a) {
                        ctx.beginPath();
                        ctx.lineWidth = a.w;
                        ctx.arc(0, 0, a.r, a.start, a.end);
                        ctx.stroke();
                    });

                    ctx.restore();
                }

                function drawGlowingOrb(fairy, nowMs) {
                    const theme = fairy.theme;
                    const coreRadius = 21 * fairy.scale;
                    const pulse = 1 + Math.sin(nowMs * 0.006 + fairy.phaseOffset) * 0.05;

                    ctx.save();

                    const outerGlow = ctx.createRadialGradient(0, 0, coreRadius * 0.35, 0, 0, coreRadius * 2.3 * pulse);
                    outerGlow.addColorStop(0, theme.haloInner);
                    outerGlow.addColorStop(0.5, theme.haloMid);
                    outerGlow.addColorStop(1, theme.haloOuter);

                    ctx.fillStyle = outerGlow;
                    ctx.beginPath();
                    ctx.arc(0, 0, coreRadius * 2.3 * pulse, 0, Math.PI * 2);
                    ctx.fill();

                    fairy.fuzzySeeds.forEach(function (seed) {
                        const wobble = Math.sin(nowMs * 0.004 * seed.speed + seed.phase) * 1.8;
                        const r = (coreRadius * 0.92 + seed.radiusOffset + wobble) * pulse;
                        ctx.beginPath();
                        ctx.arc(Math.cos(seed.angle) * r, Math.sin(seed.angle) * r, seed.size * fairy.scale, 0, Math.PI * 2);
                        ctx.fillStyle = theme.fuzzyEdgeColor;
                        ctx.fill();
                    });

                    const innerGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, coreRadius * 0.95 * pulse);
                    innerGrad.addColorStop(0, '#ffffff');
                    innerGrad.addColorStop(0.62, 'rgba(255, 255, 255, 0.95)');
                    innerGrad.addColorStop(0.88, theme.haloInner);
                    innerGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

                    ctx.fillStyle = innerGrad;
                    ctx.beginPath();
                    ctx.arc(0, 0, coreRadius * pulse, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.restore();
                }

                function drawFairy(fairy, nowMs) {
                    if (!fairy.visible) return;

                    ctx.save();
                    ctx.translate(fairy.x, fairy.y);
                    ctx.rotate(fairy.tiltAngle);

                    const upperFlap = Math.sin(fairy.wingPhase) * 0.32;
                    const lowerFlap = Math.sin(fairy.wingPhase - 0.55) * 0.26;
                    const upperSquash = 0.88 + Math.cos(fairy.wingPhase) * 0.14;
                    const lowerSquash = 0.90 + Math.cos(fairy.wingPhase - 0.55) * 0.12;
                    const s = fairy.scale;

                    ctx.save();
                    ctx.translate(-8 * s, -12 * s);
                    drawWing(fairy, { length: 84 * s, widthFactor: 0.42, baseAngle: -Math.PI * 0.63, flapAngle: upperFlap, squashX: upperSquash, isUpper: true, mirrorSign: 1 });
                    ctx.restore();

                    ctx.save();
                    ctx.translate(8 * s, -12 * s);
                    drawWing(fairy, { length: 80 * s, widthFactor: 0.40, baseAngle: -Math.PI * 0.34, flapAngle: -upperFlap, squashX: upperSquash, isUpper: true, mirrorSign: 1 });
                    ctx.restore();

                    ctx.save();
                    ctx.translate(-14 * s, 12 * s);
                    drawWing(fairy, { length: 34 * s, widthFactor: 0.52, baseAngle: Math.PI * 0.86, flapAngle: lowerFlap, squashX: lowerSquash, isUpper: false, mirrorSign: 1 });
                    ctx.restore();

                    ctx.save();
                    ctx.translate(6 * s, 16 * s);
                    drawWing(fairy, { length: 30 * s, widthFactor: 0.50, baseAngle: Math.PI * 0.44, flapAngle: -lowerFlap, squashX: lowerSquash, isUpper: false, mirrorSign: 1 });
                    ctx.restore();

                    drawSwirlArcs(fairy, nowMs);
                    drawGlowingOrb(fairy, nowMs);

                    ctx.restore();
                }

                function updateAndDrawParticles() {
                    const dt = frameDt;
                    fairies.forEach(function (f) {
                        if (!f.visible) return;
                        const spawnProb = ease(f.speechSession ? 0.68 : 0.42, dt);
                        if (Math.random() < spawnProb) {
                            const spreadAngle = Math.random() * Math.PI * 2;
                            const spreadDist = Math.random() * 14 * f.scale;
                            dustParticles.push({
                                x: f.x + Math.cos(spreadAngle) * spreadDist,
                                y: f.y + 12 * f.scale + Math.sin(spreadAngle) * spreadDist * 0.5,
                                vx: -f.vx * 0.14 + (Math.random() - 0.5) * 0.55,
                                vy: 0.45 + Math.random() * 0.75,
                                size: (2.2 + Math.random() * 2.8) * f.scale,
                                life: 1.0,
                                decay: 0.011 + Math.random() * 0.008,
                                isBurst: false,
                                dustCore: f.theme.dustCore,
                                dustHalo: f.theme.dustHalo
                            });
                        }
                    });

                    for (let i = dustParticles.length - 1; i >= 0; i--) {
                        const p = dustParticles[i];
                        p.x += p.vx * dt;
                        p.y += p.vy * dt;
                        if (p.isBurst) {
                            const k = Math.pow(0.94, dt);
                            p.vx *= k;
                            p.vy *= k;
                        } else {
                            p.x += Math.sin(p.life * 8) * 0.25 * dt;
                        }
                        p.life -= p.decay * dt;

                        if (p.life <= 0) {
                            dustParticles.splice(i, 1);
                            continue;
                        }

                        // F8: stamp the pre-drawn dot instead of building a gradient per particle
                        const r = p.size * 2.4;
                        ctx.globalAlpha = Math.max(0, p.life);
                        ctx.drawImage(dustSprite(p.dustCore, p.dustHalo), p.x - r, p.y - r, r * 2, r * 2);
                    }
                    ctx.globalAlpha = 1;

                    for (let i = puffClouds.length - 1; i >= 0; i--) {
                        const c = puffClouds[i];
                        c.radius += (c.maxRadius - c.radius) * ease(0.065, dt);
                        c.alpha -= 0.024 * dt;

                        if (c.alpha <= 0.01) {
                            puffClouds.splice(i, 1);
                            continue;
                        }

                        ctx.save();
                        ctx.globalAlpha = Math.max(0, c.alpha);
                        const puffGrad = ctx.createRadialGradient(c.x, c.y, c.radius * 0.08, c.x, c.y, c.radius);
                        puffGrad.addColorStop(0, c.color);
                        puffGrad.addColorStop(0.65, c.color.replace(/0\.\d+\)$/, '0.12)'));
                        puffGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
                        ctx.fillStyle = puffGrad;
                        ctx.beginPath();
                        ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.restore();
                    }
                }

                // Each word is painted once (soft shadow, glow, bright core) into its own small canvas,
                // then just placed every frame: the glow costs nothing while the word floats.
                function buildWordSprite(phrase, w) {
                    const s = phrase.scale;
                    const pad = Math.ceil(26 * s);
                    const sw = Math.ceil(w.width + pad * 2);
                    const sh = Math.ceil(phrase.fontSize * 1.6 + pad * 2);
                    const c = document.createElement('canvas');
                    c.width = Math.ceil(sw * dpr);
                    c.height = Math.ceil(sh * dpr);
                    const q = c.getContext('2d');
                    if (!q) return;
                    q.scale(dpr, dpr);
                    q.font = `600 ${phrase.fontSize}px "Mali", "Chalkboard SE", "Comic Sans MS", cursive, sans-serif`;
                    q.textAlign = 'center';
                    q.textBaseline = 'middle';
                    const cx = sw / 2, cy = sh / 2;
                    q.fillStyle = phrase.wordFill;
                    // 1. dark halo shaped like the letters (two soft passes), so they read on any cover
                    q.shadowColor = CONFIG.wordHaloColor;
                    q.shadowBlur = 9 * s;
                    q.shadowOffsetY = 0;
                    q.fillText(w.text, cx, cy);
                    q.fillText(w.text, cx, cy);
                    q.shadowColor = CONFIG.wordShadowColor;
                    q.shadowBlur = 4 * s;
                    q.shadowOffsetY = 1.5 * s;
                    q.fillText(w.text, cx, cy);
                    // 2. luminous glow in the fairy's colour
                    q.shadowColor = phrase.wordGlow;
                    q.shadowBlur = 12 * s;
                    q.shadowOffsetY = 0;
                    q.fillText(w.text, cx, cy);
                    // 3. crisp bright letters on top
                    q.shadowColor = 'transparent';
                    q.shadowBlur = 0;
                    q.fillText(w.text, cx, cy);
                    w.sprite = c;
                    w.spriteW = sw;
                    w.spriteH = sh;
                }

                function renderWordGlyph(phrase, w, x, y, scaleFactor, alpha) {
                    if (!w.sprite) return;
                    const safePos = clampWordPositionToViewport(phrase, w, x, y, scaleFactor);

                    ctx.save();
                    ctx.translate(safePos.x, safePos.y);
                    ctx.rotate(w.tilt);
                    ctx.scale(scaleFactor, scaleFactor);
                    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
                    ctx.drawImage(w.sprite, -w.spriteW / 2, -w.spriteH / 2, w.spriteW, w.spriteH);
                    ctx.restore();
                }

                function updateAndDrawWords(nowSec) {
                    for (let pIdx = activePhrases.length - 1; pIdx >= 0; pIdx--) {
                        const phrase = activePhrases[pIdx];
                        const owner = phrase.fairyId === 'blue' ? blueFairy : yellowFairy;

                        for (let i = phrase.words.length - 1; i >= 0; i--) {
                            const w = phrase.words[i];

                            if (w.state === 'scheduled') {
                                if (nowSec < w.appearSec) continue;
                                if (!owner.visible) {
                                    phrase.words.splice(i, 1);
                                    continue;
                                }
                                materializeWordInWake(phrase, i, owner, nowSec);
                            }

                            if (w.state === 'visible' && nowSec >= w.puffAtSec) {
                                w.state = 'puffed';
                                w.puffStartSec = nowSec;

                                for (let s = 0; s < 9; s++) {
                                    const ang = (Math.PI * 2 * s) / 9 + Math.random() * 0.5;
                                    const spd = 0.6 + Math.random() * 1.6;
                                    dustParticles.push({
                                        x: w.x + (Math.random() - 0.5) * 20,
                                        y: w.y + (Math.random() - 0.5) * 12,
                                        vx: Math.cos(ang) * spd,
                                        vy: Math.sin(ang) * spd - 0.3,
                                        size: (1.8 + Math.random() * 2.1) * phrase.scale,
                                        life: 0.85,
                                        decay: 0.025 + Math.random() * 0.015,
                                        isBurst: true,
                                        dustCore: phrase.dustCore,
                                        dustHalo: phrase.dustHalo
                                    });
                                }
                            }

                            const elapsedSinceAppear = Math.max(0, nowSec - w.appearSec);
                            // Words stay where they were spoken; only a faint shimmer in the air
                            const rawX = w.baseX + Math.sin(elapsedSinceAppear * 1.2 + w.mistPhase) * 1.0 * phrase.scale;
                            const rawY = w.baseY + Math.cos(elapsedSinceAppear * 1.0 + w.mistPhase) * 1.2 * phrase.scale;

                            const clampedLive = clampWordPositionToViewport(phrase, w, rawX, rawY, 1.0);
                            w.x = clampedLive.x;
                            w.y = clampedLive.y;

                            if (w.state === 'puffed') {
                                const progress = Math.min(1, (nowSec - w.puffStartSec) / CONFIG.wordPuffFadeSec);
                                if (progress >= 1) {
                                    phrase.words.splice(i, 1);
                                    continue;
                                }
                                const puffScale = 1 + progress * 0.06;
                                const fadeAlpha = 1 - progress * progress * (3 - 2 * progress);
                                const clampedPuff = clampWordPositionToViewport(
                                    phrase,
                                    w,
                                    w.x + w.puffDriftX * progress,
                                    w.y + w.puffDriftY * progress,
                                    puffScale
                                );
                                renderWordGlyph(
                                    phrase,
                                    w,
                                    clampedPuff.x,
                                    clampedPuff.y,
                                    puffScale,
                                    fadeAlpha
                                );
                                continue;
                            }

                            const inT = Math.min(1, elapsedSinceAppear / CONFIG.wordFadeInSec);
                            const inEase = 1 - (1 - inT) * (1 - inT);
                            renderWordGlyph(phrase, w, w.x, w.y, 0.92 + 0.08 * inEase, inEase);
                        }

                        if (phrase.words.length === 0) {
                            activePhrases.splice(pIdx, 1);
                        }
                    }
                }

                // --------------------------------------------------------------------
                // 8. CONTINUOUS FAIRY FLIGHT KINEMATICS & ANIMATION LOOP
                // --------------------------------------------------------------------
                // Where Yellow heads while Blue talks and while she answers: she waits near the start of
                // Blue's line, then flies along it as she speaks, so her answer lands right next to it.
                // Returns {x, y, w}; w is how strongly it overrides her own wandering (eases in and out).
                function yellowApproachTarget(nowSec) {
                    const st = dialogueState.approach;
                    if (!st) return null;
                    const s = yellowFairy.scale;
                    let n = 0, sumY = 0, left = Infinity, right = -Infinity;
                    if (st.bluePhrase) {
                        st.bluePhrase.words.forEach(function (w) {
                            if (w.state === 'scheduled') return;
                            n++;
                            sumY += w.baseY;
                            left = Math.min(left, w.baseX - w.width * 0.5);
                            right = Math.max(right, w.baseX + w.width * 0.5);
                        });
                    }
                    let y;
                    if (n) {
                        y = sumY / n;
                    } else {
                        left = right = blueFairy.x;
                        y = blueFairy.y;
                    }
                    const smooth = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
                    // Wait just before the line's start, so Blue's next words are not nudged out of her way
                    let x = left - 40 * s;
                    let wgt = smooth((nowSec - st.startSec) / 1.4);
                    if (st.speakStartSec !== null) {
                        const p = Math.max(0, Math.min(1, (nowSec - st.speakStartSec) / st.speakDur));
                        x += p * Math.max(100 * s, right - left + 40 * s);
                        const out = (nowSec - st.speakStartSec - st.speakDur) / 1.2;
                        if (out >= 1) { dialogueState.approach = null; return null; }
                        if (out > 0) wgt *= 1 - smooth(out);
                    }
                    const marginX = Math.max(65, width * 0.08);
                    const marginY = Math.max(65, height * 0.10);
                    return {
                        x: Math.min(Math.max(x, marginX), width - marginX),
                        y: Math.min(Math.max(y, marginY), height - marginY),
                        w: wgt
                    };
                }

                function updateFairiesPhysics(dt, nowSec) {
                    fairies.forEach(function (f) {
                        if (!f.visible) return;

                        f.hoverTime += 0.032 * dt;
                        f.wingPhase += (f.speechSession ? 0.39 : 0.34) * dt;

                        const wander = computeWanderTarget(f, f.hoverTime);
                        let targetX = wander.x;
                        let targetY = wander.y;

                        if (f.speechSession) {
                            const session = f.speechSession;
                            const elapsed = nowSec - session.startSec;

                            if (elapsed >= session.durationSec) {
                                f.speechSession = null;
                            } else {
                                const progress = Math.max(0, Math.min(1, elapsed / session.durationSec));
                                const bellEnvelope = Math.sin(Math.PI * progress);

                                const marginX = Math.max(65, width * 0.08);
                                const marginY = Math.max(65, height * 0.10);

                                targetX = Math.min(Math.max(wander.x + bellEnvelope * session.glideBiasX, marginX), width - marginX);
                                targetY = Math.min(Math.max(wander.y + bellEnvelope * session.glideBiasY, marginY), height - marginY);
                            }
                        }

                        if (f === yellowFairy && dialogueState.approach) {
                            const ap = yellowApproachTarget(nowSec);
                            if (ap) {
                                targetX += (ap.x - targetX) * ap.w;
                                targetY += (ap.y - targetY) * ap.w;
                            }
                        }

                        f.targetX = targetX;
                        f.targetY = targetY;

                        const springK = 0.032;
                        const damping = 0.88;
                        const ax = (f.targetX - f.x) * springK * dt;
                        const ay = (f.targetY - f.y) * springK * dt;
                        const damp = Math.pow(damping, dt);   // F9: same pull and drag per second at 60 or 120 fps

                        f.vx = (f.vx + ax) * damp;
                        f.vy = (f.vy + ay) * damp;

                        f.x += f.vx * dt;
                        f.y += f.vy * dt;
                    });

                    if (blueFairy.visible && yellowFairy.visible) {
                        const dx = blueFairy.x - yellowFairy.x;
                        const dy = blueFairy.y - yellowFairy.y;
                        const dist = Math.hypot(dx, dy);
                        const minSeparation = CONFIG.minFairySeparationBase * blueFairy.scale;

                        if (dist < minSeparation && dist > 0.001) {
                            const overlap = (minSeparation - dist) / minSeparation;
                            const pushStrength = overlap * 0.42 * dt;
                            const nx = dx / dist;
                            const ny = dy / dist;

                            blueFairy.vx += nx * pushStrength;
                            blueFairy.vy += ny * pushStrength;
                            yellowFairy.vx -= nx * pushStrength;
                            yellowFairy.vy -= ny * pushStrength;
                        }
                    }

                    fairies.forEach(function (f) {
                        if (!f.visible) return;
                        const targetTilt = Math.max(-0.30, Math.min(0.30, f.vx * 0.035));
                        f.tiltAngle += (targetTilt - f.tiltAngle) * ease(0.14, dt);
                    });
                }

                function animate(nowMs) {
                    try {
                        const dt = Math.min((nowMs - lastFrameMs) / 16.67, 2.5);
                        lastFrameMs = nowMs;
                        frameDt = dt;
                        clockSec += (dt * 16.67) / 1000;

                        updateDialogueScheduler(clockSec);
                        updateFairiesPhysics(dt, clockSec);

                        drawBackground(nowMs);
                        updateAndDrawParticles();
                        drawFairy(blueFairy, nowMs);
                        drawFairy(yellowFairy, nowMs);
                        updateAndDrawWords(clockSec);
                    } catch (err) {
                        // Keep animation loop resilient across frames
                    }

                    // F6: stop completely while the app is off screen
                    if (document.hidden) { loopRunning = false; return; }
                    requestAnimationFrame(animate);
                }

                function startLoop() {
                    if (loopRunning || document.hidden) return;
                    loopRunning = true;
                    lastFrameMs = performance.now();
                    requestAnimationFrame(animate);
                }

                document.addEventListener('visibilitychange', startLoop);
                startLoop();
            }

            // Immediate + lifecycle-safe initialization
            if (document.readyState === 'complete' || document.readyState === 'interactive') {
                bootstrap();
            }
            document.addEventListener('DOMContentLoaded', bootstrap);
            window.addEventListener('load', bootstrap);
        })();
