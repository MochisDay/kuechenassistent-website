/* Studio-Baukasten: kit.js
   Alles wird über Attribute im HTML eingeschaltet. Nichts davon braucht externe Dienste.
   window.SITE (optional, vor kit.js setzen):
     { treat: [{id, name, min, eur}], open: [2,3,4,5,6], slots: { wd: ['10:00', …], sa: ['09:00', …] },
       item: 'Leistung', intro: true }
*/
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const SITE = window.SITE || {};
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} } };

  // ---------- Text in Wörter teilen: [data-split] ----------
  $$('[data-split]').forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.append(w); return; }
            const o = document.createElement('span'); o.className = 'w';
            const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--i', i++);
            o.append(s); frag.append(o);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  });

  // ---------- Intro (einmal pro Sitzung): #intro ----------
  const intro = $('#intro');
  const ready = () => requestAnimationFrame(() => root.classList.add('is-ready'));
  const loaded = Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    ...$$('img[data-wait]').map((im) => im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; }))
  ]);
  if (intro && !still && !store.get('intro-' + location.pathname) && !root.classList.contains('no-intro')) {
    root.classList.add('has-intro');
    const dur = parseFloat(intro.dataset.dur || 1700);
    const count = $('[data-count]', intro);
    const t0 = performance.now();
    const from = parseFloat(count ? count.dataset.from || 0 : 0), to = parseFloat(count ? count.dataset.to || 100 : 100), dec = count ? +(count.dataset.dec || 0) : 0;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      intro.style.setProperty('--k', e.toFixed(4));
      if (count) count.textContent = (from + (to - from) * e).toFixed(dec).replace('.', ',');
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    Promise.all([loaded, new Promise((r) => setTimeout(r, dur + 150))]).then(() => {
      intro.classList.add('is-out');
      store.set('intro-' + location.pathname, '1');
      setTimeout(() => { ready(); }, 260);
      setTimeout(() => { intro.remove(); root.classList.remove('has-intro'); }, 1200);
    });
  } else {
    if (intro) intro.remove();
    loaded.then(ready);
  }

  // ---------- Navigation ----------
  const nav = $('#nav');
  if (nav) addEventListener('scroll', () => nav.classList.toggle('is-solid', scrollY > 8), { passive: true });

  // ---------- Einblenden: .rv ----------
  const rv = $$('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    rv.forEach((el) => io.observe(el));
  } else rv.forEach((el) => el.classList.add('is-in'));

  // ---------- Scroll-Werte: --sp (Seite 0..1), [data-par] (Parallax px), [data-prog] (--p 0..1 im Bild) ----------
  const par = $$('[data-par]'), prog = $$('[data-prog]'), track = $$('[data-track]');
  const doc = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  let tick = false;
  const run = () => {
    tick = false;
    const vh = innerHeight;
    root.style.setProperty('--sp', (scrollY / doc()).toFixed(4));
    if (!still) par.forEach((el) => { const r = el.getBoundingClientRect(); const c = (r.top + r.height / 2 - vh / 2) / vh; el.style.setProperty('--par', (c * parseFloat(el.dataset.par || 40)).toFixed(1) + 'px'); });
    prog.forEach((el) => { const r = el.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))); el.style.setProperty('--p', p.toFixed(4)); });
    track.forEach((el) => { const r = el.getBoundingClientRect(); el.style.setProperty('--x', ((r.top - vh) * parseFloat(el.dataset.track || .4)).toFixed(1) + 'px'); });
    $$('[data-readout]').forEach((el) => { const a = parseFloat(el.dataset.from || 0), b = parseFloat(el.dataset.to || 100), d = +(el.dataset.dec || 0); el.textContent = (a + (b - a) * scrollY / doc()).toFixed(d).replace('.', ','); });
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
  addEventListener('resize', run);
  run();

  // ---------- Magnet-Buttons: [data-magnet] ----------
  if (!still && matchMedia('(hover: hover)').matches) {
    $$('[data-magnet]').forEach((b) => {
      b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px'); b.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * .28).toFixed(1) + 'px'); });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }

  // ---------- Anker ohne # in der Adresse ----------
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const t = document.getElementById(a.getAttribute('href').slice(1));
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
  });

  // ---------- Buchung (nur wenn #opts existiert) ----------
  if (!$('#opts')) return;
  const T = SITE.treat || [];
  const ITEM = SITE.item || 'Leistung';
  const OPEN = SITE.open || [2, 3, 4, 5, 6];
  const SL = SITE.slots || { wd: ['10:00', '11:30', '13:00', '14:30', '16:00', '17:30'], sa: ['09:00', '10:30', '12:00', '13:00'] };
  const st = { step: 1, t: null, d: null, time: null };
  const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const DOW = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const last = new Date(today); last.setDate(last.getDate() + 42);
  let view = new Date(today.getFullYear(), today.getMonth(), 1);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  // gleichbleibende "Zufallszahlen" pro Datum, damit die Demo bei jedem Laden gleich aussieht
  const seed = (d, k = 0) => { const x = Math.sin(d.getFullYear() * 400 + d.getMonth() * 40 + d.getDate() + k * 97) * 10000; return x - Math.floor(x); };
  const open = (d) => OPEN.includes(d.getDay());
  const slotsFor = (d) => (d.getDay() === 6 ? SL.sa : SL.wd).map((t, i) => ({ t, free: seed(d, i + 3) > 0.42 }));
  const free = (d) => d >= today && d <= last && open(d) && d.getTime() !== today.getTime() && slotsFor(d).some((s) => s.free) && seed(d) > 0.18;

  const opts = $('#opts');
  T.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'opt'; b.setAttribute('aria-pressed', 'false'); b.dataset.id = t.id;
    b.innerHTML = `<b>${esc(t.name)}</b>${t.note ? `<small>${esc(t.note)}</small>` : ''}<span>${t.dur || t.min + ' Min.'}</span><i>${t.price || t.eur + ' €'}</i>`;
    b.addEventListener('click', () => { st.t = t; $$('.opt', opts).forEach((o) => o.setAttribute('aria-pressed', String(o === b))); update(); });
    opts.append(b);
  });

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
      } else b.disabled = true;
      grid.append(b);
    }
    $('#calPrev').disabled = view <= new Date(today.getFullYear(), today.getMonth(), 1);
    $('#calNext').disabled = view >= new Date(last.getFullYear(), last.getMonth(), 1);
  }
  $('#calPrev').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); drawCal(); });
  $('#calNext').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); drawCal(); });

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

  const form = $('#form');
  form.addEventListener('input', update);
  const dateTxt = () => st.d ? `${WD[st.d.getDay()]}, ${st.d.getDate()}. ${MON[st.d.getMonth()]}` : '';
  const drawSum = () => { $('#sum').innerHTML = `<div><dt>${ITEM}</dt><dd>${esc(st.t.name)}</dd></div><div><dt>Termin</dt><dd>${dateTxt()}, ${st.time} Uhr</dd></div><div><dt>Dauer und Preis</dt><dd>${st.t.dur || st.t.min + ' Min.'}, ${st.t.price || st.t.eur + ' €'}</dd></div>`; };

  const next = $('#next'), back = $('#back');
  const ok = () => ({ 1: !!st.t, 2: !!st.d, 3: !!st.time, 4: form.name.value.trim().length > 1 && form.tel.value.trim().length > 4 })[st.step];
  function show(n) {
    st.step = n;
    root.style.setProperty('--step', n);
    $$('.step').forEach((s) => s.classList.toggle('is-on', +s.dataset.step === n));
    $$('.prog li').forEach((l, i) => l.classList.toggle('is-on', i < n));
    if (n === 4) drawSum();
    if (n === 5) {
      $('#doneText').textContent = `${st.t.name}, ${dateTxt()} um ${st.time} Uhr. Sie bekommen gleich eine Bestätigung per E-Mail.`;
      $('#bar').hidden = true;
    }
    const top = $('.book__head').getBoundingClientRect().top + scrollY - 80;
    if (scrollY > top) scrollTo({ top, behavior: still ? 'auto' : 'smooth' });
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
  const pre = new URLSearchParams(location.search).get('b');
  if (pre) { const b = $(`.opt[data-id="${pre}"]`, opts); if (b) b.click(); }
})();
