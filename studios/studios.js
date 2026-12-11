/* Studios-Seite: Navigation, Einblenden, Anfrageformular */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const MAIL = 'gianluca@kuechenassistent.de';

  // Neu laden: immer oben starten, keine #anker in der Adresse
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (location.hash) { history.replaceState(null, '', location.pathname + location.search); scrollTo(0, 0); }
  addEventListener('pageshow', (e) => { if (!e.persisted) scrollTo(0, 0); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
    const t = document.getElementById(a.getAttribute('href').slice(1));
    if (!t) return;
    e.preventDefault();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    t.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    if (a.classList.contains('skip')) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  });

  const nav = $('#nav');
  const onNav = () => nav && nav.classList.toggle('is-solid', scrollY > 40);
  onNav(); addEventListener('scroll', onNav, { passive: true });

  const rv = $$('.rv');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach((el) => io.observe(el));
  } else rv.forEach((el) => el.classList.add('is-in'));


  // Collage: einfliegen, Parallax beim Scrollen, Klick vergrößert
  const cols = $$('[data-collage]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !still) {
    const io2 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io2.unobserve(e.target); } }), { threshold: 0.18 });
    cols.forEach((c) => io2.observe(c));
  } else cols.forEach((c) => c.classList.add('is-in'));
  if (!still) {
    let tick = false;
    const par = () => {
      tick = false;
      const amp = matchMedia('(max-width: 760px)').matches ? 40 : 90;
      cols.forEach((c) => {
        const r = c.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        $$('.cl', c).forEach((el) => el.style.setProperty('--py', `${(-p * amp * parseFloat(getComputedStyle(el).getPropertyValue('--d') || 1)).toFixed(1)}px`));
      });
    };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(par); } }, { passive: true });
    addEventListener('resize', par); par();
  }
  const lb = $('#lb');
  if (lb && lb.showModal) {
    const img = $('img', lb), cap = $('figcaption', lb);
    $$('.cl').forEach((b) => b.addEventListener('click', () => { const i = $('img', b); img.src = i.currentSrc || i.src; img.alt = i.alt; cap.textContent = b.dataset.cap; lb.showModal(); }));
    $('.lb__x', lb).addEventListener('click', () => lb.close());
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  }

  // Preise: Monatlich oder Einmalig
  const pk = $('.pkgs');
  if (pk) {
    pk.dataset.mode = 'abo';
    $$('.mode__b').forEach((b) => b.addEventListener('click', () => {
      pk.dataset.mode = b.dataset.mode;
      $$('.mode__b').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const h = $('.mode__hint'); if (h && b.dataset.mode === 'once') h.classList.remove('is-on');
    }));
    // Weihnachten: Einmalig-Knopf wackelt kurz, sobald die Preise sichtbar werden
    const once = $('.mode__b[data-mode="once"]'), hint = $('.mode__hint');
    if (document.documentElement.classList.contains('is-xmas') && once && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const io3 = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting || pk.dataset.mode !== 'abo') return;
        once.classList.remove('is-nudge'); void once.offsetWidth; once.classList.add('is-nudge');
        if (hint) hint.classList.add('is-on');
      }), { threshold: 0.6 });
      io3.observe($('.mode'));
    } else if (hint && document.documentElement.classList.contains('is-xmas')) hint.classList.add('is-on');
  }

  // Paket-Knopf wählt die passende Option im Formular vor
  $$('[data-pick]').forEach((a) => a.addEventListener('click', () => {
    const r = $(`#studio-form input[name="interesse"][value="${a.dataset.pick}"]`);
    if (r) r.checked = true;
    const msg = $('#studio-form textarea[name="ergebnis"]');
    if (msg && a.dataset.note) { if (!msg.value.includes(a.dataset.note)) msg.value = a.dataset.note + (msg.value ? '\n' + msg.value : ''); }
    else if (msg && pk && !msg.value) msg.value = pk.dataset.mode === 'once' ? 'Zahlweise: einmalig' : 'Zahlweise: monatlich';
  }));

  const GFORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfJbhGEd8XYLhfJD8KE7yh_JxsbWrfYzb1-xi28c9PlAv90Aw/formResponse';
  const FIELDS = { name: 'entry.1440399484', studio: 'entry.1197617573', website: 'entry.273753743', email: 'entry.257526334', telefon: 'entry.431179725', interesse: 'entry.1225658369', ergebnis: 'entry.1786814762' };
  const form = $('#studio-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('.formmsg', form);
    let bad = null;
    $$('input[required]', form).forEach((i) => { const ok = i.type === 'checkbox' ? i.checked : i.checkValidity() && i.value.trim(); i.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (!ok && !bad) bad = i; });
    if (bad) { msg.className = 'formmsg is-err'; msg.textContent = 'Bitte füllen Sie die markierten Felder aus.'; bad.focus(); return; }
    const data = Object.fromEntries(new FormData(form));
    const body = new URLSearchParams();
    Object.entries(FIELDS).forEach(([k, id]) => { if (data[k]) body.append(id, String(data[k]).slice(0, 2000)); });
    const btn = $('button[type="submit"]', form);
    btn.setAttribute('aria-busy', 'true'); btn.disabled = true; msg.className = 'formmsg'; msg.textContent = 'Wird gesendet …';
    try {
      await fetch(GFORM, { method: 'POST', mode: 'no-cors', body });
      form.reset(); msg.className = 'formmsg is-ok'; msg.textContent = 'Danke! Ich melde mich innerhalb von 24 Stunden bei Ihnen.';
    } catch {
      msg.className = 'formmsg is-err'; msg.innerHTML = `Das hat nicht geklappt. Schreiben Sie mir bitte an <a href="mailto:${MAIL}">${MAIL}</a>.`;
    } finally { btn.removeAttribute('aria-busy'); btn.disabled = false; }
  });
})();

/* 3D-Logo als Bildfolge: im Hero dreht es sich langsam, im Bereich „besonders“ beim Scrollen */
(() => {
  const seqs = document.querySelectorAll('img[data-seq]');
  if (!seqs.length || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const pad = (i) => String(i).padStart(2, '0');
  const START = 6;
  seqs.forEach((img) => {
    const base = img.dataset.seq, n = +img.dataset.n || 48;
    let frames = null, shown = START, visible = false;
    const load = () => {
      if (frames) return;
      frames = Array.from({ length: n }, (_, i) => { const im = new Image(); im.decoding = 'async'; im.src = base + pad(i) + '.webp'; return im; });
    };
    const show = (i) => {
      i = ((i % n) + n) % n;
      if (i === shown || !frames || !frames[i].complete) return;
      img.src = frames[i].src; shown = i;
    };
    new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting; if (visible) load(); }), { rootMargin: '300px 0px' }).observe(img);
    if ('auto' in img.dataset) {
      const t0 = performance.now();
      const tick = (t) => { if (visible && !document.hidden) show(START + Math.floor((t - t0) / 1000 * 10)); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
    if ('scroll' in img.dataset) {
      const sec = img.closest('section') || img;
      let raf = 0;
      const upd = () => {
        raf = 0; if (!visible) return;
        const r = sec.getBoundingClientRect(), vh = innerHeight;
        const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        show(START + Math.round(p * n * 1.25));
      };
      addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    }
  });
})();
