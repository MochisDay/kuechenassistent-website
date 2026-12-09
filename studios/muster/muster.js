(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Navigation bekommt beim Scrollen eine Linie
  const nav = $('#nav');
  if (nav) addEventListener('scroll', () => nav.classList.toggle('is-solid', scrollY > 8), { passive: true });

  // Einblenden
  const rv = $$('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach((el) => io.observe(el));
  } else rv.forEach((el) => el.classList.add('is-in'));

  // Fotos: Wenn img/<name>.jpg existiert, ersetzt es den Platzhalter
  const PH = (document.documentElement.dataset.photos || '').split(' ').filter(Boolean);
  $$('.ph[data-ph]').filter((f) => PH.includes(f.dataset.ph)).forEach((f) => {
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.onload = () => f.prepend(img);
    img.src = 'img/' + f.dataset.ph + '.jpg';
  });

  // Seite bereit: Start-Animation auslösen
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(() => document.documentElement.classList.add('is-ready')));

  // Parallax für [data-par] (nur ohne reduzierte Bewegung)
  const par = $$('[data-par]');
  if (par.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let tick = false;
    const run = () => { tick = false; const vh = innerHeight; par.forEach((el) => { const r = el.getBoundingClientRect(); const c = (r.top + r.height / 2 - vh / 2) / vh; el.style.setProperty('--par', (c * parseFloat(el.dataset.par || 40)).toFixed(1) + 'px'); }); };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  // ---------- Buchung ----------
  if (!$('#opts')) return;
  const T = window.TREAT || [
    { id: 'klassisch', name: 'Klassische Gesichtsbehandlung', min: 60, eur: 79 },
    { id: 'tiefen', name: 'Tiefenreinigung', min: 75, eur: 95 },
    { id: 'antiaging', name: 'Anti-Aging Pflege', min: 90, eur: 119 },
    { id: 'peeling', name: 'Fruchtsäure-Peeling', min: 45, eur: 59 },
    { id: 'brauen', name: 'Augenbrauen & Wimpern', min: 30, eur: 39 },
    { id: 'manikuere', name: 'Maniküre', min: 50, eur: 45 }
  ];
  const st = { step: 1, t: null, d: null, time: null };
  const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const DOW = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const last = new Date(today); last.setDate(last.getDate() + 42);
  let view = new Date(today.getFullYear(), today.getMonth(), 1);

  // gleichbleibende "Zufallszahlen" pro Datum, damit die Demo bei jedem Laden gleich aussieht
  const seed = (d, k = 0) => { const x = Math.sin(d.getFullYear() * 400 + d.getMonth() * 40 + d.getDate() + k * 97) * 10000; return x - Math.floor(x); };
  const open = (d) => { const w = d.getDay(); return w >= 2 && w <= 6; };
  const slotsFor = (d) => {
    const w = d.getDay();
    const list = w === 6 ? ['09:00', '10:30', '12:00', '13:00'] : ['10:00', '11:30', '13:00', '14:30', '16:00', '17:30'];
    return list.map((t, i) => ({ t, free: seed(d, i + 3) > 0.42 }));
  };
  const free = (d) => d >= today && d <= last && open(d) && d.getTime() !== today.getTime() && slotsFor(d).some((s) => s.free) && seed(d) > 0.18;

  // Schritt 1
  const opts = $('#opts');
  T.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'opt'; b.setAttribute('aria-pressed', 'false'); b.dataset.id = t.id;
    b.innerHTML = `<b>${t.name.replace('&', '&amp;')}</b><span>${t.min} Min.</span><i>${t.eur} €</i>`;
    b.addEventListener('click', () => { st.t = t; $$('.opt', opts).forEach((o) => o.setAttribute('aria-pressed', String(o === b))); update(); });
    opts.append(b);
  });
  const pre = new URLSearchParams(location.search).get('b');
  if (pre) { const b = $(`.opt[data-id="${pre}"]`, opts); if (b) b.click(); }

  // Schritt 2
  const grid = $('#calGrid');
  function drawCal() {
    $('#calTitle').textContent = `${MON[view.getMonth()]} ${view.getFullYear()}`;
    grid.innerHTML = DOW.map((d) => `<span class="cal__dow">${d}</span>`).join('');
    const first = (view.getDay() + 6) % 7;
    for (let i = 0; i < first; i++) grid.append(document.createElement('span'));
    const n = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let i = 1; i <= n; i++) {
      const d = new Date(view.getFullYear(), view.getMonth(), i);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'day'; b.textContent = i;
      if (free(d)) {
        b.classList.add('is-free');
        b.setAttribute('aria-label', `${WD[d.getDay()]}, ${i}. ${MON[d.getMonth()]}, freie Termine`);
        b.setAttribute('aria-pressed', String(!!st.d && st.d.getTime() === d.getTime()));
        b.addEventListener('click', () => { st.d = d; st.time = null; drawCal(); drawSlots(); update(); });
      } else { b.disabled = true; }
      grid.append(b);
    }
    $('#calPrev').disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1);
    $('#calNext').disabled = view >= new Date(last.getFullYear(), last.getMonth(), 1);
  }
  $('#calPrev').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); drawCal(); });
  $('#calNext').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); drawCal(); });

  // Schritt 3
  const slots = $('#slots');
  function drawSlots() {
    slots.innerHTML = '';
    if (!st.d) return;
    slotsFor(st.d).forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'slot'; b.textContent = s.t;
      b.setAttribute('aria-pressed', String(st.time === s.t));
      if (!s.free) { b.disabled = true; b.setAttribute('aria-label', `${s.t} Uhr, vergeben`); }
      else b.addEventListener('click', () => { st.time = s.t; drawSlots(); update(); });
      slots.append(b);
    });
  }

  // Schritt 4
  const form = $('#form');
  form.addEventListener('input', update);
  const dateTxt = () => st.d ? `${WD[st.d.getDay()]}, ${st.d.getDate()}. ${MON[st.d.getMonth()]}` : '';
  function drawSum() {
    $('#sum').innerHTML = `<div><dt>Behandlung</dt><dd>${st.t.name.replace('&', '&amp;')}</dd></div><div><dt>Termin</dt><dd>${dateTxt()}, ${st.time} Uhr</dd></div><div><dt>Dauer und Preis</dt><dd>${st.t.min} Min., ${st.t.eur} €</dd></div>`;
  }

  // Steuerung
  const next = $('#next'), back = $('#back');
  const ok = () => ({ 1: !!st.t, 2: !!st.d, 3: !!st.time, 4: form.name.value.trim().length > 1 && form.tel.value.trim().length > 4 })[st.step];
  function show(n) {
    st.step = n;
    $$('.step').forEach((s) => s.classList.toggle('is-on', +s.dataset.step === n));
    $$('.prog li').forEach((l, i) => l.classList.toggle('is-on', i < n));
    if (n === 4) drawSum();
    if (n === 5) {
      $('#doneText').textContent = `${st.t.name}, ${dateTxt()} um ${st.time} Uhr. Sie bekommen gleich eine Bestätigung per E-Mail.`;
      $('#bar').hidden = true;
    }
    const top = $('.book__head').getBoundingClientRect().top + scrollY - 80;
    if (scrollY > top) scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    update();
  }
  function update() {
    next.disabled = !ok();
    next.textContent = st.step === 4 ? 'Termin anfragen' : 'Weiter';
    back.hidden = st.step === 1;
    const info = $('#barInfo');
    const head = st.t ? `${st.t.name}${st.time ? ', ' + st.time + ' Uhr' : st.d ? ', ' + dateTxt() : ''}` : 'Noch nichts gewählt';
    info.innerHTML = `<b></b>Schritt ${Math.min(st.step, 4)} von 4`;
    info.firstChild.textContent = head;
  }
  next.addEventListener('click', () => { if (ok()) show(st.step + 1); });
  back.addEventListener('click', () => show(Math.max(1, st.step - 1)));
  form.addEventListener('submit', (e) => { e.preventDefault(); if (ok()) show(5); });

  drawCal();
  show(1);
})();
