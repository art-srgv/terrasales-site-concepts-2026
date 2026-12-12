/* TerraSales — the rest of the site: the Product menu, the Trust & control questions, blocks that rise in, product
   stages that play step by step, the Buyer Truth tabs, the Product overview stage list and the tooltips. Vanilla JS, no dependencies.
   Without this script every page is complete and still: stages show their final state.
   Reduced motion: no autoplay, no typing, every stage shows its final state at once. */
(() => {
  'use strict';

  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => mqReduce.matches;
  const hasIO = 'IntersectionObserver' in window;
  /* a stage plays only once the visitor is really at it: most of it on screen, or (a stage taller than the
     screen) most of the screen filled by it. It resets only when it has left the screen entirely. */
  const SEEN = Array.from({ length: 41 }, (_, i) => i / 40);   /* every 2.5%: a stage several screens tall still crosses one where it fills the screen */
  const seen = (e) => e.isIntersecting && (e.intersectionRatio >= 0.6 || e.intersectionRect.height >= 0.6 * (window.innerHeight || 1));
  const $$ = (sel, root) => [].slice.call((root || document).querySelectorAll(sel));

  /* ------------------------------------------------------------------
     PRODUCT MENU — opens on click (and on hover with a pointer), closes on Escape or outside
     ------------------------------------------------------------------ */
  const dropBtn = document.querySelector('[data-drop]');
  const drop = dropBtn && document.getElementById(dropBtn.getAttribute('aria-controls'));
  if (dropBtn && drop) {
    let hoverTimer = 0, hoverOpenedAt = 0;
    const set = (open, focusFirst) => {
      dropBtn.setAttribute('aria-expanded', String(open));
      drop.classList.toggle('is-open', open);
      if (open && focusFirst) { const a = drop.querySelector('a'); if (a) a.focus(); }
    };
    dropBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const open = dropBtn.getAttribute('aria-expanded') === 'true';
      if (open && performance.now() - hoverOpenedAt < 700) return;   /* the pointer opened it a moment ago: a click keeps it open */
      set(!open, e.detail === 0);
    });
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const enter = () => {
      if (!canHover.matches) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => { if (dropBtn.getAttribute('aria-expanded') !== 'true') { hoverOpenedAt = performance.now(); set(true); } }, 90);
    };
    const leave = () => { if (!canHover.matches) return; clearTimeout(hoverTimer); hoverTimer = setTimeout(() => set(false), 220); };
    [dropBtn, drop].forEach((el) => { el.addEventListener('pointerenter', enter); el.addEventListener('pointerleave', leave); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dropBtn.getAttribute('aria-expanded') === 'true') { set(false); dropBtn.focus(); }
    });
    document.addEventListener('click', (e) => {
      if (!drop.contains(e.target) && !dropBtn.contains(e.target)) set(false);
    });
    drop.addEventListener('focusout', (e) => { if (!drop.contains(e.relatedTarget) && e.relatedTarget !== dropBtn) set(false); });
  }

  /* pages without a sky: the nav is flat over the page head, a light bar once you scroll */
  const pageNav = document.querySelector('.nav--page');
  if (pageNav) {
    const flat = () => pageNav.classList.toggle('is-flat', window.scrollY < 8);
    window.addEventListener('scroll', flat, { passive: true });
    flat();
  }

  /* ------------------------------------------------------------------
     QUESTIONS ACCORDION (Trust & control) — <dl data-accordion> of .tc-qa__item groups: a dt question, a dd answer.
     One answer is always open: the group marked is-open in the markup. Opening another closes it; the open one
     cannot be closed, so its button says aria-disabled. Each question becomes a button that controls its answer;
     Up/Down/Home/End move between the questions. An answer closing above would pull the opened question up the
     screen, so the page follows it until the answers settle (a wheel, touch or key from the reader ends that).
     security/page.css folds the closed answers before this runs; if this never runs, .js goes and all of them show.
     ------------------------------------------------------------------ */
  const CHEV = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  $$('[data-accordion]').forEach((acc, n) => {
    const items = $$('.tc-qa__item', acc);
    if (!items.length) return;
    if (!items.some((it) => it.classList.contains('is-open'))) items[0].classList.add('is-open');
    const btns = items.map((item, i) => {
      const dt = item.querySelector('dt'), dd = item.querySelector('dd');
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'tc-qa__q';
      while (dt.firstChild) btn.appendChild(dt.firstChild);
      btn.insertAdjacentHTML('beforeend', '<span class="tc-qa__chev" aria-hidden="true">' + CHEV + '</span>');
      dt.appendChild(btn);
      if (!dd.id) dd.id = 'qa' + (n + 1) + '-' + (i + 1);
      btn.setAttribute('aria-controls', dd.id);
      return btn;
    });
    const sync = () => items.forEach((item, i) => {
      const open = item.classList.contains('is-open');
      btns[i].setAttribute('aria-expanded', String(open));
      if (open) btns[i].setAttribute('aria-disabled', 'true'); else btns[i].removeAttribute('aria-disabled');
    });
    let gen = 0;   /* a quicker second click takes over from the first one's hold */
    const show = (i) => {
      if (items[i].classList.contains('is-open')) return;
      const g = ++gen, root = document.documentElement, btn = btns[i], top = btn.getBoundingClientRect().top;
      const evs = ['wheel', 'touchmove', 'keydown'];
      let quit = false;
      const stop = () => { quit = true; };
      evs.forEach((ev) => window.addEventListener(ev, stop, { passive: true }));
      root.style.overflowAnchor = 'none'; root.style.scrollBehavior = 'auto';   /* the browser's own anchoring and smooth scroll would fight it */
      items.forEach((item, k) => item.classList.toggle('is-open', k === i));
      sync();
      const end = performance.now() + (reduced() ? 0 : 450);
      const hold = () => {
        const live = g === gen;
        if (live && !quit) { const d = btn.getBoundingClientRect().top - top; if (Math.abs(d) >= 0.5) window.scrollBy(0, d); }
        if (live && !quit && performance.now() < end) { requestAnimationFrame(hold); return; }
        evs.forEach((ev) => window.removeEventListener(ev, stop));
        if (live) { root.style.overflowAnchor = ''; root.style.scrollBehavior = ''; }
      };
      hold();
    };
    sync();
    btns.forEach((btn, i) => {
      btn.addEventListener('click', () => show(i));
      btn.addEventListener('keydown', (e) => {
        const k = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: btns.length - 1 }[e.key];
        if (k === undefined) return;
        e.preventDefault();
        btns[(k + btns.length) % btns.length].focus();
      });
    });
  });

  /* ------------------------------------------------------------------
     STAGES THAT PLAY — [data-seq="600,1500,2400"] adds .is-s1, .is-s2, … at those times.
     Inside it, [data-at="n"] pieces act at step n: data-add (keep a class), data-pulse (a class for a moment),
     data-type (type the text). Leaving the view resets the stage, so it plays again next time.
     [data-loop="ms"] plays again after the last step while in view. data-seq-manual: only the tabs start it.
     ------------------------------------------------------------------ */
  const seqs = new Map();
  function steps(el) { return (el.getAttribute('data-seq') || '').split(',').map((s) => parseInt(s, 10)).filter((n) => !isNaN(n)); }
  function act(el, n, instant) {
    el.classList.add('is-s' + n);
    $$('[data-at="' + n + '"]', el).forEach((p) => {
      if (p.closest('[data-seq]') !== el) return;
      const add = p.getAttribute('data-add');
      if (add) add.split(' ').forEach((c) => p.classList.add(c));
      const pulse = p.getAttribute('data-pulse');
      if (pulse && !instant) { p.classList.add(pulse); setTimeout(() => p.classList.remove(pulse), 420); }
      const text = p.getAttribute('data-type');
      if (text != null) typeInto(p, text, instant, el);
    });
  }
  function typeInto(p, text, instant, owner) {
    const st = seqs.get(owner);
    if (instant || reduced()) { p.textContent = text; return; }
    p.textContent = '';
    const caret = document.createElement('span'); caret.className = 'ui-caret'; caret.setAttribute('aria-hidden', 'true');
    const node = document.createTextNode(''); p.appendChild(node); p.appendChild(caret);
    let i = 0;
    const tick = () => {
      if (!st || st.gen !== gen0) return;
      i += 1; node.data = text.slice(0, i);
      if (i < text.length) st.timers.push(setTimeout(tick, 26 + Math.random() * 30));
      else st.timers.push(setTimeout(() => caret.remove(), 600));
    };
    const gen0 = st ? st.gen : 0;
    if (st) st.timers.push(setTimeout(tick, 120));
  }
  function reset(el) {
    const st = seqs.get(el); if (!st) return;
    st.timers.forEach(clearTimeout); st.timers = []; st.gen += 1; st.done = false;
    el.className = el.className.replace(/\bis-s\d+\b/g, '').replace(/\s+/g, ' ').trim();
    $$('[data-at]', el).forEach((p) => {
      if (p.closest('[data-seq]') !== el) return;
      const add = p.getAttribute('data-add'); if (add) add.split(' ').forEach((c) => p.classList.remove(c));
      const pulse = p.getAttribute('data-pulse'); if (pulse) p.classList.remove(pulse);
      if (p.hasAttribute('data-type')) p.textContent = '';
    });
  }
  function finish(el) {
    reset(el);
    steps(el).forEach((_, k) => act(el, k + 1, true));
    const st = seqs.get(el); if (st) st.done = true;
  }
  function play(el) {
    if (reduced()) { finish(el); return; }
    reset(el);
    const st = seqs.get(el); const gen = st.gen;
    const times = steps(el);
    times.forEach((t, k) => st.timers.push(setTimeout(() => { if (st.gen === gen) act(el, k + 1, false); }, t)));
    const loop = parseInt(el.getAttribute('data-loop'), 10);
    if (loop > 0) {
      st.timers.push(setTimeout(() => { if (st.gen === gen && st.inView) play(el); }, times[times.length - 1] + loop));
    }
  }
  $$('[data-seq]').forEach((el) => seqs.set(el, { timers: [], gen: 0, done: false, inView: false }));
  window.TerraStage = { play, reset, finish };

  /* ------------------------------------------------------------------
     REVEAL — [data-in] blocks get .is-in when they come into view; auto stages play then
     ------------------------------------------------------------------ */
  const ins = $$('[data-in]');
  const autos = $$('[data-seq]:not([data-seq-manual])');
  if (!hasIO || reduced()) {
    ins.forEach((el) => el.classList.add('is-in'));
    autos.forEach(finish);
  } else {
    const ioIn = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); ioIn.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    ins.forEach((el) => ioIn.observe(el));

    autos.forEach(reset);                         /* blank until they come into view, so nothing vanishes then */
    const ioSeq = new IntersectionObserver((es) => {
      es.forEach((e) => {
        const st = seqs.get(e.target); if (!st) return;
        if (seen(e)) {
          if (!st.inView) { st.inView = true; play(e.target); }
        } else if (!e.isIntersecting) {
          if (st.inView) { st.inView = false; if (!reduced()) reset(e.target); }
        }
      });
    }, { threshold: SEEN });
    autos.forEach((el) => ioSeq.observe(el));
  }

  /* ------------------------------------------------------------------
     TABS — one capability at a time. Autoplay with a progress line while in view; hover or focus pauses;
     a click picks one and stops the autoplay. Arrow keys move between tabs.
     ------------------------------------------------------------------ */
  $$('[data-tabs]').forEach((root) => {
    const tabs = $$('[role="tab"]', root);
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    const dur = parseInt(root.getAttribute('data-tabs'), 10) || 6500;
    let cur = -1, t0 = 0, elapsed = 0, raf = 0, paused = false, stopped = reduced(), inView = false;

    function select(i, fromUser) {
      if (fromUser) { stopped = true; root.classList.add('is-stopped'); }   /* even on the tab already shown: a click holds it */
      if (i === cur) return;
      cur = i;
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        t.style.setProperty('--p', on ? 0 : k < i ? 1 : 0);
        const p = panels[k];
        p.classList.toggle('is-on', on);
        p.setAttribute('aria-hidden', String(!on));
        if ('inert' in p) p.inert = !on;
        const stage = p.matches('[data-seq]') ? p : p.querySelector('[data-seq]');
        if (stage) {
          const st = seqs.get(stage);
          if (on && inView) { st.inView = true; play(stage); }
          else if (on && (!hasIO || reduced())) finish(stage);   /* reduced motion: the shown panel is whole from the start */
          else { st.inView = false; reset(stage); }
        }
      });
      const list = tabs[0].parentElement;
      if (list.scrollWidth > list.clientWidth + 2) {
        const lr = list.getBoundingClientRect(), tr = tabs[i].getBoundingClientRect();
        const left = Math.max(0, list.scrollLeft + tr.left - lr.left - 16);
        if (list.scrollTo) list.scrollTo({ left, behavior: reduced() || !inView ? 'auto' : 'smooth' }); else list.scrollLeft = left;
      }
      elapsed = 0; t0 = performance.now();
    }
    function frame(now) {
      raf = 0;
      if (stopped || paused || !inView) return;
      const p = Math.min(1, (elapsed + now - t0) / dur);
      tabs[cur].style.setProperty('--p', p.toFixed(3));
      if (p >= 1) { select((cur + 1) % tabs.length); }
      raf = requestAnimationFrame(frame);
    }
    function run() { if (!raf && !stopped && !paused && inView) { t0 = performance.now(); raf = requestAnimationFrame(frame); } }
    /* counts the running time once: hover, focus and click can all call it in a row */
    function hold() { if (!raf) return; cancelAnimationFrame(raf); raf = 0; elapsed += performance.now() - t0; }

    tabs.forEach((t, k) => {
      t.addEventListener('click', () => { hold(); select(k, true); });
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const n = (k + d + tabs.length) % tabs.length;
        tabs[n].focus(); hold(); select(n, true);
      });
    });
    root.addEventListener('pointerenter', () => { paused = true; hold(); });
    root.addEventListener('pointerleave', () => { paused = false; run(); });
    root.addEventListener('focusin', () => { paused = true; hold(); });
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) { paused = false; run(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) hold(); else run(); });   /* a background tab does not skip ahead */
    if (stopped) root.classList.add('is-stopped');

    select(0);
    if (hasIO) {
      new IntersectionObserver((es) => {               /* watch the stage, not the copy above it */
        es.forEach((e) => {
          const st = panels[cur].matches('[data-seq]') ? panels[cur] : panels[cur].querySelector('[data-seq]');
          if (seen(e)) {
            if (!inView) { inView = true; if (st && !seqs.get(st).inView) { seqs.get(st).inView = true; play(st); } run(); }
          } else if (!e.isIntersecting && inView) {
            inView = false; hold();
            elapsed = 0; if (tabs[cur]) tabs[cur].style.setProperty('--p', 0);   /* the panel replays from the start, so its tab does too */
            if (st) { seqs.get(st).inView = false; if (!reduced()) reset(st); }
          }
        });
      }, { threshold: SEEN }).observe(root.querySelector('.tabs__stage') || root);
    } else {
      panels.forEach((p) => { const st = p.querySelector('[data-seq]'); if (st) finish(st); });
    }
    mqReduce.addEventListener && mqReduce.addEventListener('change', () => { if (reduced()) { stopped = true; root.classList.add('is-stopped'); hold(); } });
  });

  /* ------------------------------------------------------------------
     PRODUCT OVERVIEW — the stage list follows the card that is on top
     ------------------------------------------------------------------ */
  $$('[data-stack]').forEach((root) => {
    const links = $$('.stack__nav a', root);
    const cards = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
    if (!hasIO || !cards.every(Boolean)) return;
    const vis = new Map();
    links[0].classList.add('is-on'); links[0].setAttribute('aria-current', 'step');
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => vis.set(e.target, e.intersectionRatio));
      let best = 0, bi = -1;                       /* the card on top wins a tie: stacked cards share the band */
      cards.forEach((c, i) => { const r = vis.get(c) || 0; if (r > 0 && r >= best) { best = r; bi = i; } });
      if (bi < 0) return;                          /* nothing in the band: keep what is lit */
      links.forEach((a, i) => { a.classList.toggle('is-on', i === bi); if (i === bi) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    }, { rootMargin: '-35% 0px -45% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] });
    cards.forEach((c) => io.observe(c));
  });

  mqReduce.addEventListener && mqReduce.addEventListener('change', () => { if (reduced()) seqs.forEach((_, el) => finish(el)); });

  /* ------------------------------------------------------------------
     TOOLTIPS — <span class="tip"><button class="tip__btn" aria-describedby="…">…</button><span class="tip__box" role="tooltip">…</span></span>
     Hover and keyboard focus show it (css); a tap or click toggles it; Esc or a tap elsewhere hides it.
     The box is nudged sideways so it never leaves the screen.
     ------------------------------------------------------------------ */
  const tips = $$('.tip');
  const placeTip = (tip) => {
    const box = tip.querySelector('.tip__box');
    if (!box) return;
    const btn = tip.querySelector('.tip__btn');
    if (!btn) return;
    /* measured from the (i), not from the box: the box may still be moving (transform transition) */
    const b = btn.getBoundingClientRect(), half = box.offsetWidth / 2, c = b.left + b.width / 2;
    const vw = document.documentElement.clientWidth, m = 12;
    let dx = 0;
    if (c - half < m) dx = m - (c - half); else if (c + half > vw - m) dx = vw - m - (c + half);
    tip.style.setProperty('--tip-dx', Math.round(dx) + 'px');
  };
  const closeTips = (except) => tips.forEach((t) => { if (t !== except) t.classList.remove('is-open'); });
  tips.forEach((tip) => {
    const btn = tip.querySelector('.tip__btn');
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const open = !tip.classList.contains('is-open');
      closeTips(tip); tip.classList.remove('is-hushed');
      tip.classList.toggle('is-open', open);
      if (open) placeTip(tip);
    });
    tip.addEventListener('mouseenter', () => { tip.classList.remove('is-hushed'); placeTip(tip); });
    btn.addEventListener('focus', () => { tip.classList.remove('is-hushed'); placeTip(tip); });
    tip.addEventListener('mouseleave', () => tip.classList.remove('is-hushed'));
    btn.addEventListener('blur', () => { tip.classList.remove('is-hushed'); tip.classList.remove('is-open'); });
  });
  if (tips.length) {
    document.addEventListener('click', (e) => { if (!e.target.closest || !e.target.closest('.tip')) closeTips(); });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      tips.forEach((t) => {
        if (t.classList.contains('is-open') || t.matches(':hover') || t.contains(document.activeElement)) { t.classList.remove('is-open'); t.classList.add('is-hushed'); }
      });
    });
  }

  /* ------------------------------------------------------------------
     COLOURS — four looks for the three pillar colours (site.css, html[data-palette]).
     Deep is the default: the markup carries data-palette="deep", so the page is Deep without
     JavaScript too, and the head script repeats this logic before the first paint.
     The choice is kept in this browser and in the address (?palette=…), so a link opens the same look.
     ------------------------------------------------------------------ */
  const PALETTES = [
    ['classic', 'Classic', ['#F8AA93', '#E0C1F7', '#A0BBF7']],
    ['light', 'Light', ['#FCD9CC', '#EEE2FC', '#D6E2FD']],
    ['deep', 'Deep', ['#B84B28', '#7B4CC9', '#2E5FD6']],
    ['gradient', 'Gradient', ['linear-gradient(150deg, #FFE4D9, #F2977B)', 'linear-gradient(150deg, #F7EFFF, #C79FF1)', 'linear-gradient(150deg, #E8EFFF, #8BAAF4)']],
  ];
  const DEFAULT = 'deep';
  const KEY = 'ts-palette-v17';   /* where the chosen look is kept in this browser */
  const html = document.documentElement;
  const known = (p) => PALETTES.some((x) => x[0] === p);
  const fromUrl = (location.search.match(/[?&]palette=([a-z]+)/) || [])[1];
  let stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) { /* storage off: the choice lasts for this page */ }
  const applyPalette = (p, keep) => {
    if (!known(p)) p = DEFAULT;
    if (p === 'classic') html.removeAttribute('data-palette'); else html.setAttribute('data-palette', p);
    if (keep) {
      try { localStorage.setItem(KEY, p); } catch (e) { /* ignore */ }
      try {
        const u = new URL(location.href);
        if (p === DEFAULT) u.searchParams.delete('palette'); else u.searchParams.set('palette', p);
        history.replaceState(history.state, '', u.pathname + u.search + u.hash);
      } catch (e) { /* ignore */ }
    }
    return p;
  };
  let current = applyPalette(known(fromUrl) ? fromUrl : stored, known(fromUrl));   /* a ?palette= link is remembered, so the look holds across pages */
  const pal = document.createElement('div');
  pal.className = 'pal';
  const dots = (c) => '<span class="pal__dots" aria-hidden="true">' + c.map((x) => '<i style="background:' + x + '"></i>').join('') + '</span>';
  pal.innerHTML = '<div class="pal__menu" id="pal-menu" role="radiogroup" aria-label="Color options" hidden><p class="pal__head" aria-hidden="true">Colors</p>' +
    PALETTES.map((p) => '<button class="pal__opt" type="button" role="radio" data-p="' + p[0] + '" aria-checked="false">' + dots(p[2]) + p[1] + '</button>').join('') + '</div>' +
    '<button class="pal__btn" type="button" aria-expanded="false" aria-controls="pal-menu"><span class="pal__cur"></span><span>Colors</span></button>';
  const palBtn = pal.querySelector('.pal__btn'), palMenu = pal.querySelector('.pal__menu'), opts = $$('.pal__opt', pal);
  const syncPal = () => {
    opts.forEach((o) => { const on = o.getAttribute('data-p') === current; o.setAttribute('aria-checked', String(on)); o.tabIndex = on ? 0 : -1; });
    const p = PALETTES.find((x) => x[0] === current) || PALETTES[0];
    pal.querySelector('.pal__cur').innerHTML = dots(p[2]);
    palBtn.setAttribute('aria-label', 'Colors: ' + p[1]);
  };
  const openPal = (open, focus) => {
    palMenu.hidden = !open; palBtn.setAttribute('aria-expanded', String(open));
    if (open && focus) { const on = opts.find((o) => o.getAttribute('aria-checked') === 'true') || opts[0]; on.focus(); }
  };
  palBtn.addEventListener('click', () => openPal(palMenu.hidden, true));
  opts.forEach((o, i) => {
    o.addEventListener('click', () => { current = applyPalette(o.getAttribute('data-p'), true); syncPal(); });
    o.addEventListener('keydown', (e) => {
      const k = e.key, n = opts.length;
      if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowLeft') {
        e.preventDefault();
        const j = (i + ((k === 'ArrowDown' || k === 'ArrowRight') ? 1 : n - 1)) % n;
        opts[j].focus(); current = applyPalette(opts[j].getAttribute('data-p'), true); syncPal();
      }
    });
  });
  pal.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !palMenu.hidden) { openPal(false); palBtn.focus(); } });
  document.addEventListener('click', (e) => { if (!palMenu.hidden && !pal.contains(e.target)) openPal(false); });
  document.addEventListener('focusin', (e) => { if (!palMenu.hidden && !pal.contains(e.target)) openPal(false); });   /* focus left the menu */
  syncPal();
  document.body.appendChild(pal);
})();

