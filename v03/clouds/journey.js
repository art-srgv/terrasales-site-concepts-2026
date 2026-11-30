/* Journey script. */
/* TerraSales — the journey, in one shot (plays once, then holds).
   Station 1 (Buyer Truth · Capture) lights up and its call card rises in; the light runs along the line
   to station 2 (Revenue Context · Understand, Terra Agent), which lights up with its answer; the light
   runs on to station 3 (CRM Accuracy · Act), which lights up with the opportunity update, which then
   syncs to Salesforce. Icons are line glyphs on a solid disc in a glass ring; they draw themselves as a
   station lights. Pause / replay button (WCAG 2.2.2); starts when in view (or on
   TerraJourney.play() when the root carries data-journey-manual), pauses off-screen and in a hidden
   tab. Reduced motion, the stacked layout (≤1180px) and ?journey=end show the final frame;
   ?journey=NNNN freezes that moment (review). Vanilla JS, no dependencies. */
(function () {
  'use strict';
  var root = document.querySelector('[data-journey]');
  var jr = root && root.querySelector('.jr');
  if (!jr) return;
  var manual = root.hasAttribute('data-journey-manual');

  /* ---------------- glyphs: 24-unit thin-line icons, one accent stroke in the station tone ---------------- */
  var GLYPHS = {
    capture: [   /* a speech bubble carrying a voice wave: what the buyer actually said */
      ['path', 'M9 18H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-3l-3 3z', 'ln'],
      ['path', 'M8.25 10v2M10.75 8.5v5M13.25 9.25v3.5M15.75 10v2', 'ac']
    ],
    understand: [   /* sparkles: the Terra Agent reading the context around every answer */
      ['path', 'M9 18a6 6 0 0 1 6-6a6 6 0 0 1-6-6a6 6 0 0 1-6 6a6 6 0 0 1 6 6z', 'ln'],
      ['path', 'M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2-2a2 2 0 0 1-2-2a2 2 0 0 1-2 2zM16 6a2 2 0 0 1 2 2a2 2 0 0 1 2-2a2 2 0 0 1-2-2a2 2 0 0 1-2 2z', 'ac']
    ],
    act: [   /* the CRM cloud, checked: the record is right */
      ['path', 'M6.66 18.5C4.08 18.5 2 16.49 2 14.02c0-2.48 2.08-4.49 4.66-4.49.39-1.76 1.79-3.2 3.67-3.77 1.88-.57 3.96-.19 5.45 1 1.49 1.19 2.16 3.01 1.77 4.77h.99c1.91 0 3.46 1.56 3.46 3.49S20.45 18.5 18.54 18.5Z', 'ln'],
      ['path', 'M9.5 14l2 2 3.5-3.5', 'ac']
    ]
  };
  function glyph(name, live) {
    var g = GLYPHS[name] || [], out = [];
    for (var i = 0; i < g.length; i++) {
      var e = g[i], cls = live ? ' class="' + e[2] + '" style="--k:' + i + '"' : '';
      var len = live && e[2] !== 'dot' ? ' pathLength="1"' : '';
      if (e[0] === 'circle') {
        var c = e[1].split(' ');
        out.push('<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '"' + cls + len + '/>');
      } else out.push('<path d="' + e[1] + '"' + cls + len + '/>');
    }
    return '<svg class="' + (live ? 'g-live' : 'g-ghost') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + out.join('') + '</svg>';
  }
  [].forEach.call(jr.querySelectorAll('.jr__icon[data-icon]'), function (el) {
    var name = el.getAttribute('data-icon');
    el.innerHTML = '<span class="jr__pulse"></span><span class="jr__disc"></span><span class="jr__glyph">' + glyph(name, false) + glyph(name, true) + '</span>';
  });

  var steps = [].slice.call(jr.querySelectorAll('.jr__step'));
  var chans = [].slice.call(jr.querySelectorAll('.jr__ch'));
  chans.forEach(function (ch) { ch.innerHTML = '<i class="jr__fill"></i><i class="jr__head"></i>'; });
  var toggle = jr.querySelector('.jr__toggle');
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqStack = window.matchMedia('(max-width: 1180px)');
  jr.classList.add('is-ready');

  /* ---------------- timeline (ms) ---------------- */
  var T = {
    lit1: 250, card1: 650,
    a0: 1700, a1: 3100, lit2: 3100, card2: 3500,
    b0: 4600, b1: 6000, lit3: 6000, card3: 6400,
    synced: 7600, done: 8000
  };
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { return x <= 0 ? 0 : x >= 1 ? 1 : .5 - Math.cos(Math.PI * x) / 2; }
  function set(el, cls, on) { if (el) el.classList.toggle(cls, !!on); }

  function line(ch, p, running) {
    if (!ch) return;
    ch.style.setProperty('--p', p.toFixed(4));
    set(ch, 'is-running', running);
  }
  function stage(t) {
    var pa = ease((t - T.a0) / (T.a1 - T.a0)), pb = ease((t - T.b0) / (T.b1 - T.b0));
    set(steps[0], 'is-lit', t >= T.lit1);   set(steps[0], 'is-shown', t >= T.card1);
    set(steps[1], 'is-lit', t >= T.lit2);   set(steps[1], 'is-shown', t >= T.card2);
    set(steps[2], 'is-lit', t >= T.lit3);   set(steps[2], 'is-shown', t >= T.card3);
    set(steps[2], 'is-synced', t >= T.synced);
    line(chans[0], pa, pa > 0 && pa < 1);
    line(chans[1], pb, pb > 0 && pb < 1);
  }

  /* ---------------- play / pause / replay ---------------- */
  var t = 0, last = 0, frame = 0, started = false, done = false;
  var userPaused = false, inView = !('IntersectionObserver' in window), wanted = !manual;
  var forceEnd = /[?&]journey=end\b/.test(location.search);
  function staticMode() { return mqReduce.matches || mqStack.matches || forceEnd; }
  function running() { return started && !userPaused && inView && !document.hidden && !staticMode() && !done; }

  function tick(now) {
    frame = 0;
    var dt = last ? Math.min(50, now - last) : 16;
    last = now; t += dt;
    if (t >= T.done) { t = T.done; done = true; }
    stage(t);
    if (running()) frame = requestAnimationFrame(tick); else { last = 0; label(); }
  }
  function label() {
    var stat = staticMode();
    jr.classList.toggle('is-static', stat);
    jr.classList.toggle('is-done', done && !stat);
    jr.classList.toggle('is-paused', userPaused && !done && started);
    jr.classList.toggle('is-idle', !started && !stat);
    if (toggle) toggle.setAttribute('aria-label', done ? 'Replay the journey animation' : (userPaused || !started) ? 'Play the journey animation' : 'Pause the journey animation');
  }
  function sync() {
    if (staticMode()) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0; t = T.done + 1000; done = true; started = true;
      stage(t); label();
      return;
    }
    if (!started && wanted && inView) started = true;
    if (!started) { stage(0); label(); return; }
    if (running() && !frame) { last = 0; frame = requestAnimationFrame(tick); }
    label();
  }

  if (toggle) toggle.addEventListener('click', function () {
    if (done) { t = 0; done = false; userPaused = false; stage(0); }
    else if (!started) { wanted = true; started = true; userPaused = false; }
    else userPaused = !userPaused;
    sync();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { var e = es[es.length - 1]; inView = e.isIntersecting && e.intersectionRatio >= 0.35; sync(); }, { threshold: [0, 0.35] }).observe(root);
  }
  document.addEventListener('visibilitychange', sync);
  [mqReduce, mqStack].forEach(function (mq) {
    var on = function () {
      if (!staticMode() && done && t > T.done) { t = 0; done = false; started = false; stage(0); }
      sync();
    };
    if (mq.addEventListener) mq.addEventListener('change', on); else mq.addListener(on);
  });

  /* public: a page can open its frame first, then start the journey */
  window.TerraJourney = {
    play: function () { wanted = true; inView = true; if (done && t >= T.done) return; sync(); },   /* the caller has checked it is on screen */
    finish: function () { if (frame) cancelAnimationFrame(frame); frame = 0; t = T.done; done = true; started = true; stage(t); label(); },
    reset: function () { if (frame) cancelAnimationFrame(frame); frame = 0; t = 0; done = false; started = false; userPaused = false; wanted = !manual; stage(0); sync(); }
  };

  /* review helper: ?journey=NNNN freezes that moment */
  var q = /[?&]journey=(\d+)\b/.exec(location.search);
  if (q && !staticMode()) {
    started = true; inView = true;
    t = Math.min(T.done, Number(q[1])); done = t >= T.done; userPaused = !done;
    stage(t); label();
    return;
  }
  stage(0);
  sync();
})();
