/* TerraSales — the story under the hero's clouds (#story). One lap of one deal, drawn live:
     0.0  a live pricing call; the buyer's words appear      3.0  left alone, they break apart (signal lost)
     4.5  Buyer Truth pulls the pieces in and keeps them as tagged evidence
     8.2  the line climbs through the deal's three meetings to Revenue Context
    12.6  down to the finish: CRM Accuracy, the Salesforce update reviewed, then synced
    16.5  the camera pulls back to the whole lap; 20.4 it fades and starts again
   One continuous camera (monotone splines through its keys), so nothing cuts. A pure function of
   time: render(t). World units = frame units of the hero (a 1600 x 690 window); the page's --f maps
   them to pixels, so text stays sharp at any size. Plays only on screen and in a visible tab; Pause /
   Play button (WCAG 2.2.2); reduced motion shows the whole lap at rest. ?story=<seconds> holds a moment. */
(() => {
  'use strict';
  const section = document.querySelector('[data-story]');
  if (!section) return;
  const stage = section.querySelector('.story__stage');
  const btn = section.querySelector('.story__play');
  const mqWide = window.matchMedia('(min-width: 1181px)');
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const holdAt = (location.search.match(/[?&]story=([\d.]+)/) || [])[1];
  const links = document.querySelectorAll('[data-story-link]');

  const T = 21;
  const WIN = { w: 1600, h: 690 };
  const TONE = { coral: '255 138 102', violet: '199 146 255', blue: '61 121 255' };
  const TONE_INK = { coral: '184 70 31', violet: '138 63 209', blue: '37 89 217' };
  const SHADE = { coral: '166 62 30', violet: '112 46 168', blue: '34 76 178' };

  /* ---------- helpers ---------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const E = {
    out: (k) => 1 - Math.pow(1 - k, 3),
    in: (k) => k * k * k,
    io: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    sine: (k) => -(Math.cos(Math.PI * k) - 1) / 2,
    back: (k) => { const c1 = 1.3, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  };
  const fadeIO = (t, a, b, c, d) => (t <= a || t >= d ? 0 : t < b ? E.out(seg(t, a, b)) : t <= c ? 1 : 1 - E.io(seg(t, c, d)));
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  function monotone(keys) {   /* [[x, y], …] → a smooth f(x) through every key, without overshoot (Fritsch–Carlson) */
    const n = keys.length, xs = keys.map((k) => k[0]), ys = keys.map((k) => k[1]);
    const d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = 0; m[n - 1] = 0;
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
    }
    return (x) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0; while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], k = (x - xs[i]) / h, k2 = k * k, k3 = k2 * k;
      return (2 * k3 - 3 * k2 + 1) * ys[i] + (k3 - 2 * k2 + k) * h * m[i] + (-2 * k3 + 3 * k2) * ys[i + 1] + (k3 - k2) * h * m[i + 1];
    };
  }

  /* ---------- the world: the track, the stations, the meetings ---------- */
  const ST = [
    { key: 'coral', x: 2050, name: 'Buyer Truth', sub: 'Capture Buyer Evidence', glyph: 'capture', lit: 5.5, title: [0, 84], tIn: 6.0 },
    { key: 'violet', x: 3320, name: 'Revenue Context', sub: 'Preserve context across every meeting', glyph: 'understand', lit: 10.45, title: [0, 84], tIn: 10.7 },
    { key: 'blue', x: 4460, name: 'CRM Accuracy', sub: 'Govern CRM updates', glyph: 'act', lit: 14.05, title: [0, -158], tIn: 14.2 },
  ];
  const trackY = monotone([[-500, 420], [330, 420], [1600, 420], [2050, 420], [2400, 420], [2600, 405], [2850, 345], [3100, 272],
    [3320, 236], [3560, 268], [3820, 345], [4080, 405], [4300, 420], [4460, 420], [5400, 420]]);
  ST.forEach((s) => { s.y = trackY(s.x); });
  const DATES = [{ x: 2650, d: 'Sep 28', c: 'Intro call' }, { x: 2880, d: 'Oct 9', c: 'Discovery call' }, { x: 3100, d: 'Oct 23', c: 'Pricing & Commercial Review' }];
  const FLAG_X = 4300, LIVE = { x: 330, y: 420 };
  const RUNS = [   /* the light that runs the line after Buyer Truth */
    { a: 8.2, b: 10.45, x0: 2050, x1: 3320 },
    { a: 12.6, b: 14.05, x0: 3320, x1: 4460 },
  ];
  const headX = (t) => {
    for (const r of RUNS) if (t >= r.a && t <= r.b) return lerp(r.x0, r.x1, E.io(seg(t, r.a, r.b)));
    return null;
  };
  const litTo = (t) => (t < RUNS[0].a ? ST[0].x : t <= RUNS[0].b ? headX(t) : t < RUNS[1].a ? ST[1].x : t <= RUNS[1].b ? headX(t) : ST[2].x);
  const toneAt = (x) => {   /* coral → violet → blue along the lit line */
    const c = [[255, 138, 102], [199, 146, 255], [61, 121, 255]];
    const u = clamp((x - ST[0].x) / (ST[2].x - ST[0].x)), mid = (ST[1].x - ST[0].x) / (ST[2].x - ST[0].x);
    const [a, b, k] = u < mid ? [c[0], c[1], u / mid] : [c[1], c[2], (u - mid) / (1 - mid)];
    return [0, 1, 2].map((i) => Math.round(lerp(a[i], b[i], k))).join(' ');
  };

  /* ---------- the camera: x, y and zoom, each a smooth spline through its keys ---------- */
  const camX = monotone([[0, 760], [3.4, 840], [5.6, 2050], [8.0, 2090], [10.6, 3320], [12.3, 3350], [14.1, 4460], [16.5, 4490], [18.1, 3255], [21, 3255]]);
  const camY = monotone([[0, 408], [8.0, 408], [10.6, 336], [12.3, 336], [14.1, 410], [16.5, 410], [18.1, 352], [21, 352]]);
  const camZ = monotone([[0, 1], [16.5, 1], [18.1, 0.5], [21, 0.5]]);
  const kOf = (z) => Math.pow(z, 0.45);   /* what the camera's zoom does to a piece's own size: labels shrink less than the world */

  /* ---------- copy ---------- */
  const HEARD = [
    { t: '“I own the budget.”', who: 'Sarah Lee · CFO', x: 470, y: 236, w: 250, at: 0.5 },
    { t: '“We’re also looking at Gong,<br>mainly for call recording.”', who: 'James Reed · VP Operations', x: 640, y: 548, w: 360, at: 1.3 },
    { t: '“Let’s get a proposal<br>in front of us by Friday.”', who: 'Sarah Lee · CFO', x: 1030, y: 214, w: 300, at: 2.1 },
  ];
  const WIPE = (i) => [3.0 + i * 0.2, 3.95 + i * 0.2];
  const CAUGHT = [
    { t: '“I own the budget.”', tag: 'Economic buyer', at: '12:48', x: 1420, y: 214, right: false, in: 5.75 },
    { t: '“We’re also looking at Gong,<br>mainly for call recording.”', tag: 'Competition', at: '22:05', x: 2690, y: 214, right: true, in: 6.05 },
    { t: '“Let’s get a proposal<br>in front of us by Friday.”', tag: 'Next step', at: '31:12', x: 2690, y: 520, right: true, in: 6.35 },
  ];
  const HUD = [
    { lead: 'Lap 01', main: 'Live buyer call', tone: 'coral', a: 0.2, b: 0.6, c: 2.75, d: 3.05 },
    { lead: 'Lap 01', main: 'Signal lost', tone: 'coral', a: 3.05, b: 3.35, c: 5.05, d: 5.35 },
    { lead: '', main: 'Sector 1', tone: 'coral', a: 5.4, b: 5.7, c: 8.15, d: 8.45 },
    { lead: '', main: 'Sector 2', tone: 'violet', a: 8.5, b: 8.8, c: 12.3, d: 12.6 },
    { lead: '', main: 'Sector 3', tone: 'blue', a: 12.65, b: 12.95, c: 16.35, d: 16.65 },
    { lead: 'Lap 01', main: 'Complete', tone: 'blue', a: 16.75, b: 17.05, c: 20.2, d: 20.6 },
  ];
  const GLYPHS = {
    capture: [['M9 18H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-3l-3 3z', 'ln'], ['M8.25 10v2M10.75 8.5v5M13.25 9.25v3.5M15.75 10v2', 'ac']],
    understand: [['M9 18a6 6 0 0 1 6-6a6 6 0 0 1-6-6a6 6 0 0 1-6 6a6 6 0 0 1 6 6z', 'ln'], ['M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2-2a2 2 0 0 1-2-2a2 2 0 0 1-2 2zM16 6a2 2 0 0 1 2 2a2 2 0 0 1 2-2a2 2 0 0 1-2-2a2 2 0 0 1-2 2z', 'ac']],
    act: [['M6.66 18.5C4.08 18.5 2 16.49 2 14.02c0-2.48 2.08-4.49 4.66-4.49.39-1.76 1.79-3.2 3.67-3.77 1.88-.57 3.96-.19 5.45 1 1.49 1.19 2.16 3.01 1.77 4.77h.99c1.91 0 3.46 1.56 3.46 3.49S20.45 18.5 18.54 18.5Z', 'ln'], ['M9.5 14l2 2 3.5-3.5', 'ac']],
  };

  /* ---------- build ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const world = document.createElement('div');
  world.className = 'story__world';
  world.setAttribute('aria-hidden', 'true');
  const bg = document.createElement('div');
  bg.className = 'story__bg';
  world.appendChild(bg);
  stage.appendChild(world);
  const el = (cls, html, parent) => { const e = document.createElement('div'); e.className = 'a ' + cls; if (html) e.innerHTML = html; (parent || world).appendChild(e); return e; };

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'story__svg');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.innerHTML = '<defs><linearGradient id="sy-lit" gradientUnits="userSpaceOnUse" x1="' + ST[0].x + '" y1="0" x2="' + ST[2].x + '" y2="0">' +
    '<stop offset="0" stop-color="rgb(255 138 102)"/><stop offset="' + ((ST[1].x - ST[0].x) / (ST[2].x - ST[0].x)).toFixed(3) + '" stop-color="rgb(199 146 255)"/><stop offset="1" stop-color="rgb(61 121 255)"/></linearGradient></defs>' +
    '<path class="sy-road" fill="none" stroke="rgba(19,22,26,.16)" stroke-linecap="round"/>' +
    '<path class="sy-lit-glow" fill="none" stroke="url(#sy-lit)" stroke-linecap="round" opacity=".18"/>' +
    '<path class="sy-lit" fill="none" stroke="url(#sy-lit)" stroke-linecap="round"/>';
  world.appendChild(svg);
  const road = svg.querySelector('.sy-road'), lit = svg.querySelector('.sy-lit'), litGlow = svg.querySelector('.sy-lit-glow');
  /* the track as a polyline in world units, with its running length (for the lit stroke) */
  const PTS = [], LEN = [];
  for (let x = -500; x <= 5400; x += 10) PTS.push([x, trackY(x)]);
  PTS.forEach((p, i) => { LEN.push(i ? LEN[i - 1] + Math.hypot(p[0] - PTS[i - 1][0], p[1] - PTS[i - 1][1]) : 0); });
  const lenAt = (x) => { const i = clamp(Math.floor((x + 500) / 10), 0, PTS.length - 2), k = clamp((x - PTS[i][0]) / 10); return lerp(LEN[i], LEN[i + 1], k); };
  const dPath = 'M' + PTS.map((p) => p[0] + ' ' + p[1].toFixed(2)).join('L');
  road.setAttribute('d', dPath); lit.setAttribute('d', dPath); litGlow.setAttribute('d', dPath);

  const live = el('sy-live', '<span class="sy-live__dot"></span><span>Live</span><span class="sy-live__meta">Pricing &amp; Commercial Review</span><span class="sy-live__wave">' + '<i></i>'.repeat(5) + '</span>');
  const liveDot = live.querySelector('.sy-live__dot'), waves = [].slice.call(live.querySelectorAll('.sy-live__wave i'));
  const heard = HEARD.map((q) => el('sy-q sy-q--heard', '<p class="sy-q__t">' + q.t + '</p><span class="sy-q__who">' + q.who + '</span>'));
  const caught = CAUGHT.map((q) => el('sy-q' + (q.right ? ' sy-q--r' : ''), '<p class="sy-q__t">' + q.t + '</p><span class="sy-chip"><i></i>' + q.tag + '<b>' + q.at + '</b></span>'));
  const dates = DATES.map((d) => { const e = el('sy-dt', '<span class="sy-dt__dot"></span><span class="sy-dt__l">' + d.d + '<em>' + d.c + '</em></span>'); d.y = trackY(d.x); return e; });
  const flag = el('sy-flag', '<i></i>'.repeat(12));
  const glyph = (g, liveG) => '<svg class="' + (liveG ? 'g-live' : 'g-ghost') + '" viewBox="0 0 24 24">' + GLYPHS[g].map((p) => '<path d="' + p[0] + '"' + (liveG ? ' class="' + p[1] + '" pathLength="1"' : '') + '/>').join('') + '</svg>';
  const sts = ST.map((s) => {
    const e = el('sy-st', '<span class="sy-st__halo"></span><span class="sy-st__disc"><span class="sy-st__ring"></span><span class="sy-st__pulse"></span><span class="sy-st__glyph">' + glyph(s.glyph, false) + glyph(s.glyph, true) + '</span></span>');
    e.style.setProperty('--tone', TONE[s.key]); e.style.setProperty('--tone-ink', TONE_INK[s.key]); e.style.setProperty('--shade', SHADE[s.key]);
    const ct = el('sy-ct', '<p class="sy-ct__t">' + s.name + '</p><p class="sy-ct__s"><i></i>' + s.sub + '</p>');
    ct.style.setProperty('--tone', TONE[s.key]);
    return { e, ct, halo: e.querySelector('.sy-st__halo'), ring: e.querySelector('.sy-st__ring'), pulse: e.querySelector('.sy-st__pulse'), paths: [].slice.call(e.querySelectorAll('.g-live path')) };
  });
  const hang = el('sy-hang');
  const pod = el('sy-pod', '<span class="sy-pod__ico"><img src="img/ic-salesforce.svg" alt=""></span><span class="sy-pod__tt"><span class="sy-pod__main">Stage → Proposal</span>' +
    '<span class="sy-pod__meta"><span class="sy-pod__todo">Ready for review</span><span class="sy-pod__done">Reviewed · Synced to Salesforce</span></span></span>' +
    '<span class="sy-pod__check"><span class="sy-pod__fill"></span><span class="sy-pod__tick"></span></span>');
  const podTodo = pod.querySelector('.sy-pod__todo'), podDone = pod.querySelector('.sy-pod__done'), podFill = pod.querySelector('.sy-pod__fill'), podTick = pod.querySelector('.sy-pod__tick');
  const head = el('sy-head', '<i></i>');
  const huds = HUD.map((h) => { const e = el('sy-hud', '<i class="sy-hud__mark"></i>' + (h.lead ? '<span class="sy-hud__lead">' + h.lead + '</span>' : '') + '<span class="sy-hud__main">' + h.main + '</span>'); e.style.setProperty('--tone', TONE[h.tone]); return e; });

  /* the pieces of the words that get lost, then pulled back into Buyer Truth */
  const FRAGS = (() => {
    const R = rng(20261201), out = [];
    for (let i = 0; i < 27; i++) {
      const qi = i % 3, q = HEARD[qi], w = WIPE(qi), u = R();
      const two = q.t.indexOf('<br>') > 0 && R() < 0.5;
      out.push({
        ts: lerp(w[0], w[1], 0.1 + 0.8 * u), ox: q.x + u * q.w, oy: q.y + 22 + (two ? 38 : 0) + (R() - 0.5) * 14,
        vx: 40 + R() * 90, vy: (R() - 0.6) * 60, tone: R() < 0.4, rot: (R() - 0.5) * 60,
        back: 4.45 + (i % 9) / 9 * 0.55 + R() * 0.15, dur: 0.75 + R() * 0.3,
      });
    }
    return out;
  })();
  const frags = FRAGS.map((f) => el('sy-frag' + (f.tone ? ' is-tone' : '')));
  const fragPos = (f, t) => { const dt = Math.max(0, t - f.ts), k = (1 - Math.exp(-1.6 * dt)) / 1.6; return [f.ox + f.vx * k, f.oy + f.vy * k]; };

  /* ---------- render(t): the frame at story time t ---------- */
  let F = 1;   /* pixels per frame unit */
  let cam = { x: 0, y: 0, z: 1, k: 1 };
  const cache = new WeakMap();
  const put = (e, x, y, s, o, extra) => {   /* place a piece at world (x, y), own scale s, opacity o */
    const sx = ((x - cam.x) * cam.z + WIN.w / 2) * F, sy = ((y - cam.y) * cam.z + WIN.h / 2) * F;
    const tr = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)' + (s !== 1 ? ' scale(' + s.toFixed(4) + ')' : '') + (extra || '');
    const op = o >= 0.999 ? '1' : o <= 0.001 ? '0' : o.toFixed(3);
    const c = cache.get(e) || {};
    if (c.tr !== tr) { e.style.transform = tr; c.tr = tr; }
    if (c.op !== op) { e.style.opacity = op; e.style.visibility = op === '0' ? 'hidden' : 'visible'; c.op = op; }
    cache.set(e, c);
  };
  const putScreen = (e, o) => { const op = o >= 0.999 ? '1' : o <= 0.001 ? '0' : o.toFixed(3); if (e.style.opacity !== op) { e.style.opacity = op; e.style.visibility = op === '0' ? 'hidden' : 'visible'; } };

  function render(t) {
    t = ((t % T) + T) % T;
    cam = { x: camX(t), y: camY(t), z: camZ(t) };
    cam.k = kOf(cam.z);
    const k = cam.k;
    world.style.opacity = String(Math.min(seg(t, 0, 0.5), 1 - seg(t, 20.4, 21)).toFixed(3));
    /* the paper behind drifts at half the pace (depth); the grid scales a little with the pull-back */
    const gs = 0.5 + 0.5 * cam.z;
    bg.style.backgroundSize = [240, 60, 60].map((u) => (u * gs * F).toFixed(1) + 'px ' + (u * gs * F).toFixed(1) + 'px').join(',');
    const bx = (-(cam.x * 0.5) * gs * F) % (240 * gs * F), by = (-(cam.y * 0.5) * gs * F) % (240 * gs * F);
    bg.style.backgroundPosition = [0, 1, 2].map(() => bx.toFixed(1) + 'px ' + by.toFixed(1) + 'px').join(',');

    /* the line: the road, and the light it has collected since Buyer Truth */
    const vbW = WIN.w / cam.z, vbH = WIN.h / cam.z;
    svg.setAttribute('viewBox', (cam.x - vbW / 2).toFixed(1) + ' ' + (cam.y - vbH / 2).toFixed(1) + ' ' + vbW.toFixed(1) + ' ' + vbH.toFixed(1));
    const sw = (u) => (u * k / cam.z).toFixed(2);
    road.setAttribute('stroke-width', sw(2));
    lit.setAttribute('stroke-width', sw(3));
    litGlow.setAttribute('stroke-width', sw(11));
    const lit0 = lenAt(ST[0].x), lit1 = lenAt(litTo(t));
    const litOn = t >= RUNS[0].a ? 1 : 0;
    const dash = litOn && lit1 > lit0 + 0.5 ? '0 ' + lit0.toFixed(1) + ' ' + (lit1 - lit0).toFixed(1) + ' 100000' : '0 100000';
    lit.setAttribute('stroke-dasharray', dash); litGlow.setAttribute('stroke-dasharray', dash);

    /* the live call */
    const liveOn = fadeIO(t, 0.05, 0.4, 4.2, 4.8);
    put(live, LIVE.x - 40, LIVE.y, k, liveOn, ' translateY(-50%)');
    const talking = t > 0.3 && t < 3.0;
    waves.forEach((w, i) => { const a = talking ? 0.35 + 0.65 * Math.abs(Math.sin(t * (5.2 + i * 1.3) + i * 1.7)) : 0.18; w.style.transform = 'scaleY(' + a.toFixed(3) + ')'; });
    const pulseK = talking ? (t * 1.1) % 1 : 0;
    liveDot.style.setProperty('--ring', talking ? (1 - pulseK).toFixed(3) : '0');
    liveDot.style.setProperty('--ring-s', (1 + pulseK * 1.2).toFixed(3));
    liveDot.style.background = talking ? '#E5484D' : 'rgba(19,22,26,.3)';

    /* what the buyer said: heard, then wiped away left to right */
    HEARD.forEach((q, i) => {
      const a = E.out(seg(t, q.at, q.at + 0.6)), w = WIPE(i);
      const wipe = seg(t, w[0], w[1]);
      heard[i].style.setProperty('--wipe', (wipe * 112).toFixed(1) + '%');
      put(heard[i], q.x, q.y + (1 - a) * 14, k, t < w[1] + 0.05 ? a : 0);
    });
    FRAGS.forEach((f, i) => {
      if (t < f.ts || t > f.back + f.dur + 0.05) { put(frags[i], f.ox, f.oy, k, 0); return; }
      const p = fragPos(f, Math.min(t, f.back)), u = E.in(seg(t, f.back, f.back + f.dur));
      const x = lerp(p[0], ST[0].x, u), y = lerp(p[1], ST[0].y, u) - Math.sin(u * Math.PI) * 60;
      const o = Math.min(seg(t, f.ts, f.ts + 0.15), 1 - seg(t, f.back + f.dur * 0.75, f.back + f.dur));
      put(frags[i], x, y, k, o, ' rotate(' + (f.rot * (1 - u)).toFixed(1) + 'deg) translate(-50%, -50%)');
    });

    /* stations */
    const z0 = seg(t, 16.5, 18.1);   /* how far the pull-back to the whole lap is */
    ST.forEach((s, i) => {
      const L = sts[i], on = seg(t, s.lit, s.lit + 0.5), fade = 1 - seg(t, 20.35, 21);
      put(L.e, s.x, s.y, k, 1);
      L.ring.style.opacity = (on * fade).toFixed(3);
      L.halo.style.opacity = (on * (0.7 + 0.3 * Math.sin(t * 1.6 + i)) * fade).toFixed(3);
      const pk = seg(t, s.lit, s.lit + 1.0);
      L.pulse.style.opacity = (pk > 0 && pk < 1 ? 0.9 * (1 - pk) : 0).toFixed(3);
      L.pulse.style.transform = 'scale(' + (1 + pk * 1.1).toFixed(3) + ')';
      const draw = E.out(seg(t, s.lit, s.lit + 0.7)) * fade;
      L.paths.forEach((p) => { p.style.strokeDashoffset = (1 - draw).toFixed(3); });
      const away = [[8.5, 9.3], [12.8, 13.5], null][i];
      const tIn = Math.max(E.out(seg(t, s.tIn, s.tIn + 0.6)) * (away ? 1 - seg(t, away[0], away[1]) : 1), E.out(seg(t, 16.9, 17.7))), tOut = 1 - seg(t, 20.35, 21);
      put(L.ct, s.x, s.y, k, tIn * tOut, ' translate(' + (s.title[0] * F).toFixed(1) + 'px,' + ((s.title[1] + (1 - tIn) * 10) * F).toFixed(1) + 'px) translateX(-50%)');
    });

    /* the words, kept: tagged around Buyer Truth */
    CAUGHT.forEach((q, i) => {
      const a = E.out(seg(t, q.in, q.in + 0.6)), o = a * (1 - seg(t, 8.25 + i * 0.08, 8.95 + i * 0.08));
      const dx = (1 - a) * (q.right ? -24 : 24);
      put(caught[i], q.x + dx, q.y, k, o, q.right ? ' translateX(-100%)' : '');
    });

    /* the meetings, lit as the light passes them */
    DATES.forEach((d, i) => {
      const hx = litTo(t), on = t >= RUNS[0].a && hx >= d.x ? E.out(seg(t, timeAt(d.x), timeAt(d.x) + 0.45)) : 0;
      put(dates[i], d.x, d.y, k, on * (1 - seg(t, 16.4, 17.1)));
    });
    put(flag, FLAG_X, trackY(FLAG_X), k, (1 - seg(t, 20.35, 21)), ' translate(-50%, -62%)');

    /* the light's head while it runs */
    const hx = headX(t);
    if (hx !== null) { head.style.setProperty('--tone', toneAt(hx)); put(head, hx, trackY(hx), k, 1); } else put(head, 0, 0, 1, 0);

    /* the Salesforce update under CRM Accuracy */
    const S3 = ST[2], hA = E.out(seg(t, 14.3, 14.7)), pA = E.out(seg(t, 14.55, 15.0)), out = 1 - seg(t, 20.35, 21);
    put(hang, S3.x, S3.y, k, hA * out, ' translateY(' + (42 * F).toFixed(1) + 'px) scaleY(' + hA.toFixed(3) + ')');
    hang.style.height = (62 * F).toFixed(1) + 'px';
    put(pod, S3.x, S3.y, k, pA * out, ' translate(-50%, ' + ((104 - (1 - pA) * 12) * F).toFixed(1) + 'px)');
    const done = seg(t, 15.7, 16.0);
    podFill.style.transform = 'scale(' + E.back(seg(t, 15.55, 15.9)).toFixed(3) + ')';
    podTick.style.opacity = seg(t, 15.75, 15.95).toFixed(3);
    podTodo.style.opacity = (1 - done).toFixed(3); podDone.style.opacity = done.toFixed(3);

    /* the telemetry line, fixed in the frame */
    HUD.forEach((h, i) => putScreen(huds[i], fadeIO(t, h.a, h.b, h.c, h.d)));
    void z0;
  }
  /* when the light reaches x (inverse of headX on the first run) */
  function timeAt(x) {
    const r = RUNS[0];
    let lo = r.a, hi = r.b;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (lerp(r.x0, r.x1, E.io(seg(m, r.a, r.b))) < x) lo = m; else hi = m; }
    return lo;
  }
  huds.forEach((e) => { e.style.transform = 'none'; });

  /* ---------- play ---------- */
  let t0 = 0, now = 0, raf = 0, paused = false, onScreen = false, started = false, review = false;
  const measure = () => { F = stage.clientWidth / WIN.w || 1; };
  const still = () => mqReduce.matches || holdAt !== undefined;
  function frame(ms) {
    raf = 0;
    if (!started) { started = true; t0 = ms - now * 1000; }
    now = (ms - t0) / 1000;
    render(now);
    if (running()) raf = requestAnimationFrame(frame);
  }
  const running = () => mqWide.matches && onScreen && !paused && !review && !document.hidden && !still();
  function sync() {
    measure();
    section.classList.toggle('is-still', still());
    if (still()) { if (raf) cancelAnimationFrame(raf); raf = 0; render(holdAt !== undefined ? parseFloat(holdAt) : 19.2); return; }
    if (running()) { if (!raf) { started = false; raf = requestAnimationFrame(frame); } }
    else { if (raf) cancelAnimationFrame(raf); raf = 0; render(now); }
  }
  if (btn) btn.addEventListener('click', () => {
    paused = !paused;
    btn.classList.toggle('is-paused', paused);
    btn.setAttribute('aria-label', paused ? 'Play the animation' : 'Pause the animation');
    sync();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; sync(); }, { threshold: 0.45 }).observe(stage);
  } else onScreen = true;
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('resize', () => { measure(); render(now); });
  const onMq = () => {
    links.forEach((l) => l.setAttribute('href', mqWide.matches ? '#story' : '#gap'));
    sync();
  };
  [mqWide, mqReduce].forEach((mq) => mq.addEventListener ? mq.addEventListener('change', onMq) : mq.addListener(onMq));
  onMq();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => render(now));
  window.TerraStory = { render: (t) => { review = true; if (raf) cancelAnimationFrame(raf); raf = 0; now = t; render(t); }, T };   /* review: hold a moment */
})();
