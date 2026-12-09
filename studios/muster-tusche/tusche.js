(() => {
  const P = window.Premium;
  const root = document.documentElement;
  const hasG = !!(window.gsap && window.ScrollTrigger);
  if (hasG) gsap.registerPlugin(ScrollTrigger);

  P.smooth();
  P.cursor();
  P.inkLinks('#0c0b0a');

  // Navigation
  const nav = document.getElementById('nav');
  const onNav = () => { nav.classList.toggle('is-solid', scrollY > 10); nav.classList.toggle('is-dark', root.classList.contains('nav-dark')); };
  addEventListener('scroll', onNav, { passive: true }); onNav();

  // Hero: Tinte im Wasser
  const narrow = matchMedia('(max-width: 899px)').matches;
  const ink = P.inkField(document.getElementById('ink'), { origin: narrow ? [0.6, 0.84] : [0.8, 0.5], guard: narrow ? [2, 0.52, 0.72] : [1, 0.56, 0.72], paper: '#ece6dc', ink: '#0c0b0a' });
  window.__ink = ink;

  // Buchstaben der Überschrift
  const word = document.querySelector('.hero__word');
  word.setAttribute('aria-label', word.textContent);
  word.innerHTML = [...word.textContent].map((c, i) => `<span class="ch" aria-hidden="true" style="--i:${i}"><span>${c}</span></span>`).join('');

  const start = () => root.classList.add('is-ready');
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(start));

  if (!hasG || P.still) {
    if (ink) ink.st.intro = 1;
    document.querySelectorAll('.ink-img').forEach((el) => el.classList.add('is-inked'));
    document.querySelectorAll('[data-fill]').forEach((el) => P.fillText(el));
    return;
  }

  if (ink) gsap.to(ink.st, { intro: narrow ? .62 : .76, duration: 3.2, ease: 'power2.out', delay: .25 });

  // Hero: beim Scrollen läuft die Tinte über die ganze Seite
  gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (s) => { if (ink) ink.st.flood = Math.max(0, Math.min(1, (s.progress - .22) * 1.7)); root.classList.toggle('nav-dark', s.progress > .55); onNav(); } } })
    .to('.hero__in', { yPercent: -14, opacity: 0, ease: 'none', duration: .24 }, 0)
    .to('.hero__hint', { opacity: 0, ease: 'none', duration: .1 }, 0)
    .to({}, { duration: .76 }, .24);

  // Arbeiten: waagrecht durch die Bilder
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    const track = document.getElementById('track');
    const dist = () => track.scrollWidth - innerWidth;
    gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '#arbeiten', start: 'top top', end: () => '+=' + dist(), pin: '.works__pin', scrub: 1, invalidateOnRefresh: true,
      onEnter: () => { root.classList.add('nav-dark'); onNav(); }, onLeaveBack: () => {} } });
  });
  document.querySelectorAll('.ink-img').forEach((el, i) => P.inkReveal(el, { ox: [.2, .8, .5, .3][i % 4], oy: [.3, .6, .4, .7][i % 4], dur: 1700 }));

  // Haltung: Text füllt sich
  document.querySelectorAll('[data-fill]').forEach((el) => P.fillText(el));

  // Ablauf: aktiver Schritt und Bild
  const pics = [...document.querySelectorAll('.flow__pic')];
  document.querySelectorAll('.flow__steps li').forEach((li) => {
    ScrollTrigger.create({ trigger: li, start: 'top 62%', end: 'bottom 62%',
      onToggle: (s) => { if (!s.isActive) return;
        document.querySelectorAll('.flow__steps li').forEach((x) => x.classList.toggle('is-on', x === li));
        const n = +li.dataset.step; pics.forEach((p) => p.classList.toggle('is-on', (n >= 3 ? 3 : 1) === +p.dataset.pic)); } });
  });

  // Navigation hell oder dunkel je nach Abschnitt
  [['.works', true], ['.say', true], ['.flow', true], ['.price', false], ['.visit', false], ['.end', true]].forEach(([s, dark]) => {
    ScrollTrigger.create({ trigger: s, start: 'top 40px', end: 'bottom 40px', onToggle: (st) => { if (st.isActive) { root.classList.toggle('nav-dark', dark); onNav(); } } });
  });

  // Schluss: helle Tinte auf Schwarz
  const ink2 = P.inkField(document.getElementById('ink2'), { origin: [0.5, 0.5], paper: '#0c0b0a', ink: '#2a2622' });
  if (ink2) ScrollTrigger.create({ trigger: '.end', start: 'top 70%', once: true, onEnter: () => gsap.to(ink2.st, { intro: 1.3, duration: 4, ease: 'power2.out' }) });

  // Preise: Zeilen ziehen sich auf
  gsap.from('.price__list > div', { scaleX: 0, transformOrigin: '0 50%', opacity: 0, duration: 1.1, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: '.price__list', start: 'top 80%' } });
  gsap.from('.price h2, .visit h2', { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.price', start: 'top 75%' } });
  gsap.from('.end h2', { yPercent: 30, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.end', start: 'top 65%' } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
