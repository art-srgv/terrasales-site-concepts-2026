/* TerraSales — "Evidence flow"
   Vanilla JS, no dependencies. Everything degrades to a static, fully visible page. */
(() => {
  'use strict';

  const raf = (fn) => window.requestAnimationFrame(fn);
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMQ = (mq, fn) => (mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener(fn));
  const r2 = (n) => Math.round(n * 100) / 100;

  /* ------------------------------------------------------------------
     NAV — scroll hairline, sliding hover thumb, compact menu
     ------------------------------------------------------------------ */
  const nav = document.getElementById('nav');

  if (nav) {
    let ticking = false;
    const update = () => { ticking = false; nav.classList.toggle('is-scrolled', window.scrollY > 4); };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; raf(update); } }, { passive: true });
    update();

    const group = nav.querySelector('.nav__links');
    const thumb = group && group.querySelector('.nav__thumb');
    if (group && thumb) {
      group.classList.add('has-thumb');
      const place = (link) => {
        const g = group.getBoundingClientRect();
        const r = link.getBoundingClientRect();
        const x = r.left - g.left - group.clientLeft;   // padding-box coordinates, like the thumb
        const w = r.width;
        if (!thumb.classList.contains('is-on')) {
          // first appearance: jump into place, only fade
          thumb.style.transition = 'opacity .2s';
          thumb.style.transform = `translateX(${x}px)`;
          thumb.style.width = `${w}px`;
          void thumb.offsetWidth;
          thumb.style.transition = '';
        } else {
          thumb.style.transform = `translateX(${x}px)`;
          thumb.style.width = `${w}px`;
        }
        thumb.classList.add('is-on');
      };
      group.querySelectorAll('.nav__link').forEach((link) => {
        link.addEventListener('pointerenter', () => place(link));
        link.addEventListener('focus', () => place(link));
      });
      group.addEventListener('pointerleave', () => thumb.classList.remove('is-on'));
      group.addEventListener('focusout', (e) => {
        if (!group.contains(e.relatedTarget)) thumb.classList.remove('is-on');
      });
    }

    const menuBtn = nav.querySelector('.nav__burger');
    const sheet = document.getElementById('mnav');
    if (menuBtn && sheet) {
      const setMenu = (open) => {
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        sheet.hidden = !open;
        nav.classList.toggle('is-menu', open);
      };
      menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
      sheet.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); menuBtn.focus(); }
      });
      onMQ(window.matchMedia('(min-width: 1000px)'), (e) => { if (e.matches) setMenu(false); });
    }
  }

  /* ------------------------------------------------------------------
     STAGE — Capture → Understand → Act
     Wires are routed from the real frame positions (an elbow:
     out of the source's left port, round corner, down into the next tag;
     a straight drop when the frames stack on phones). One step is
     highlighted every 3.5 s and a dot carries the evidence into the next
     step. Pauses on card hover, on the pause button, off-screen and in a
     hidden tab; fully static with prefers-reduced-motion.
     ------------------------------------------------------------------ */
  const stage = document.getElementById('stage');
  let layoutStage = () => {};
  let startStage = () => {};
  let introStage = () => {};

  if (stage) {
    const frames = Array.from(stage.querySelectorAll('.step[data-step]'))
      .sort((a, b) => Number(a.dataset.step) - Number(b.dataset.step));
    const wires = Array.from(stage.querySelectorAll('.wire'));
    const grads = [0, 1].map((i) => document.getElementById(`wire-grad-${i}`));
    const ports = Array.from(stage.querySelectorAll('.port'));
    const dots = Array.from(stage.querySelectorAll('.dot'));
    const svgs = Array.from(stage.querySelectorAll('.stage__wires, .stage__ports'));
    const toggle = stage.querySelector('.stage__toggle');

    const TONES = [[244, 90, 44], [149, 22, 245], [61, 121, 255]];
    const segs = [{ from: 0, to: 1, len: 0, ok: false }, { from: 1, to: 2, len: 0, ok: false }];

    const rel = (el, base) => {
      const r = el.getBoundingClientRect();
      return { l: r.left - base.left, t: r.top - base.top, w: r.width, h: r.height };
    };

    // S = source frame box, (tx, tt) = centre x of the target's ring dot and the top of its tag.
    const route = (S, tx, tt, port, k) => {
      const R = 24.3 * k;                               // corner radius in the frame
      const py = S.t + S.h * port;
      if (tx + R + 4 <= S.l && tt >= py + R + 2) {      // elbow
        return {
          d: `M${r2(S.l)} ${r2(py)} H${r2(tx + R)} A${r2(R)} ${r2(R)} 0 0 0 ${r2(tx)} ${r2(py + R)} V${r2(tt)}`,
          a: [S.l, py], b: [tx, tt]
        };
      }
      const y0 = S.t + S.h;
      if (tx >= S.l + 12 && tx <= S.l + S.w - 12 && tt >= y0 + 6) {   // stacked: straight drop
        return { d: `M${r2(tx)} ${r2(y0)} V${r2(tt)}`, a: [tx, y0], b: [tx, tt] };
      }
      return null;
    };

    layoutStage = () => {
      const base = stage.getBoundingClientRect();
      const W = base.width, H = base.height;
      if (!W || !H) return;
      svgs.forEach((svg) => svg.setAttribute('viewBox', `0 0 ${r2(W)} ${r2(H)}`));
      const k = frames[0].getBoundingClientRect().width / 244 || 1;   // design px → CSS px

      segs.forEach((seg, i) => {
        const S = rel(frames[seg.from], base);
        const target = frames[seg.to];
        const tag = target.querySelector('.step__tag');
        const ring = target.querySelector('.step__ring');
        const port = ports[i];
        if (!tag || !ring) return;
        const T = rel(tag, base), D = rel(ring, base);
        const r = route(S, D.l + D.w / 2, T.t + 1, parseFloat(frames[seg.from].dataset.port) || 0.5, k);
        if (!r) {
          seg.ok = false; seg.len = 0;
          wires[i].setAttribute('d', '');
          if (port) port.style.display = 'none';
          return;
        }
        seg.ok = true;
        wires[i].setAttribute('d', r.d);
        const g = grads[i];
        if (g) {
          g.setAttribute('x1', r2(r.a[0])); g.setAttribute('y1', r2(r.a[1]));
          g.setAttribute('x2', r2(r.b[0])); g.setAttribute('y2', r2(r.b[1]) + (r.a[1] === r.b[1] ? 0.01 : 0));
        }
        if (port) {
          port.setAttribute('cx', r2(r.a[0])); port.setAttribute('cy', r2(r.a[1]));
          port.setAttribute('r', r2(3.5 * k));
          port.style.display = '';
        }
        seg.len = wires[i].getTotalLength();
      });

      dots.forEach((d) => {
        d.firstElementChild.setAttribute('r', r2(7.5 * k));
        d.lastElementChild.setAttribute('r', r2(3 * k));
      });
    };

    /* ---- timeline ---- */
    const STEP = 3500, CYCLE = STEP * 3, TRAVEL = 1100;
    let elapsed = 0, last = 0, rafId = 0, active = -1;
    let visible = true, hovered = false, userPaused = false, hoverStep = -1, wired = false;

    const motionOK = () => !mqReduce.matches;
    const running = () => motionOK() && visible && !hovered && !userPaused && !document.hidden;

    const setActive = (i) => {
      if (i === active) return;
      active = i;
      frames.forEach((f, j) => f.classList.toggle('is-active', j === i));
    };

    const easeInOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    const mix = (a, b, u) => a.map((v, n) => Math.round(v + (b[n] - v) * u));

    const hideDots = () => dots.forEach((d) => { d.style.opacity = '0'; });

    const drawDots = (ct) => {
      segs.forEach((seg, n) => {
        const dot = dots[n];
        const u = (ct - ((n + 1) * STEP - TRAVEL)) / TRAVEL;  // arrives exactly as step n+1 lights up
        const travelling = wired && seg.ok && u >= 0 && u < 1;
        wires[n].classList.toggle('is-live', travelling || active === n + 1);
        if (!travelling) { dot.style.opacity = '0'; return; }
        const e = easeInOut(u);
        const p = wires[n].getPointAtLength(e * seg.len);
        const c = mix(TONES[seg.from], TONES[seg.to], e);
        const col = `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
        dot.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`);
        dot.firstElementChild.style.fill = col;
        dot.lastElementChild.style.fill = col;
        dot.style.opacity = String(Math.min(1, u * 8, (1 - u) * 8));
      });
    };

    const frame = (ts) => {
      rafId = 0;
      if (!running()) return;
      const dt = last ? Math.min(ts - last, 50) : 0;  // clamp: no jumps after tab switches
      last = ts;
      elapsed += dt;
      const ct = elapsed % CYCLE;
      setActive(Math.floor(ct / STEP));
      drawDots(ct);
      rafId = raf(frame);
    };

    const play = () => { if (!rafId && running()) { last = 0; rafId = raf(frame); } };
    const halt = () => { if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; } };

    const sync = () => {
      const ok = motionOK();
      stage.classList.toggle('is-playing', ok);
      stage.classList.toggle('is-paused', ok && userPaused);
      if (!ok) {
        halt(); setActive(-1); hideDots();
        wires.forEach((w) => w.classList.remove('is-live'));
        return;
      }
      if (active < 0) setActive(Math.floor((elapsed % CYCLE) / STEP));
      if (running()) play(); else halt();
    };

    // Hover: hovering a frame pauses the loop and brings that step forward; it resumes from there.
    const isMouse = (e) => e.pointerType !== 'touch';
    frames.forEach((f, i) => {
      f.addEventListener('pointerenter', (e) => {
        if (!isMouse(e) || !motionOK()) return;
        hovered = true;
        hoverStep = i;
        setActive(i);
        hideDots();
        wires.forEach((w, n) => w.classList.toggle('is-live', n === i - 1));
        sync();
      });
      f.addEventListener('pointerleave', (e) => {
        if (!isMouse(e)) return;
        hovered = false;
        if (hoverStep >= 0) { elapsed = hoverStep * STEP; hoverStep = -1; }
        sync();
      });
    });

    if (toggle) {
      toggle.addEventListener('click', () => {
        userPaused = !userPaused;
        toggle.setAttribute('aria-pressed', String(userPaused));
        sync();
      });
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        sync();
      }, { threshold: 0.15 }).observe(stage);
    }
    document.addEventListener('visibilitychange', sync);
    onMQ(mqReduce, sync);

    // Wires draw in once, after load + fonts, when the layout is final.
    introStage = () => {
      if (wired) return;
      wired = true;
      stage.classList.add('is-wired');
      if (!motionOK()) return;
      wires.forEach((w, i) => {
        const L = Math.ceil(segs[i].len);
        if (!L || !w.animate) return;
        w.style.strokeDasharray = `${L}px ${L}px`;
        const anim = w.animate(
          [{ strokeDashoffset: `${L}px` }, { strokeDashoffset: '0px' }],
          { duration: 1200, delay: 150 + i * 450, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }
        );
        anim.onfinish = () => { w.style.strokeDasharray = ''; };
      });
    };

    startStage = sync;
  }

  /* ------------------------------------------------------------------
     SECTION 2 — cards slide up one after another (their illustration
     pieces follow, staggered in CSS); the sticky counter follows the
     card that crosses the middle of the viewport.
     ------------------------------------------------------------------ */
  const cards = Array.from(document.querySelectorAll('.gcard'));
  const strip = document.querySelector('.counter__strip');
  const bars = Array.from(document.querySelectorAll('.counter__bars .bar'));

  const setCurrent = (i) => {
    if (i < 0) return;
    if (strip) strip.style.setProperty('--i', String(i));
    bars.forEach((b, j) => b.classList.toggle('is-on', j === i));
  };

  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); reveal.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    cards.forEach((c) => reveal.observe(c));

    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setCurrent(cards.indexOf(e.target)); });
    }, { rootMargin: '-48% 0px -48% 0px', threshold: 0 });
    cards.forEach((c) => spy.observe(c));
  } else {
    cards.forEach((c) => c.classList.add('is-in'));
  }
  setCurrent(0);

  /* ------------------------------------------------------------------
     LAYOUT PASSES — on load, font load and resize
     ------------------------------------------------------------------ */
  let pending = 0;
  const relayout = () => { pending = 0; layoutStage(); };
  const schedule = () => { if (!pending) pending = raf(relayout); };

  relayout();
  startStage();

  window.addEventListener('resize', schedule);
  if ('ResizeObserver' in window && stage) new ResizeObserver(schedule).observe(stage);

  let settled = false;
  const settle = () => {
    if (settled) return;
    settled = true;
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(() => { relayout(); introStage(); });
  };
  if (document.readyState === 'complete') settle();
  else {
    window.addEventListener('load', settle, { once: true });
    window.setTimeout(settle, 2500);   // never wait on slow image downloads
  }
})();
