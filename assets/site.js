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

  // reels arrows
  const row = $('#reel-row');
  $$('[data-scroll]').forEach(b => b.addEventListener('click', () => {
    row.scrollBy({ left: Number(b.dataset.scroll) * row.clientWidth * .8, behavior: 'smooth' });
  }));
})();
