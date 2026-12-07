/* TerraSales — the story under the hero's clouds (#story). One lap of one deal, drawn live:
     a web meeting (Pricing & Commercial Review); the buyer's words appear, then the call ends and,
       left alone, they break apart (signal lost)
     Buyer Truth pulls the pieces in and keeps them as tagged evidence
     the line climbs through the deal's three meetings to Revenue Context
     down to the finish: CRM Accuracy, the Salesforce update reviewed, then synced
     the camera pulls back to the whole lap and holds there: all three stations at once.
   It plays once, only when the whole frame is on screen, then holds the last frame with a Replay
   button. The choreography is written in story time τ; a smooth, monotone warp maps the clock onto
   it, so the reading moments get more time than the moves. One continuous camera (monotone splines
   through its keys), so nothing cuts. A pure function of time: render(t). World units = frame units
   of the hero (a 1600 x 690 window); the page's --f maps them to pixels, so text stays sharp at any
   size. Pause / Play / Replay button (WCAG 2.2.2); reduced motion shows the last frame at rest.
   ?story=<seconds> holds a moment. */
(() => {
  'use strict';
  const section = document.querySelector('[data-story]');
  if (!section) return;
  const stage = section.querySelector('.story__stage');
  const btn = section.querySelector('.story__play');
  const nav = document.getElementById('nav');
  const mqWide = window.matchMedia('(min-width: 1181px)');
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const holdAt = (location.search.match(/[?&]story=([\d.]+)/) || [])[1];
  const links = document.querySelectorAll('[data-story-link]');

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

  /* ---------- the clock: seconds → story time τ ----------
     The words of the call get the most time, then Buyer Truth and the two stations; the runs and the
     pull-back are the quickest. The lap ends when the pull-back does, within 20 seconds.
     The key before zero keeps the start moving. */
  const WARP = monotone([[-2, -1], [0, 0], [5.1, 3.0], [7.0, 5.35], [10.4, 8.2], [12.4, 10.45], [14.7, 12.6], [16.0, 14.05], [18.6, 16.5], [20.0, 18.1]]);
  const END = 20.0;   /* the last frame (in seconds): the whole lap, all three stations, held */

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
  const FLAG_X = 4300, MEET = { x: 150, y: 420 };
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

  /* ---------- the camera: x, y and zoom, each a smooth spline through its keys (story time) ---------- */
  const camX = monotone([[0, 760], [3.4, 840], [5.6, 2050], [8.0, 2090], [10.6, 3320], [12.3, 3350], [14.1, 4460], [16.5, 4490], [18.1, 3255], [21, 3255]]);
  const camY = monotone([[0, 408], [8.0, 408], [10.6, 336], [12.3, 336], [14.1, 410], [16.5, 410], [18.1, 352], [21, 352]]);
  const camZ = monotone([[0, 1], [16.5, 1], [18.1, 0.5], [21, 0.5]]);
  const kOf = (z) => Math.pow(z, 0.45);   /* what the camera's zoom does to a piece's own size: labels shrink less than the world */

  /* ---------- copy ---------- */
  const PEOPLE = [   /* the web meeting's tiles */
    { ini: 'SL', name: 'Sarah Lee', bg: '#FFE2D6', ink: '#A8401B' },
    { ini: 'JR', name: 'James Reed', bg: '#E3ECFF', ink: '#2559D9' },
    { ini: 'You', name: 'You', bg: '#ECEEF1', ink: '#4A5160' },
  ];
  const HEARD = [
    { t: '“I own the budget.”', who: 'Sarah Lee · CFO', x: 610, y: 213, w: 260, at: 0.5, tile: 0, talk: [0.35, 1.25] },
    { t: '“Security has to sign off<br>before we connect Salesforce.”', who: 'James Reed · VP Operations', x: 640, y: 505, w: 420, at: 1.3, tile: 1, talk: [1.25, 2.05] },
    { t: '“Let’s get a proposal<br>in front of us by Friday.”', who: 'Sarah Lee · CFO', x: 1070, y: 213, w: 330, at: 2.1, tile: 0, talk: [2.05, 2.95] },
  ];
  const CALL_ENDS = 2.95;
  const CLOCK = monotone([[0, 760], [0.5, 768], [1.3, 1120], [2.1, 1872], [CALL_ENDS, 2530]]);   /* the meeting's own timer, in seconds: it ends at 42:10, the length of the call */
  const WIPE = (i) => [3.0 + i * 0.2, 3.95 + i * 0.2];
  const CAUGHT = [
    { t: '“I own the budget.”', tag: 'Economic Buyer', tone: 'pos', at: '12:48', x: 1420, y: 214, right: false, in: 5.75 },
    { t: '“Security has to sign off<br>before we connect Salesforce.”', tag: 'Decision Process', tone: 'neu', at: '18:40', x: 2690, y: 214, right: true, in: 6.05 },
    { t: '“Let’s get a proposal<br>in front of us by Friday.”', tag: 'Commitment', tone: 'pos', at: '31:12', x: 2690, y: 520, right: true, in: 6.35 },
  ];
  const CUP = '<svg class="sy-hud__cup" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2.5h6v3.6a3 3 0 0 1-6 0V2.5ZM5 3.6H3.6a1.7 1.7 0 0 0 0 3.4h1.6M11 3.6h1.4a1.7 1.7 0 0 1 0 3.4h-1.6M8 9.1v3M5.6 13.5h4.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const HUD = [
    { lead: 'Lap 01', main: 'Live web meeting', tone: 'coral', a: -1, b: 0, c: 2.75, d: 3.05 },
    { lead: 'Lap 01', main: 'Signal lost', tone: 'coral', a: 3.05, b: 3.35, c: 5.05, d: 5.35 },
    { lead: '', main: 'Sector 1', tone: 'coral', a: 5.4, b: 5.7, c: 8.15, d: 8.45 },
    { lead: '', main: 'Sector 2', tone: 'violet', a: 8.5, b: 8.8, c: 12.3, d: 12.6 },
    { lead: '', main: 'Sector 3', tone: 'blue', a: 12.65, b: 12.95, c: 16.35, d: 16.65 },
    { lead: 'Lap 01', main: 'Complete', tone: 'blue', a: 16.75, b: 17.05, c: 99, d: 100, cup: true },
  ];
  const GLYPHS = {   /* filled, as in the hero's stations: a line detail is cut out of the shape until its station lights */
    capture: [['shape', 'M9 18H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-3l-3 3z'], ['cut', 'M8.25 10v2M10.75 8.5v5M13.25 9.25v3.5M15.75 10v2']],
    understand: [['solid', 'M14.06 8.94 8.94 14.06 1.75 12 9.72 9.72 12 1.75Z'], ['tone', 'M22.25 12 14.28 14.28 12 22.25 9.95 15.06 15.06 9.94Z']],   /* the TerraSales AI mark as in the app, solid at its own outline: two halves split on the diagonal */
    act: [['shape', 'M6.66 18.5C4.08 18.5 2 16.49 2 14.02c0-2.48 2.08-4.49 4.66-4.49.39-1.76 1.79-3.2 3.67-3.77 1.88-.57 3.96-.19 5.45 1 1.49 1.19 2.16 3.01 1.77 4.77h.99c1.91 0 3.46 1.56 3.46 3.49S20.45 18.5 18.54 18.5Z'], ['cut', 'M9.5 12.5l2 2 3.5-3.5']],
  };
  const CTL = [   /* the meeting's controls: microphone, camera, screen, leave */
    '<path d="M8 2.2a2 2 0 0 0-2 2v3.6a2 2 0 0 0 4 0V4.2a2 2 0 0 0-2-2ZM4.4 7.6a3.6 3.6 0 0 0 7.2 0M8 11.2v2.4"/>',
    '<path d="M2.6 4.8h6.6a1.2 1.2 0 0 1 1.2 1.2v4a1.2 1.2 0 0 1-1.2 1.2H2.6A1.2 1.2 0 0 1 1.4 10V6a1.2 1.2 0 0 1 1.2-1.2ZM10.4 7.1l3.4-1.8v5.4l-3.4-1.8"/>',
    '<path d="M2.4 3.4h11.2v7.4H2.4ZM6 13.6h4M8 10.8v2.8"/>',
    '<path d="M2.2 9.4c3.3-2.6 8.3-2.6 11.6 0l-.9 1.8-2.6-.6-.3-1.6a7 7 0 0 0-4 0l-.3 1.6-2.6.6Z"/>',
  ];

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

  /* the web meeting the lap starts from */
  const meet = el('sy-meet',
    '<div class="sy-meet__bar"><span class="sy-meet__apps"><img class="is-meet" src="img/logos/google-meet.svg" alt=""><img class="is-teams" src="img/logos/microsoft-teams.svg" alt=""></span>' +
    '<span class="sy-meet__title">Pricing &amp; Commercial Review</span>' +
    '<span class="sy-meet__rec"><i></i><span class="sy-meet__on">Rec</span><span class="sy-meet__off">Ended</span><b>12:40</b></span></div>' +
    '<div class="sy-meet__grid">' + PEOPLE.map((p) => '<span class="sy-meet__tile"><span class="sy-meet__av" style="--av:' + p.bg + ';--av-ink:' + p.ink + '">' + p.ini + '</span>' +
      '<span class="sy-meet__name">' + p.name + '<span class="sy-meet__wave"><i></i><i></i><i></i></span></span></span>').join('') + '</div>' +
    '<div class="sy-meet__ctl">' + CTL.map((d, i) => '<i' + (i === 3 ? ' class="sy-meet__end"' : '') + '><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg></i>').join('') + '</div>');
  const tiles = [].slice.call(meet.querySelectorAll('.sy-meet__tile'));
  const waves = tiles.map((tl) => [].slice.call(tl.querySelectorAll('.sy-meet__wave i')));
  const clock = meet.querySelector('.sy-meet__rec b');
  let clockS = -1;

  const heard = HEARD.map((q) => el('sy-q sy-q--heard', '<p class="sy-q__t">' + q.t + '</p><span class="sy-q__who">' + q.who + '</span>'));
  const caught = CAUGHT.map((q) => el('sy-q' + (q.right ? ' sy-q--r' : ''), '<p class="sy-q__t">' + q.t + '</p><span class="sy-chip"><i' + (q.tone ? ' class="is-' + q.tone + '"' : '') + '></i>' + q.tag + '<b>' + q.at + '</b></span>'));
  const dates = DATES.map((d) => { const e = el('sy-dt', '<span class="sy-dt__dot"></span><span class="sy-dt__l">' + d.d + '<em>' + d.c + '</em></span>'); d.y = trackY(d.x); return e; });
  const flag = el('sy-flag', '<span class="sy-flag__l">Finish</span><span class="sy-flag__g">' + '<i></i>'.repeat(24) + '</span>');
  const flagL = flag.querySelector('.sy-flag__l');
  const glyph = (g, liveG) => {
    const cuts = GLYPHS[g].filter((p) => p[0] === 'cut').map((p) => '<path d="' + p[1] + '"/>').join('');
    const id = !liveG && cuts ? 'sy-cut-' + g : '';
    const defs = id ? '<defs><mask id="' + id + '" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><g fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + cuts + '</g></mask></defs>' : '';
    const parts = GLYPHS[g].filter((p) => liveG || p[0] !== 'cut').map((p) => '<path class="' + p[0] + '" d="' + p[1] + '"' + (id && p[0] === 'shape' ? ' mask="url(#' + id + ')"' : '') + (liveG && p[0] === 'cut' ? ' pathLength="1"' : '') + '/>');
    return '<svg class="' + (liveG ? 'g-live' : 'g-ghost') + '" viewBox="0 0 24 24">' + defs + parts.join('') + '</svg>';
  };
  const sts = ST.map((s) => {
    const e = el('sy-st', '<span class="sy-st__halo"></span><span class="sy-st__disc"><span class="sy-st__ring"></span><span class="sy-st__pulse"></span><span class="sy-st__glyph">' + glyph(s.glyph, false) + glyph(s.glyph, true) + '</span></span>');
    e.style.setProperty('--tone', TONE[s.key]); e.style.setProperty('--tone-ink', TONE_INK[s.key]); e.style.setProperty('--shade', SHADE[s.key]);
    const ct = el('sy-ct', '<p class="sy-ct__t">' + s.name + '</p><p class="sy-ct__s"><i></i>' + s.sub + '</p>');
    ct.style.setProperty('--tone', TONE[s.key]);
    return { e, ct, halo: e.querySelector('.sy-st__halo'), ring: e.querySelector('.sy-st__ring'), pulse: e.querySelector('.sy-st__pulse'), fills: [].slice.call(e.querySelectorAll('.g-live .shape, .g-live .solid, .g-live .tone')), cuts: [].slice.call(e.querySelectorAll('.g-live .cut')) };
  });
  const hang = el('sy-hang');
  const pod = el('sy-pod', '<span class="sy-pod__ico"><img src="img/ic-salesforce.svg" alt=""></span><span class="sy-pod__tt"><span class="sy-pod__main">Stage → Proposal</span>' +
    '<span class="sy-pod__meta"><span class="sy-pod__todo">Ready for review</span><span class="sy-pod__done">Reviewed · Synced to Salesforce</span></span></span>' +
    '<span class="sy-pod__check"><span class="sy-pod__fill"></span><span class="sy-pod__tick"></span></span>');
  const podTodo = pod.querySelector('.sy-pod__todo'), podDone = pod.querySelector('.sy-pod__done'), podFill = pod.querySelector('.sy-pod__fill'), podTick = pod.querySelector('.sy-pod__tick');
  const head = el('sy-head', '<i></i>');
  const huds = HUD.map((h) => { const e = el('sy-hud', '<i class="sy-hud__mark"></i>' + (h.lead ? '<span class="sy-hud__lead">' + h.lead + '</span>' : '') + '<span class="sy-hud__main">' + h.main + '</span>' + (h.cup ? CUP : '')); e.style.setProperty('--tone', TONE[h.tone]); return e; });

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

  /* ---------- render(s): the frame at s seconds into the film ---------- */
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
  let veil = 1;   /* the whole frame's opacity: dips only for a replay */

  function render(s) {
    s = clamp(s, 0, END);
    const t = WARP(s);   /* story time */
    cam = { x: camX(t), y: camY(t), z: camZ(t) };
    cam.k = kOf(cam.z);
    const k = cam.k;
    world.style.opacity = veil >= 0.999 ? '1' : veil.toFixed(3);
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

    /* the web meeting: whoever speaks lights up their tile; the timer runs until the call ends */
    put(meet, MEET.x, MEET.y, k, fadeIO(t, -1, 0, 4.2, 4.8), ' translateY(-50%)');
    const talk = HEARD.findIndex((q) => t >= q.talk[0] && t < q.talk[1]);
    tiles.forEach((tl, i) => { const on = talk >= 0 && HEARD[talk].tile === i; if (tl.classList.contains('is-talking') !== on) tl.classList.toggle('is-talking', on); });
    if (talk >= 0) waves[HEARD[talk].tile].forEach((w, i) => { w.style.transform = 'scaleY(' + (0.35 + 0.65 * Math.abs(Math.sin(s * (5.2 + i * 1.3) + i * 1.7))).toFixed(3) + ')'; });
    const ended = t >= CALL_ENDS;
    if (meet.classList.contains('is-ended') !== ended) meet.classList.toggle('is-ended', ended);
    const cs = Math.round(CLOCK(t));
    if (cs !== clockS) { clockS = cs; clock.textContent = Math.floor(cs / 60) + ':' + String(cs % 60).padStart(2, '0'); }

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
    ST.forEach((st, i) => {
      const L = sts[i], on = seg(t, st.lit, st.lit + 0.5);
      put(L.e, st.x, st.y, k, 1);
      L.ring.style.opacity = on.toFixed(3);
      L.halo.style.opacity = (on * (0.7 + 0.3 * Math.sin(t * 1.6 + i))).toFixed(3);
      const pk = seg(t, st.lit, st.lit + 1.0);
      L.pulse.style.opacity = (pk > 0 && pk < 1 ? 0.9 * (1 - pk) : 0).toFixed(3);
      L.pulse.style.transform = 'scale(' + (1 + pk * 1.1).toFixed(3) + ')';
      const draw = E.out(seg(t, st.lit, st.lit + 0.7));
      L.fills.forEach((p) => { p.style.opacity = draw.toFixed(3); });
      L.cuts.forEach((p) => { p.style.strokeDashoffset = (1 - draw).toFixed(3); });
      const away = [[8.5, 9.3], [12.8, 13.5], null][i];
      const tIn = Math.max(E.out(seg(t, st.tIn, st.tIn + 0.6)) * (away ? 1 - seg(t, away[0], away[1]) : 1), E.out(seg(t, 16.9, 17.7)));
      put(L.ct, st.x, st.y, k, tIn, ' translate(' + (st.title[0] * F).toFixed(1) + 'px,' + ((st.title[1] + (1 - tIn) * 10) * F).toFixed(1) + 'px) translateX(-50%)');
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
    put(flag, FLAG_X, trackY(FLAG_X), k, 1, ' translate(-50%, -62%)');
    flagL.style.opacity = (1 - seg(t, 16.4, 17.1)).toFixed(3);   /* the word leaves with the dates as the camera pulls back; the flag stays */

    /* the light's head while it runs */
    const hx = headX(t);
    if (hx !== null) { head.style.setProperty('--tone', toneAt(hx)); put(head, hx, trackY(hx), k, 1); } else put(head, 0, 0, 1, 0);

    /* the Salesforce update under CRM Accuracy */
    const S3 = ST[2], hA = E.out(seg(t, 14.3, 14.7)), pA = E.out(seg(t, 14.55, 15.0));
    put(hang, S3.x, S3.y, k, hA, ' translateY(' + (42 * F).toFixed(1) + 'px) scaleY(' + hA.toFixed(3) + ')');
    hang.style.height = (62 * F).toFixed(1) + 'px';
    put(pod, S3.x, S3.y, k, pA, ' translate(-50%, ' + ((104 - (1 - pA) * 12) * F).toFixed(1) + 'px)');
    const done = seg(t, 15.7, 16.0);
    podFill.style.transform = 'scale(' + E.back(seg(t, 15.55, 15.9)).toFixed(3) + ')';
    podTick.style.opacity = seg(t, 15.75, 15.95).toFixed(3);
    podTodo.style.opacity = (1 - done).toFixed(3); podDone.style.opacity = done.toFixed(3);

    /* the telemetry line, fixed in the frame */
    HUD.forEach((h, i) => putScreen(huds[i], fadeIO(t, h.a, h.b, h.c, h.d)));
  }
  /* when the light reaches x (inverse of headX on the first run), in story time */
  function timeAt(x) {
    const r = RUNS[0];
    let lo = r.a, hi = r.b;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (lerp(r.x0, r.x1, E.io(seg(m, r.a, r.b))) < x) lo = m; else hi = m; }
    return lo;
  }
  huds.forEach((e) => { e.style.transform = 'none'; });

  /* ---------- play: once, from the moment the whole frame is on screen ---------- */
  let t0 = 0, now = 0, raf = 0, paused = false, inView = false, started = false, review = false, done = false, veilFrom = -1;
  const measure = () => { F = stage.clientWidth / WIN.w || 1; };
  const still = () => mqReduce.matches || holdAt !== undefined;
  function look() {   /* in view = as much of the frame as the screen can show, under the nav; it keeps playing until most of it has gone */
    const r = stage.getBoundingClientRect();
    if (!r.height) return false;
    const top = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0, bottom = window.innerHeight;
    const shown = Math.max(0, Math.min(r.bottom, bottom) - Math.max(r.top, top));
    const v = shown / Math.min(r.height, Math.max(1, bottom - top));
    return inView ? v > 0.35 : v >= 0.985;
  }
  function setBtn() {
    if (!btn) return;
    const playing = raf !== 0;   /* a frame is queued: the film is running */
    btn.classList.toggle('is-paused', !done && !playing);
    btn.classList.toggle('is-done', done);
    btn.setAttribute('aria-label', done ? 'Replay the animation' : playing ? 'Pause the animation' : 'Play the animation');
  }
  function frame(ms) {
    raf = 0;
    if (!started) { started = true; t0 = ms - now * 1000; }
    now = (ms - t0) / 1000;
    veil = veilFrom < 0 ? 1 : E.out(seg(ms - veilFrom, 0, 450));
    if (veil >= 1) veilFrom = -1;
    if (now >= END) { now = END; done = true; setBtn(); }
    render(now);
    if (running()) raf = requestAnimationFrame(frame);
  }
  const running = () => mqWide.matches && inView && !paused && !done && !review && !document.hidden && !still();
  function sync() {
    measure();
    section.classList.toggle('is-still', still());
    if (still()) {   /* the held frame is the time from now on, so a resize or the fonts arriving redraw it, not the start */
      if (raf) cancelAnimationFrame(raf); raf = 0; veil = 1;
      now = holdAt !== undefined ? parseFloat(holdAt) : END;
      render(now); setBtn(); return;
    }
    if (running()) { if (!raf) { started = false; raf = requestAnimationFrame(frame); } }
    else { if (raf) cancelAnimationFrame(raf); raf = 0; render(now); }
    setBtn();
  }
  if (btn) btn.addEventListener('click', () => {
    if (done) { done = false; paused = false; now = 0; veilFrom = performance.now(); veil = 0; }
    else paused = raf !== 0;   /* running: this press pauses it; paused or not started yet: it plays */
    inView = true;   /* a click is the viewer's own start */
    sync();
  });
  let looking = 0;
  const onScroll = () => {
    if (looking) return;
    looking = requestAnimationFrame(() => { looking = 0; const v = look(); if (v !== inView) { inView = v; sync(); } });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('resize', () => { measure(); render(now); onScroll(); });
  const onMq = () => {
    links.forEach((l) => l.setAttribute('href', mqWide.matches ? '#story' : '#gap'));
    sync();
  };
  [mqWide, mqReduce].forEach((mq) => mq.addEventListener ? mq.addEventListener('change', onMq) : mq.addListener(onMq));
  inView = look();
  setBtn();
  onMq();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => render(now));
  window.TerraStory = { render: (s) => { review = true; if (raf) cancelAnimationFrame(raf); raf = 0; now = s; veil = 1; render(s); }, END };   /* review: hold a moment */
})();
