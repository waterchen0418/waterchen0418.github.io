/* =============================================
   KV SCROLL CHAPTERS (trial)
   One video, one "window": the window morphs from full-bleed into a tilted
   photo (01), a wide strip (02) and a measured frame (03) as you scroll.
   If GSAP fails to load, nothing here runs and main.js keeps the old zoom KV.
   ============================================= */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  const $ = s => document.querySelector(s);
  const hero = $('#hero'), sticky = $('.hero-sticky');
  const frame = $('.hero__video-wrap'), video = $('#heroVideo'), overlay = $('#heroOverlay');
  if (!hero || !frame || !video) return;

  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('kv-scroll');

  const VW = 1600, VH = 900;                  // video layer's base size (16:9)
  const dimW = $('.kv-dim--w'), dimH = $('.kv-dim--h'), redline = $('.kv-redline');
  const marker = $('.kv-ruler__marker'), stops = gsap.utils.toArray('.kv-ruler__stop');

  /* x y w h: window, as fractions of the viewport. ry rz: tilt. r: corner radius.
     cx cy: point of the video to centre on. f: share of the video's width that is visible. */
  const LAYOUT = {
    // Crops keep each machine whole: jar + claw (01), the full line (02), arm + press (03)
    desktop: {
      intro: { x: 0,    y: 0,   w: 1,   h: 1,   ry: 0,  rz: 0,  r: 0,  cx: .5,   cy: .5,  f: 1,   ov: 1 },
      c1:    { x: .1,   y: .14, w: .36, h: .74, ry: 20, rz: -4, r: 16, cx: .195, cy: .47, f: .41, ov: 0 },
      c1b:   { ry: 9, rz: -2, f: .385 },
      c2:    { x: .1,   y: .12, w: .8,  h: .42, ry: 0,  rz: 0,  r: 16, cx: .5,   cy: .57, f: .7,  ov: 0 },
      c2b:   { f: .86 },
      c3:    { x: .52,  y: .21, w: .34, h: .58, ry: 0,  rz: 0,  r: 16, cx: .81,  cy: .48, f: .36, ov: 0 }
    },
    mobile: {
      intro: { x: 0,    y: 0,   w: 1,   h: 1,   ry: 0,  rz: 0,  r: 0,  cx: .45,  cy: .5,  f: 1,   ov: 1 },
      c1:    { x: .065, y: .12, w: .62, h: .38, ry: 18, rz: -4, r: 16, cx: .195, cy: .47, f: .41, ov: 0 },
      c1b:   { ry: 8, rz: -2, f: .385 },
      c2:    { x: .065, y: .13, w: .87, h: .28, ry: 0,  rz: 0,  r: 16, cx: .5,   cy: .57, f: .36, ov: 0 },
      c2b:   { f: .43 },
      c3:    { x: .14,  y: .15, w: .7,  h: .28, ry: 0,  rz: 0,  r: 16, cx: .81,  cy: .48, f: .38, ov: 0 }
    }
  };
  /* Timeline positions (total 10): when each chapter is settled, for the ruler buttons */
  const TOTAL = 10, SETTLED = [2.7, 5.9, 9];

  function build(L, reduce) {
    const S = Object.assign({}, L.intro);

    function render() {
      const W = sticky.clientWidth, H = sticky.clientHeight;
      const w = S.w * W, h = S.h * H;
      frame.style.width = w + 'px';
      frame.style.height = h + 'px';
      frame.style.borderRadius = S.r + 'px';
      frame.style.transform = `translate(${S.x * W}px, ${S.y * H}px) rotateY(${S.ry}deg) rotateZ(${S.rz}deg)`;
      // cover: never show less video than the window needs, never pan past its edge
      const vw = Math.max(w / S.f, h * VW / VH), vh = vw * VH / VW;
      const vx = Math.min(0, Math.max(w - vw, w / 2 - S.cx * vw));
      const vy = Math.min(0, Math.max(h - vh, h / 2 - S.cy * vh));
      video.style.transform = `translate(${vx}px, ${vy}px) scale(${vw / VW})`;
      overlay.style.opacity = S.ov;
    }

    // The redlines read out the frame's real size, so they stay true at any viewport
    function measure() {
      const W = sticky.clientWidth, H = sticky.clientHeight, c = L.c3;
      const w = Math.round(c.w * W), h = Math.round(c.h * H);
      redline.style.cssText = `left:${c.x * W}px;top:${c.y * H}px;width:${w}px;height:${h}px`;
      $('.kv-dim__label--w').textContent = w; $('.kv-dim__label--h').textContent = h;
    }

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      onUpdate: render,
      scrollTrigger: {
        trigger: hero,
        // Absolute layout positions, not 'top top': the site's scroll-behavior: smooth makes
        // ScrollTrigger mis-measure when it refreshes mid-page (reload or resize while scrolled)
        start: () => hero.offsetTop,
        end: () => hero.offsetTop + hero.offsetHeight - window.innerHeight,
        scrub: reduce ? true : 0.6,
        onRefresh: () => { measure(); render(); },
        onUpdate: self => {
          const t = self.progress * TOTAL;
          const now = t < 1.5 ? -1 : t < 4.4 ? 0 : t < 7.3 ? 1 : 2;
          stops.forEach((s, i) => {
            s.classList.toggle('is-active', i === now);
            if (i === now) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
          });
        }
      }
    });

    // Reduced motion: same layouts, but they switch instead of travelling
    const morph = (to, at, dur) => reduce ? tl.set(S, to, at + dur / 2) : tl.to(S, { ...to, duration: dur }, at);
    const drift = (to, at, dur) => { if (!reduce) tl.to(S, { ...to, duration: dur, ease: 'none' }, at); };
    const show = (sel, from, at, dur = .6, stagger = 0) => tl.fromTo(sel,
      reduce ? { autoAlpha: 0 } : { autoAlpha: 0, ...from },
      { autoAlpha: 1, x: 0, y: 0, duration: dur, stagger, ease: 'power2.out' }, at);
    const hide = (sel, at) => tl.to(sel, { autoAlpha: 0, ...(reduce ? {} : { y: -24 }), duration: .5, ease: 'power1.in' }, at);
    const text = id => `${id} .chapter-badge, ${id} .hero__chapter-title, ${id} .hero__chapter-sub`;

    // Intro -> 01: the KV folds down into a tilted photo, tags float up like crystals
    hide('#panelIntro', .6);
    morph(L.c1, .8, 1.4);
    show('.kv-bignum--1', { y: 60 }, 1.5, .8);
    show(text('#panel01'), { y: 40 }, 1.7, .6, .1);
    show('#panel01 .chapter-tags li', { y: 90 }, 2, .7, .12);
    show('.kv-ruler', { x: 20 }, 1.4);
    drift(L.c1b, 2.2, 1.6);
    hide('#panel01', 3.7); hide('.kv-bignum--1', 3.7);

    // 01 -> 02: photo flattens into a strip that pulls back to reveal the whole line; the axis draws itself
    morph(L.c2, 3.8, 1.4);
    show('.kv-bignum--2', { y: 60 }, 4.5, .8);
    show(text('#panel02'), { y: 40 }, 4.7, .6, .1);
    tl.fromTo('.kv-axis', { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'none' }, 4.9);
    show('#panel02 .chapter-tags li', { y: 12 }, 5.05, .35, .35);
    drift(L.c2b, 5.2, 1.5);
    hide('#panel02', 6.6); hide('.kv-bignum--2', 6.6);

    // 02 -> 03: strip squares up into a frame, then gets redlined
    morph(L.c3, 6.7, 1.3);
    show('.kv-bignum--3', { y: 60 }, 7.3, .8);
    show(text('#panel03'), { y: 40 }, 7.5, .6, .1);
    show('#panel03 .chapter-tags, #panel03 .hero__cta', { y: 24 }, 7.9, .5, .1);
    show('.kv-corner', {}, 8, .2);
    tl.fromTo(dimW, { scaleX: 0 }, { scaleX: 1, duration: .5 }, 8.1);
    tl.fromTo(dimH, { scaleY: 0 }, { scaleY: 1, duration: .5 }, 8.4);
    show('.kv-dim__label', {}, 8.7, .2);

    tl.fromTo(marker, { top: '0%' }, { top: '100%', duration: 6.3, ease: 'none' }, SETTLED[0]);
    tl.set({}, {}, TOTAL);
    measure(); render();
  }

  const mm = gsap.matchMedia();
  mm.add({
    desktop: '(min-width: 901px)', mobile: '(max-width: 900px)',
    reduce: '(prefers-reduced-motion: reduce)'
  }, ctx => build(ctx.conditions.desktop ? LAYOUT.desktop : LAYOUT.mobile, ctx.conditions.reduce));

  stops.forEach((s, i) => s.addEventListener('click', () => {
    const range = hero.offsetHeight - window.innerHeight;
    window.scrollTo({ top: hero.offsetTop + range * SETTLED[i] / TOTAL, behavior: 'smooth' });
  }));
})();
