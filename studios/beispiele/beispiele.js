(() => {
  const list = document.getElementById('bsps');
  const cards = [...list.children];
  const count = document.getElementById('count');
  const btns = [...document.querySelectorAll('.filter button')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Einblenden
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
  cards.forEach((c) => io ? io.observe(c) : c.classList.add('is-in'));

  // Anzahl pro Filter
  btns.forEach((b) => {
    const f = b.dataset.f; if (f === 'alle') return;
    const n = cards.filter((c) => c.dataset.tags.split(' ').includes(f)).length;
    const s = document.createElement('span'); s.textContent = n; b.append(' ', s);
  });

  const apply = (f) => {
    let n = 0;
    cards.forEach((c) => {
      const on = f === 'alle' || c.dataset.tags.split(' ').includes(f);
      c.classList.toggle('is-off', !on);
      c.classList.toggle('is-shift', on && n % 2 === 1); if (on) { c.style.setProperty('--n', n++); }
    });
    count.textContent = n === 1 ? '1 Beispiel' : n + ' Beispiele';
  };
  btns.forEach((b) => b.addEventListener('click', () => {
    btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (document.startViewTransition && !still) document.startViewTransition(() => apply(b.dataset.f));
    else apply(b.dataset.f);
  }));

  // Filter aus dem Link übernehmen, z. B. beispiele/?stil=animiert
  const wunsch = new URLSearchParams(location.search).get('stil');
  const start = btns.find((b) => b.dataset.f === wunsch) ? wunsch : 'alle';
  btns.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.f === start)));
  apply(start);
  // „Ansehen“-Kreis folgt der Maus
  document.querySelectorAll('.bsp__pic').forEach((p) => p.addEventListener('pointermove', (e) => {
    const r = p.getBoundingClientRect();
    p.style.setProperty('--cx', (e.clientX - r.left) + 'px');
    p.style.setProperty('--cy', (e.clientY - r.top) + 'px');
  }));

  // Navigation bekommt beim Scrollen Hintergrund
  const nav = document.getElementById('nav');
  if (nav) addEventListener('scroll', () => nav.classList.toggle('is-solid', scrollY > 40), { passive: true });
})();
