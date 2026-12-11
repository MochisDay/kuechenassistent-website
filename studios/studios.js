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
    if (r) { r.checked = true; const f = $('#studio-form'); if (f && f.schritte) f.schritte.go(1, false); }
    const msg = $('#studio-form textarea[name="ergebnis"]');
    if (msg && a.dataset.note) { if (!msg.value.includes(a.dataset.note)) msg.value = a.dataset.note + (msg.value ? '\n' + msg.value : ''); }
    else if (msg && pk && !msg.value && a.dataset.pick !== 'Besondere Seite') msg.value = pk.dataset.mode === 'once' ? 'Zahlweise: einmalig' : 'Zahlweise: monatlich';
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
    if (bad) { if (form.schritte) form.schritte.go(form.schritte.stepOf(bad), false); msg.className = 'formmsg is-err'; msg.textContent = 'Bitte füllen Sie die markierten Felder aus.'; bad.focus(); return; }
    const data = Object.fromEntries(new FormData(form));
    // Besondere Seite: im Google-Formular als „Website und Buchungsseite“ mit Vermerk in der Nachricht
    if (data.interesse === 'Besondere Seite') { data.interesse = 'Website und Buchungsseite'; data.ergebnis = 'Besonderes Projekt: Website mit 3D oder Animation' + (data.ergebnis ? '\n' + data.ergebnis : ''); }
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

/* 3D-Logo als Bildfolge auf Canvas (wie bei Ivo): Bilder vorab dekodiert, Winkel gleitet weich nach.
   Hero-Karte dreht sich langsam von selbst, im Bereich „besonders“ dreht es sich beim Scrollen. */
(() => {
  const seqs = document.querySelectorAll('img[data-seq]');
  if (!seqs.length || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const small = matchMedia('(max-width: 760px)').matches;
  seqs.forEach((img) => {
    const base = img.dataset.seq, N = +img.dataset.n, digits = +(img.dataset.d || 2);
    const step = !('auto' in img.dataset) && small ? 2 : 1;      // Handy: jedes 2. Bild reicht
    const n = Math.ceil(N / step), start = Math.round((+img.dataset.start || 0) / step);
    const frames = new Array(n);
    const cv = document.createElement('canvas');
    cv.className = img.className; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', img.alt || '');
    const ctx = cv.getContext('2d');
    let loading = false, visible = false, shown = -1, ready = false;
    const url = (k) => base + String(k * step).padStart(digits, '0') + '.webp';
    const get = (k) => new Promise((res) => {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => { frames[k] = im; res(); });
      im.onerror = res; im.src = url(k);
    });
    const load = async () => {
      if (loading) return; loading = true;
      await get(start);
      img.replaceWith(cv); io.unobserve(img); io.observe(cv); visible = true; size(); draw(start, true);
      const order = []; for (let k = 0; k < n; k += 4) order.push(k); for (let k = 0; k < n; k++) if (k % 4) order.push(k);
      for (let i = 0; i < order.length; i += 6) await Promise.all(order.slice(i, i + 6).filter((k) => !frames[k]).map(get));
      ready = true; t0 = performance.now();
    };
    const size = () => { const w = Math.round(cv.getBoundingClientRect().width * Math.min(2, devicePixelRatio || 1)) || 480; if (cv.width !== w) { cv.width = cv.height = w; shown = -1; } };
    const nearest = (k) => { for (let d = 0; d < n; d++) { const a = frames[(k + d) % n], b = frames[(k - d + n) % n]; if (a) return a; if (b) return b; } return null; };
    const draw = (k, force) => {
      k = ((k % n) + n) % n; if (k === shown && !force) return;
      const im = frames[k] || nearest(k); if (!im) return;
      ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(im, 0, 0, cv.width, cv.height); shown = k;
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.target.isConnected) return; visible = e.isIntersecting; if (visible) load(); }), { rootMargin: '400px 0px' });
    io.observe(img);
    addEventListener('resize', () => { if (cv.isConnected) { size(); draw(shown < 0 ? start : shown, true); } }, { passive: true });
    const sec = img.closest('section');
    const auto = 'auto' in img.dataset;
    let angle = null, t0 = 0;
    const tick = (t) => {
      requestAnimationFrame(tick);
      if (!visible || !cv.isConnected || document.hidden) return;
      let target;
      if (auto) { if (!ready) return; target = start / n * 360 + (t - t0) / 1000 * 45; }   // erst drehen, wenn alle Bilder da sind; 45 Grad pro Sekunde
      else {
        const r = sec.getBoundingClientRect(), vh = innerHeight;
        const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        target = start / n * 360 + p * 450;                            // 1,25 Umdrehungen durch den Bereich
      }
      if (angle === null || auto) angle = target; else { angle += (target - angle) * 0.12; if (Math.abs(target - angle) < 0.05) angle = target; }
      draw(Math.round(angle / 360 * n));
    };
    requestAnimationFrame(tick);
  });
})();
