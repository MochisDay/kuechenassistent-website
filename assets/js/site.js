/* Küchenassistent · Website-Skript */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = (n) => String(n).padStart(2, '0');

  /* Navigation: fester Hintergrund nach dem Hero-Anfang */
  const nav = $('#nav');
  const onNav = () => nav && nav.classList.toggle('is-solid', scrollY > 40);
  addEventListener('scroll', onNav, { passive: true }); onNav();

  /* Entwurf: drei Überschriften zum Vergleichen (nur mit ?entwurf in der Adresse) */
  const HEADLINES = [
    'Ihr Studio hat zu. Ihre Website nicht.',
    'Jede Anfrage beantwortet. Auch sonntags um 21 Uhr.',
    'Feierabend für Sie. Nicht für Ihre Kunden.'
  ];
  const h1 = $('[data-headline]');
  const bar = $('#draftbar');
  if (bar && (/entwurf/.test(location.search) || 'draft' in root.dataset)) {
    bar.hidden = false;
    $$('button', bar).forEach((b) => b.addEventListener('click', () => {
      h1.textContent = HEADLINES[+b.dataset.h];
      $$('button', bar).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
  }

  /* Hero-Chat: Nachrichten erscheinen nacheinander, mit Tipp-Punkten */
  const log = $('#hero-chat');
  if (log && !reduce) {
    const msgs = [...log.children].map((li) => li.cloneNode(true));
    const typing = document.createElement('li');
    typing.className = 'msg msg--out msg--typing'; typing.setAttribute('aria-hidden', 'true');
    typing.innerHTML = '<i></i><i></i><i></i>';
    let visible = true;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(log);
    (async () => {
      for (;;) {
        log.replaceChildren();
        await wait(700);
        for (const m of msgs) {
          while (!visible || document.hidden) await wait(400);
          if (m.classList.contains('msg--out')) { log.append(typing); await wait(1400); typing.remove(); }
          log.append(m.cloneNode(true));
          await wait(m.classList.contains('msg--out') ? 2600 : 1200);
        }
        await wait(6000);
      }
    })();
  }

  /* Szene: ein Wochenende, gesteuert vom Scrollen */
  const scene = $('#szene');
  if (scene) {
    const stage = $('.scene__stage', scene);
    const elDay = $('#sc-day'), elTime = $('#sc-time'), pill = $('#sc-pill'), cap = $('#sc-caption'), inbox = $('#sc-inbox'), feed = $('#sc-feed');
    const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
    const T = (d, h, m) => d * 1440 + h * 60 + m; // Minuten ab Montag 0:00
    // Fortschritt → Wochenzeit
    const KEYS = [
      [0.00, T(4, 17, 30)], [0.06, T(4, 17, 58)], [0.10, T(4, 18, 0)], [0.18, T(4, 21, 12)], [0.30, T(4, 21, 17)],
      [0.36, T(5, 22, 38)], [0.48, T(5, 22, 43)], [0.54, T(6, 20, 12)], [0.74, T(6, 20, 18)],
      [0.82, T(7, 8, 59)], [1.00, T(7, 8, 59)]
    ];
    const CAPS = [
      [0.00, 'Freitag, kurz vor Feierabend. Das Team ist noch im Haus.'],
      [0.10, 'Feierabend. Die Ausstellung ist zu, die Website bleibt online.'],
      [0.18, 'Freitagabend. Am Esstisch wird geplant, die erste Frage kommt rein.'],
      [0.36, 'Samstagabend. Viele schauen erst, wenn der Laden längst zu hat.'],
      [0.54, 'Sonntagabend. Jemand möchte einen Termin, und zwar jetzt.'],
      [0.82, 'Montagmorgen. Alles liegt sortiert in Ihrem Postfach.']
    ];
    const timeAt = (p) => {
      for (let i = 1; i < KEYS.length; i++) {
        const [p1, t1] = KEYS[i], [p0, t0] = KEYS[i - 1];
        if (p <= p1) return t0 + (t1 - t0) * ((p - p0) / (p1 - p0));
      }
      return KEYS[KEYS.length - 1][1];
    };
    const ramp = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
    const items = $$('[data-at]', feed);
    const cards = $$('.feed__item', feed);
    let lastCap = '', ticking = false;

    const render = () => {
      ticking = false;
      const r = scene.getBoundingClientRect();
      const total = scene.offsetHeight - innerHeight;
      const p = clamp(-r.top / total, 0, 1);
      const night = ramp(p, 0.05, 0.16) * (1 - 0.6 * ramp(p, 0.76, 0.86));
      const t = Math.round(timeAt(p));
      const day = Math.floor(t / 1440) % 7, mins = t % 1440;
      elDay.textContent = DAYS[day];
      elTime.textContent = `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

      const open = t < T(4, 18, 0);
      const bot = p >= 0.18;
      pill.classList.toggle('is-closed', !open && !bot);
      pill.classList.toggle('is-bot', !open && bot);
      pill.textContent = open ? 'Ausstellung geöffnet' : (bot ? 'Geschlossen · Assistent antwortet' : 'Ausstellung geschlossen');

      let c = CAPS[0][1];
      for (const [cp, txt] of CAPS) if (p >= cp) c = txt;
      if (c !== lastCap) { cap.textContent = c; lastCap = c; }

      items.forEach((el) => el.classList.toggle('is-on', p >= +el.dataset.at));
      const onCards = cards.filter((el) => el.classList.contains('is-on'));
      cards.forEach((el) => { const i = onCards.indexOf(el); el.classList.toggle('is-old', i > -1 && i < onCards.length - 1); el.classList.toggle('is-prev', i > -1 && i === onCards.length - 2); });
      const done = p >= 0.82;
      inbox.classList.toggle('is-on', done);
      feed.classList.toggle('is-done', done);

      // Licht: Bildschirmschein, wenn gerade eine Nachricht beantwortet wird
      const glow = Math.max(0, ...items.map((el) => { const a = +el.dataset.at; return p >= a ? 1 - ramp(p, a + 0.02, a + 0.14) : 0; }));
      stage.style.setProperty('--p', p.toFixed(4));
      stage.style.setProperty('--n', night.toFixed(3));
      stage.style.setProperty('--g', (Math.max(glow, 0.45) * night).toFixed(3));
      $('#sc-bar').style.setProperty('--p', p.toFixed(4));
    };
    if (!reduce) {
      addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(render); } }, { passive: true });
      addEventListener('resize', render);
      render();
    } else {
      items.forEach((el) => el.classList.add('is-on')); inbox.classList.add('is-on');
      stage.style.setProperty('--n', '0.8');
      elDay.textContent = 'Sonntag'; elTime.textContent = '20:14';
      pill.textContent = 'Geschlossen · Assistent antwortet'; pill.classList.add('is-bot');
    }
  }

  /* Lücken-Rechner: eine große Zahl, sieben Balken zum Ziehen */
  const calc = $('.calc');
  if (calc) {
    const wrap = $('.calc-wrap');
    const D = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
    const DL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
    const PRESETS = {
      a: [[9, 18], [9, 18], [9, 18], [9, 18], [9, 18], [10, 14], null],
      b: [[10, 19], [10, 19], [10, 19], [10, 19], [10, 19], [10, 16], null],
      c: [null, [9, 18], [9, 18], [9, 18], [9, 18], [9, 13], null]
    };
    const state = D.map(() => ({ on: true, f: 9, t: 18 }));
    const lunch = { on: false, f: 13, t: 14 };

    const mkRange = (label, get, set) => {
      const r = document.createElement('div'); r.className = 'rng';
      r.innerHTML = `<div class="rng__track"><div class="rng__fill"></div></div><div class="rng__ticks"></div>` +
        `<input type="range" min="0" max="24" step="1" aria-label="${label} von"><input type="range" min="0" max="24" step="1" aria-label="${label} bis">`;
      const [a, b] = $$('input', r);
      const paint = () => { const v = get(); a.value = v.f; b.value = v.t; r.style.setProperty('--a', `${v.f / 24 * 100}%`); r.style.setProperty('--b', `${v.t / 24 * 100}%`); a.setAttribute('aria-valuetext', `${v.f} Uhr`); b.setAttribute('aria-valuetext', `${v.t} Uhr`); };
      a.addEventListener('input', () => { const v = get(); set({ f: Math.min(+a.value, v.t - 1), t: v.t }); clearPreset(); update(); });
      b.addEventListener('input', () => { const v = get(); set({ f: v.f, t: Math.max(+b.value, v.f + 1) }); clearPreset(); update(); });
      r.paint = paint; return r;
    };
    const clearPreset = () => $$('[data-preset]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    const list = $('#calc-days');
    const rows = D.map((d, i) => {
      const li = document.createElement('li'); li.className = 'day';
      const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'day__tg'; tg.textContent = d; tg.setAttribute('aria-label', `${DL[i]} geöffnet`);
      const rng = mkRange(DL[i], () => state[i], (v) => { state[i].f = v.f; state[i].t = v.t; });
      const t = document.createElement('span'); t.className = 'day__t';
      tg.addEventListener('click', () => { state[i].on = !state[i].on; clearPreset(); update(); });
      li.append(tg, rng, t); list.append(li);
      return { li, tg, rng, t };
    });
    const lunchRow = document.createElement('div'); lunchRow.className = 'lunch';
    const lunchBtn = document.createElement('button'); lunchBtn.type = 'button'; lunchBtn.className = 'mini-toggle'; lunchBtn.textContent = 'Pause'; lunchBtn.setAttribute('aria-label', 'Mittagspause');
    const lunchRng = mkRange('Mittagspause', () => lunch, (v) => { lunch.f = v.f; lunch.t = v.t; });
    const lunchT = document.createElement('span'); lunchT.className = 'lunch__t';
    lunchRow.append(lunchBtn, lunchRng, lunchT);
    list.after(lunchRow);
    lunchBtn.addEventListener('click', () => { lunch.on = !lunch.on; update(); });

    const openMap = () => state.map((s) => Array.from({ length: 24 }, (_, h) => s.on && h >= s.f && h < s.t && !(lunch.on && h >= lunch.f && h < lunch.t)));
    const fmt = (h) => `${pad(h)}:00`;
    const fmtWait = (m) => { const h = Math.floor(m / 60), mm = m % 60; return h ? `${h} Std.${mm ? ` ${mm} Min.` : ''}` : `${mm} Min.`; };
    let shownClosed = null;
    function countTo(el, to) {
      if (reduce || shownClosed === null) { el.textContent = to; shownClosed = to; return; }
      const from = shownClosed, t0 = performance.now(); shownClosed = to;
      const tick = (t) => { const k = Math.min(1, (t - t0) / 500); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
    function update() {
      const map = openMap();
      rows.forEach((r, i) => {
        const s = state[i];
        r.li.classList.toggle('is-off', !s.on);
        r.tg.setAttribute('aria-pressed', String(s.on));
        r.rng.paint();
        r.t.textContent = s.on ? `${s.f}–${s.t} Uhr` : 'zu';
      });
      lunchRng.paint();
      lunchBtn.setAttribute('aria-pressed', String(lunch.on));
      lunchRow.classList.toggle('is-on', lunch.on);
      lunchT.textContent = lunch.on ? `${lunch.f}–${lunch.t} Uhr` : 'keine';
      const open = map.flat().filter(Boolean).length, closed = 168 - open;
      countTo($('#calc-closed'), closed);
      $('#calc-closed-label').textContent = calc.classList.contains('is-bot') ? 'pro Woche antwortet jetzt Ihr Assistent, sofort und in Ihrem Namen.' : 'pro Woche antwortet bei Ihnen niemand.';
      moments(map);
    }
    const setPreset = (key) => {
      PRESETS[key].forEach((v, i) => { state[i].on = !!v; if (v) { state[i].f = v[0]; state[i].t = v[1]; } });
      $$('[data-preset]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.preset === key)));
      update();
    };
    $$('[data-preset]').forEach((b) => b.addEventListener('click', () => setPreset(b.dataset.preset)));

    // Beispiel-Momente in geschlossenen Zeiten, mit Wartezeit bis zur nächsten Öffnung
    const CANDIDATES = [[1, 20, 37, 'Frage zu einer Inselküche'], [5, 21, 48, 'Bitte um Rückruf'], [6, 20, 14, 'Terminwunsch für nächste Woche'], [4, 19, 12, 'Frage zu Lieferzeiten'], [6, 11, 5, 'Frage zu Ausstellungsgeräten'], [2, 22, 30, 'Frage zum Aufmaß']];
    function moments(map) {
      const ol = $('#calc-moments'); ol.replaceChildren();
      const isOpenAt = (min) => { const m = ((min % 10080) + 10080) % 10080; return map[Math.floor(m / 1440)][Math.floor((m % 1440) / 60)]; };
      const anyOpen = map.some((d) => d.some(Boolean));
      CANDIDATES.filter(([d, h]) => !map[d][h]).slice(0, 3).forEach(([d, h, m, what]) => {
        const start = d * 1440 + h * 60 + m;
        let w = 0; if (anyOpen) { while (!isOpenAt(start + w) && w < 10080) w++; }
        const n = (start + w) % 10080, nd = Math.floor(n / 1440), nm = n % 1440;
        const li = document.createElement('li'); li.className = 'moment';
        li.innerHTML = `<p class="moment__t">${DL[d]}, ${pad(h)}:${pad(m)} Uhr</p><p class="moment__q">${what}</p>` +
          `<p class="moment__wait">${anyOpen ? `Wartet ${fmtWait(w)}, bis ${DL[nd]} ${pad(Math.floor(nm / 60))}:${pad(nm % 60)} Uhr` : 'Bekommt keine Antwort'}</p>` +
          `<p class="moment__bot">Mit Assistent: Antwort in Sekunden</p>`;
        ol.append(li);
      });
    }

    const toggle = $('#calc-toggle');
    toggle.addEventListener('click', () => {
      const on = toggle.getAttribute('aria-pressed') !== 'true';
      toggle.setAttribute('aria-pressed', String(on));
      // Welle im Uhrzeigersinn, von innen nach außen
      calc.classList.toggle('is-bot', on); wrap.classList.toggle('is-bot', on);
      update();
    });
    setPreset('a');

    window.__calcSummary = () => {
      const map = openMap(), open = map.flat().filter(Boolean).length;
      const lines = D.map((d, i) => `${d}: ${state[i].on ? `${state[i].f}–${state[i].t} Uhr` : 'geschlossen'}`);
      return `Öffnungszeiten: ${lines.join(', ')}${lunch.on ? `, Mittagspause ${lunch.f}–${lunch.t} Uhr` : ''}. Geöffnet: ${open} Std./Woche, ohne Antwort: ${168 - open} Std./Woche.`;
    };
  }

  /* Formulare: gehen an ein Google-Formular (Antworten landen bei uns als E-Mail-Benachrichtigung) */
  const GFORM = 'https://docs.google.com/forms/d/e/1FAIpQLSf83OKRmsZmGSLpZP1vm_ZwDfrNvgHIAPWkcp1P-pCmt0Aepg/formResponse';
  const FIELDS = { art: 'entry.1900915883', name: 'entry.1615769956', studio: 'entry.12793378', website: 'entry.1752055690', email: 'entry.521588964', telefon: 'entry.1444289335', interesse: 'entry.1207667405', ergebnis: 'entry.1444918047' };
  const MAIL = 'gianluca@kuechenassistent.de';
  const handle = (form, art, extra) => form && form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('.formmsg', form);
    let bad = null;
    $$('input[required]', form).forEach((i) => { const ok = i.type === 'checkbox' ? i.checked : i.checkValidity() && i.value.trim(); i.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (!ok && !bad) bad = i; });
    if (bad) { msg.className = 'formmsg is-err'; msg.textContent = 'Bitte füllen Sie die markierten Felder aus.'; bad.focus(); form.dispatchEvent(new CustomEvent('formresult', { detail: 'err' })); return; }
    const data = Object.fromEntries(new FormData(form));
    data.art = art;
    if (extra) data.ergebnis = extra();
    const body = new URLSearchParams();
    Object.entries(FIELDS).forEach(([k, id]) => { if (data[k]) body.append(id, String(data[k]).slice(0, 2000)); });
    const btn = $('button[type="submit"]', form);
    btn.setAttribute('aria-busy', 'true'); btn.disabled = true; msg.className = 'formmsg'; msg.textContent = 'Wird gesendet …';
    try {
      await fetch(GFORM, { method: 'POST', mode: 'no-cors', body });
      form.reset(); msg.className = 'formmsg is-ok'; msg.textContent = 'Danke! Wir melden uns heute noch bei Ihnen.'; form.dispatchEvent(new CustomEvent('formresult', { detail: 'ok' }));
    } catch {
      form.dispatchEvent(new CustomEvent('formresult', { detail: 'err' })); msg.className = 'formmsg is-err'; msg.innerHTML = `Das hat nicht geklappt. Schreiben Sie uns bitte an <a href="mailto:${MAIL}">${MAIL}</a>.`;
    } finally { btn.removeAttribute('aria-busy'); btn.disabled = false; }
  });
  handle($('#demo-form'), 'Demo-Anfrage');
  handle($('#calc-send'), 'Lücken-Rechner', () => window.__calcSummary && window.__calcSummary());

  /* Chat: Tidio lädt erst nach Klick */
  const KEY = root.dataset.tidio || '';
  let loading = false;
  $$('[data-chat]').forEach((b) => b.addEventListener('click', () => {
    if (!KEY) { location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Frage an den Küchenassistenten')}`; return; }
    if (window.tidioChatApi) { const l = $('#launcher'); if (l) l.classList.add('is-gone'); tidioChatApi.show(); tidioChatApi.open(); if (window.__kaAsk) { tidioChatApi.messageFromVisitor(window.__kaAsk); window.__kaAsk = null; } return; }
    if (loading) return; loading = true; b.setAttribute('aria-busy', 'true');
    document.addEventListener('tidioChat-ready', () => {
      b.removeAttribute('aria-busy');
      const l = $('#launcher');
      // Beim Schließen verschwindet Tidio wieder, unser eigener Knopf kommt zurück
      tidioChatApi.on('close', () => { tidioChatApi.hide(); if (l) l.classList.remove('is-gone'); });
      if (l) l.classList.add('is-gone');
      tidioChatApi.show(); tidioChatApi.open();
      if (window.__kaAsk) { const q = window.__kaAsk; window.__kaAsk = null; setTimeout(() => tidioChatApi.messageFromVisitor(q), 600); }
    }, { once: true });
    const s = document.createElement('script'); s.src = `https://code.tidio.co/${KEY}.js`; s.async = true; document.body.append(s);
  }));

  /* Begrüßung wie ein Chat: erscheint nach ein paar Sekunden, Tidio lädt erst bei einem Klick */
  const greet = $('#greet');
  if (greet) {
    let closed = false;
    try { closed = sessionStorage.getItem('ka-greet') === 'x'; } catch {}
    if (!closed) setTimeout(() => { if (!$('#launcher').classList.contains('is-gone')) greet.hidden = false; }, 3500);
    $('.greet__x', greet).addEventListener('click', () => { greet.hidden = true; try { sessionStorage.setItem('ka-greet', 'x'); } catch {} });
    $$('[data-ask]', greet).forEach((b) => b.addEventListener('click', () => {
      window.__kaAsk = b.dataset.ask; greet.hidden = true;
      $('.launcher__btn').click();
    }));
  }

  /* Chatfenster im Look der Seite (Tidio liegt in einem Shadow-DOM) */
  const THEME = `.chat,#conversation-group,.input-group{background:#1b1916!important}
#conversation-group{background:linear-gradient(180deg,#1b1916,#13110f)!important}
.message-operator{background:#2a2621!important;color:#eceae6!important}
.message-operator *{color:#eceae6!important}
.message-visitor{background:#d9a866!important;color:#1a1307!important}
.message-visitor *{color:#1a1307!important}
#new-message-textarea{background:#13110f!important;color:#f4efe7!important;border-radius:8px}
#new-message-textarea::placeholder{color:#a39a8e!important}
.footer-icons-wrapper svg,.footer-icons-wrapper svg *{fill:#a39a8e!important;background:transparent!important}
.footer-icons-wrapper button,.emoji-switch{background:transparent!important}
.widgetLabel{display:none!important}
#button-body{background:#d9a866!important;box-shadow:0 14px 34px -12px rgba(217,168,102,.55)!important}
.flyMessage,.flyMessage .message-container{background:#1b1916!important;color:#eceae6!important;border:1px solid rgba(255,238,214,.18)}`;
  // Tidio vergibt wechselnde Klassennamen: helle Flächen und dunkle Schrift werden deshalb direkt umgefärbt
  const lum = (c) => { const m = c.match(/\d+(\.\d+)?/g); if (!m) return 1; const [r, g, b] = m.map(Number); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const alpha = (c) => { const m = c.match(/rgba\([^)]*,\s*([\d.]+)\)/); return m ? +m[1] : 1; };
  setInterval(() => {
    const host = document.getElementById('tidio-chat');
    const sr = host && host.shadowRoot;
    if (!sr) return;
    if (!sr.getElementById('ka-theme')) { const st = document.createElement('style'); st.id = 'ka-theme'; st.textContent = THEME; sr.append(st); }
    const chat = sr.querySelector('.chat');
    if (!chat || chat.offsetParent === null && !chat.getClientRects().length) return;
    chat.querySelectorAll('*').forEach((el) => {
      if (el.closest('.message-visitor') || el.closest('#button-body') || el.closest('.footer-icons-wrapper')) return;
      const cs = getComputedStyle(el);
      if (alpha(cs.backgroundColor) > 0.5 && lum(cs.backgroundColor) > 0.85) { el.style.setProperty('background-color', '#24211d', 'important'); el.style.setProperty('border-color', 'rgba(255,238,214,.14)', 'important'); }
      if (lum(cs.color) < 0.45) el.style.setProperty('color', '#eceae6', 'important');
      if (el.tagName === 'path' && cs.fill && lum(cs.fill) < 0.45 && !el.closest('button.send-button')) el.style.setProperty('fill', '#d9a866', 'important');
    });
  }, 500);

  /* Eine Einblendung: Abschnittsköpfe und Karten */
  if (!reduce && 'IntersectionObserver' in window) {
    const els = $$('.sec__head, .pair, .step, .canlist__col, .calc, .try__text, .try__visual, .cta__text, .demoform, .faq__list, .about');
    els.forEach((e) => e.classList.add('rv'));
    const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('is-in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((e) => io.observe(e));
  }

  /* Buttons: Text zum Rollen verdoppeln, leichter Magnet-Zug */
  $$('.btn').forEach((b) => {
    if (b.querySelector('.roll')) return;
    const t = b.textContent.trim();
    b.innerHTML = '';
    const r = document.createElement('span'); r.className = 'roll';
    const a = document.createElement('span'); a.textContent = t;
    const c = document.createElement('span'); c.textContent = t; c.setAttribute('aria-hidden', 'true');
    r.append(a, c); b.append(r);
  });
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.btn').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx', `${((e.clientX - r.left) / r.width - 0.5) * 8}px`);
        b.style.setProperty('--my', `${((e.clientY - r.top) / r.height - 0.5) * 6}px`);
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }


  /* "Neue Website anfragen" wählt die passende Option im Formular */
  $$('[data-interest]').forEach((a) => a.addEventListener('click', () => {
    const r = $(`input[name="interesse"][value="${a.dataset.interest}"]`); if (r) r.checked = true;
  }));

  /* Schiebe-Knopf: ziehen bis zum Ende sendet; Klick oder Enter sendet auch */
  $$('.slide').forEach((s) => {
    const knob = $('.slide__knob', s);
    let start = 0, x = 0, max = 0, drag = false, moved = false;
    const set = (v) => { x = v; s.style.setProperty('--x', `${v}px`); };
    knob.addEventListener('pointerdown', (e) => {
      max = s.clientWidth - knob.offsetWidth - 10; start = e.clientX - x; drag = true; moved = false;
      s.classList.add('is-drag'); knob.setPointerCapture(e.pointerId); e.preventDefault();
    });
    knob.addEventListener('pointermove', (e) => { if (!drag) return; moved = true; set(clamp(e.clientX - start, 0, max)); });
    const end = () => {
      if (!drag) return; drag = false; s.classList.remove('is-drag');
      if (x >= max * 0.9) { set(max); s.dataset.slid = '1'; s.form.requestSubmit(s); }
      else set(0);
    };
    knob.addEventListener('pointerup', end); knob.addEventListener('pointercancel', end);
    s.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } });
    s.form.addEventListener('formresult', (e) => {
      if (e.detail === 'ok') { s.classList.add('is-done'); set(s.clientWidth - knob.offsetWidth - 10); }
      else { s.classList.remove('is-done'); set(0); }
    });
  });

  /* Bildnachweise */
  const credits = $('#credits');
  if (credits) credits.textContent = 'Fotos: Kam Idris auf Unsplash (Unsplash-Lizenz).';
})();
