{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Menu
  const nav = $('#menu'), burger = $('.burger'), sub = $('.has-sub'), subBtn = $('.sub-toggle');
  const setSub = on => { sub.classList.toggle('open', on); subBtn.setAttribute('aria-expanded', on); };
  const setMenu = on => { nav.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); document.body.style.overflow = on ? 'hidden' : ''; if (!on) setSub(false); };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  subBtn.addEventListener('click', () => setSub(!sub.classList.contains('open')));
  document.addEventListener('click', e => { if (!sub.contains(e.target)) setSub(false); if (e.target.closest('#menu a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const back = sub.classList.contains('open') ? subBtn : nav.classList.contains('open') ? burger : null; setMenu(false); back?.focus(); } });
  matchMedia('(min-width: 1001px)').addEventListener('change', () => setMenu(false));

  // Sections grow in as they come into view
  const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(el => seen.observe(el));

  // Hero slideshow
  $$('[data-slider]').forEach(box => {
    const slides = $$('.slide', box), dots = $$('.dot', box), pause = $('.pause', box);
    let at = 0, stopped = calm;
    const show = n => { at = (n + slides.length) % slides.length; [slides, dots].forEach(g => g.forEach((el, i) => el.classList.toggle('on', i === at))); };
    const paint = () => { box.classList.toggle('paused', stopped); pause.setAttribute('aria-label', stopped ? 'Play slideshow' : 'Pause slideshow'); };
    pause.addEventListener('click', () => { stopped = !stopped; paint(); });
    dots.forEach((d, i) => d.addEventListener('click', () => { show(i); stopped = true; paint(); }));
    paint();
    setInterval(() => { if (!stopped && !document.hidden) show(at + 1); }, 5500);
  });

  // Drawing to finished design
  $$('[data-compare]').forEach(box => { const r = $('input', box); r.addEventListener('input', () => box.style.setProperty('--at', r.value + '%')); });

  // Photo viewer
  const lb = $('.lightbox'), big = $('img', lb);
  let set = [], pos = 0;
  const open = n => { pos = (n + set.length) % set.length; big.src = set[pos].dataset.full; big.alt = $('img', set[pos]).alt; };
  document.addEventListener('click', e => {
    const z = e.target.closest('.zoom'); if (!z) return;
    set = $$('.zoom', z.closest('section')); open(set.indexOf(z)); lb.showModal();
  });
  $('.prev', lb).addEventListener('click', () => open(pos - 1));
  $('.next', lb).addEventListener('click', () => open(pos + 1));
  $('.close', lb).addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') open(pos - 1); if (e.key === 'ArrowRight') open(pos + 1); });

  // Back to top
  const up = $('.to-top');
  addEventListener('scroll', () => up.classList.toggle('on', scrollY > 700), { passive: true });
  up.addEventListener('click', () => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }));

  // Contact form
  $$('[data-contact]').forEach(form => form.addEventListener('submit', async e => {
    e.preventDefault();
    const out = $('.status', form), btn = $('button', form);
    const say = (t, bad) => { out.textContent = t; out.classList.toggle('bad', !!bad); };
    if ('preview' in form.dataset || location.hostname.endsWith('.github.io')) return say('This is a preview, so nothing was sent. The form sends once the site is live.');
    btn.disabled = true; say('Sending…');
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      const j = await res.json();
      if (j.ok) form.reset();
      say(j.message, !j.ok);
    } catch { say('The message was not sent. Check your connection and try again.', true); }
    btn.disabled = false;
  }));

  // Preview only: all pages live in one file and the address after # picks one
  const views = $$('[data-page]');
  if (views.length) {
    const go = first => {
      const id = location.hash.slice(1) || 'home', v = views.find(x => x.dataset.page === id);
      if (!v) return;
      views.forEach(x => x.hidden = x !== v);
      $$('header [data-to]').forEach(a => a.dataset.to === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
      subBtn.classList.toggle('active', !!$(`#sub [data-to="${id}"]`));
      if (!first) scrollTo({ top: 0, behavior: 'instant' });
    };
    addEventListener('hashchange', () => go()); go(true);
  }
}
