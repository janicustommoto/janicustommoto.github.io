(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // nav: solid background after scroll
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 30);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  // mobile menu
  const burger = $('#burger'), links = $('#links');
  burger.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  $$('#links a').forEach(a => a.addEventListener('click', () => {
    links.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }));

  // hero copy animates in right away on load
  $$('.hero .reveal').forEach((el, i) => {
    el.style.transitionDelay = `${120 + i * 110}ms`;
    requestAnimationFrame(() => el.classList.add('in'));
  });

  // reveal on scroll, staggered per batch
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting).forEach((e, i) => {
        e.target.style.transitionDelay = `${Math.min(i * 90, 450)}ms`;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal:not(.in)').forEach(el => { if (!el.closest('.hero')) io.observe(el); });
  } else {
    $$('.reveal').forEach(el => el.classList.add('in'));
  }

  // muted preview videos play only while visible
  const vids = $$('video[data-auto]');
  if ('IntersectionObserver' in window && !reduce) {
    const vio = new IntersectionObserver(entries => {
      entries.forEach(e => {
        const v = e.target;
        if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); }
        else v.pause();
      });
    }, { threshold: .35 });
    vids.forEach(v => vio.observe(v));
  }

  // lightbox for photos and videos (videos play with sound)
  const lb = $('#lightbox'), body = $('#lb-body');
  const open = node => {
    body.replaceChildren(node);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#lb-close').focus();
  };
  const close = () => {
    lb.hidden = true;
    body.replaceChildren();
    document.body.style.overflow = '';
  };
  $$('[data-lightbox]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const img = new Image();
    img.src = a.getAttribute('href');
    img.alt = a.querySelector('img')?.alt || '';
    open(img);
  }));
  $$('[data-video]').forEach(b => b.addEventListener('click', () => {
    const v = document.createElement('video');
    v.src = b.dataset.video;
    v.controls = true; v.autoplay = true; v.playsInline = true;
    open(v);
  }));
  $('#lb-close').addEventListener('click', close);
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) close(); });

  // hero phone carousel: centre phone plays, sides tilt; auto-rotates, swipe, tap
  const car = $('#hero-car');
  if (car) {
    const phones = [...car.children];
    const dotsH = $('#hero-dots');
    dotsH.innerHTML = phones.map((_, i) => `<button aria-label="Video ${i + 1}"></button>`).join('');
    const hd = [...dotsH.children];
    let idx = 0, hold = 0, dragX = null, dragged = false;
    const n = phones.length, mod = i => (i + n) % n;
    const show = i => {
      idx = mod(i);
      phones.forEach((p, k) => {
        p.classList.toggle('is-active', k === idx);
        p.classList.toggle('is-prev', k === mod(idx - 1));
        p.classList.toggle('is-next', k === mod(idx + 1));
        const v = p.querySelector('video');
        if (k === idx && !reduce) { v.preload = 'auto'; v.currentTime = 0; v.play().catch(() => {}); }
        else v.pause();
        if (k === mod(idx + 1)) v.preload = 'metadata';
      });
      hd.forEach((d, k) => d.classList.toggle('on', k === idx));
    };
    const holdNow = ms => { hold = Date.now() + ms; };
    hd.forEach((d, k) => d.addEventListener('click', () => { holdNow(7000); show(k); }));
    car.addEventListener('pointerdown', e => { dragX = e.clientX; dragged = false; holdNow(7000); });
    car.addEventListener('pointerup', e => {
      if (dragX === null) return;
      const dx = e.clientX - dragX; dragX = null;
      if (Math.abs(dx) > 40) { dragged = true; show(idx + (dx < 0 ? 1 : -1)); }
    });
    car.addEventListener('pointercancel', () => { dragX = null; });
    // runs before the generic video-lightbox handler: side phone -> move it to the centre
    car.addEventListener('click', e => {
      const p = e.target.closest('.phone');
      if (!p) return;
      if (dragged || !p.classList.contains('is-active')) {
        e.stopImmediatePropagation(); e.preventDefault();
        if (!dragged) show(phones.indexOf(p));
        dragged = false;
      }
    }, true);
    car.addEventListener('mouseenter', () => { hold = Infinity; });
    car.addEventListener('mouseleave', () => holdNow(1500));
    let heroSeen = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
      heroSeen = e.isIntersecting;
      const v = phones[idx].querySelector('video');
      if (heroSeen && !reduce) v.play().catch(() => {}); else v.pause();
    }, { threshold: .2 }).observe(car);
    show(0);
    if (!reduce) setInterval(() => {
      if (!heroSeen || document.hidden || !lb.hidden || Date.now() < hold) return;
      show(idx + 1);
    }, 3200);
  }

  // swipe carousels: auto-advance while visible, pause when the user touches them, dots on phones
  $$('[data-carousel]').forEach(track => {
    const items = [...track.children];
    if (items.length < 2) return;
    const dots = document.createElement('div');
    dots.className = 'dots';
    dots.innerHTML = items.map((_, i) => `<button aria-label="Slide ${i + 1}"></button>`).join('');
    track.after(dots);
    const btns = [...dots.children];

    const scrollable = () => track.scrollWidth > track.clientWidth + 4;
    const current = () => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0, d = Infinity;
      items.forEach((el, i) => {
        const c = el.offsetLeft - track.offsetLeft + el.offsetWidth / 2;
        if (Math.abs(c - mid) < d) { d = Math.abs(c - mid); best = i; }
      });
      return best;
    };
    const go = i => {
      const el = items[(i + items.length) % items.length];
      const left = el.offsetLeft - track.offsetLeft - (track.clientWidth - el.offsetWidth) / 2;
      track.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
    };
    const paint = () => {
      dots.hidden = !scrollable();
      const c = current();
      btns.forEach((b, i) => b.classList.toggle('on', i === c));
    };
    btns.forEach((b, i) => b.addEventListener('click', () => { pause(); go(i); }));
    track.addEventListener('scroll', () => requestAnimationFrame(paint), { passive: true });
    addEventListener('resize', paint);
    paint();

    // autoplay
    let visible = false, holdUntil = 0;
    const pause = () => { holdUntil = Date.now() + 6000; };
    ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach(ev => track.addEventListener(ev, pause, { passive: true }));
    track.addEventListener('mouseenter', () => { holdUntil = Infinity; });
    track.addEventListener('mouseleave', () => { holdUntil = Date.now() + 1500; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: .4 }).observe(track);
    }
    if (!reduce) setInterval(() => {
      if (!visible || document.hidden || !lb.hidden || Date.now() < holdUntil || !scrollable()) return;
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
      go(atEnd ? 0 : current() + 1);
    }, 3200);
  });

  // reels arrows
  const row = $('#reel-row');
  $$('[data-scroll]').forEach(b => b.addEventListener('click', () => {
    row.scrollBy({ left: Number(b.dataset.scroll) * row.clientWidth * .8, behavior: 'smooth' });
  }));
})();
