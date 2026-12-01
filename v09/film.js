/* TerraSales — the hero film.
   Wide screens (≥1181px) with motion allowed get one looping video of the whole hero story. <head> decides
   film mode before the first paint (html.film) and the inline script after the <video> puts its sources in,
   so nothing loads on phones, tablets or with reduced motion. This file keeps it honest from then on:
   it plays only while the hero is on screen and the tab is visible, gives the Pause / Play button its
   meaning (WCAG 2.2.2: the user's pause holds until the user plays again), follows the window across the
   1181px line, and falls back to the static hero if the video cannot play at all.
   Review: ?film=off shows the static hero; ?film=12.5 holds the film on that second. Vanilla JS. */
(function () {
  'use strict';
  var root = document.documentElement;
  var hero = document.querySelector('[data-film]');
  var v = hero && hero.querySelector('.hc__film');
  if (!v) return;
  var btn = hero.querySelector('.hc__play');
  var mq = window.matchMedia('(min-width: 1181px) and (prefers-reduced-motion: no-preference)');
  var off = /[?&](film=off|journey=)/.test(location.search);
  var hold = /[?&]film=(\d+(?:\.\d+)?)\b/.exec(location.search);
  var failed = !(v.canPlayType && v.canPlayType('video/mp4; codecs="avc1.640032"')), userPaused = false, inView = true;

  function wanted() { return mq.matches && !off && !failed; }
  function arm() {
    if (v.hasAttribute('data-armed')) return;
    v.setAttribute('data-armed', '');
    v.poster = v.getAttribute('data-poster');
    [].forEach.call(v.querySelectorAll('source[data-src]'), function (s) { s.src = s.getAttribute('data-src'); });
    v.preload = 'auto';
    v.muted = true;
    v.load();
  }
  function label() {
    if (!btn) return;
    var paused = userPaused || v.paused;
    btn.classList.toggle('is-paused', paused);
    btn.setAttribute('aria-label', paused ? 'Play the hero animation' : 'Pause the hero animation');
  }
  function play() {
    var p = v.play();
    if (p && p.catch) p.catch(function () { label(); });   /* autoplay refused: the poster stays, the button offers Play */
  }
  function sync() {
    var on = wanted();
    var was = root.classList.contains('film');
    root.classList.toggle('film', on);
    if (was !== on && window.TerraJourney) window.TerraJourney.reset();   /* the workflow row is static under the film */
    if (!on) { v.pause(); label(); return; }
    arm();
    if (hold) {
      var at = Math.max(0, parseFloat(hold[1]));
      var seek = function () { v.pause(); try { v.currentTime = at; } catch (e) {} };
      if (v.readyState >= 1) seek(); else v.addEventListener('loadedmetadata', seek, { once: true });
      return;
    }
    if (!userPaused && inView && !document.hidden) play(); else v.pause();
    label();
  }

  /* the last source failing means no format this browser can play: the static hero takes over */
  var sources = v.querySelectorAll('source');
  if (sources.length) sources[sources.length - 1].addEventListener('error', function () { failed = true; sync(); });
  v.addEventListener('error', function () { failed = true; sync(); });
  v.addEventListener('play', label);
  v.addEventListener('pause', label);

  if (btn) btn.addEventListener('click', function () {
    userPaused = !v.paused ? true : false;
    if (userPaused) v.pause(); else if (inView) play();
    label();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[entries.length - 1].isIntersecting;
      if (root.classList.contains('film') && !hold) { if (inView && !userPaused && !document.hidden) play(); else v.pause(); }
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', function () { if (root.classList.contains('film') && !hold) { if (!document.hidden && inView && !userPaused) play(); else v.pause(); } });
  if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
  sync();
})();
