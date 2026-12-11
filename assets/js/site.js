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

  /* Szene: ein Wochenende, spielt im Bild von selbst ab */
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
    let lastCap = '';

    const render = (p) => {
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
      stage.classList.toggle('is-done', done);

      // Licht: Bildschirmschein, wenn gerade eine Nachricht beantwortet wird
      const glow = Math.max(0, ...items.map((el) => { const a = +el.dataset.at; return p >= a ? 1 - ramp(p, a + 0.02, a + 0.14) : 0; }));
      stage.style.setProperty('--p', p.toFixed(4));
      stage.style.setProperty('--n', night.toFixed(3));
      stage.style.setProperty('--g', (Math.max(glow, 0.45) * night).toFixed(3));
      range.value = Math.round(p * 1000);
      tl.style.setProperty('--p', p.toFixed(4));
      marks.forEach((m) => m.classList.toggle('is-on', p >= parseFloat(m.style.getPropertyValue('--at'))));
    };
    // Spielt von selbst ab, sobald die Szene im Bild ist. Regler zum Vor- und Zurückspulen.
    const range = $('#sc-range'), playBtn = $('#sc-play'), tl = $('.tl', scene), marks = $$('.tl__track b', scene);
    const DUR = 30000;
    let pos = 0, playing = false, last = 0, raf = 0, seen = false;
    const setBtn = () => { playBtn.dataset.state = playing ? 'pause' : (pos >= 1 ? 'again' : 'play'); playBtn.setAttribute('aria-label', playing ? 'Pause' : (pos >= 1 ? 'Nochmal abspielen' : 'Abspielen')); };
    const tick = (now) => {
      if (!playing) return;
      pos = Math.min(1, pos + (now - last) / DUR); last = now;
      render(pos);
      if (pos >= 1) { playing = false; setBtn(); return; }
      raf = requestAnimationFrame(tick);
    };
    const play = () => { if (pos >= 1) pos = 0; playing = true; last = performance.now(); setBtn(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); };
    const pause = () => { playing = false; cancelAnimationFrame(raf); setBtn(); };
    if (!reduce) {
      render(0); setBtn();
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { if (!seen || (pos > 0 && pos < 1)) { seen = true; play(); } }
        else if (playing) pause();
      }, { threshold: 0.55 }).observe(stage);
      range.addEventListener('input', () => { pause(); pos = range.value / 1000; render(pos); setBtn(); });
      playBtn.addEventListener('click', () => (playing ? pause() : play()));
    } else {
      items.forEach((el) => el.classList.add('is-on')); inbox.classList.add('is-on');
      stage.style.setProperty('--n', '0.8');
      elDay.textContent = 'Sonntag'; elTime.textContent = '20:14';
      pill.textContent = 'Geschlossen · Assistent antwortet'; pill.classList.add('is-bot');
    }
  }

  /* Lücken-Rechner: Öffnungszeiten links, die Woche als sieben Säulen rechts */
  const calc = $('.calc');
  if (calc) {
    const wrap = $('.calc-wrap');
    const D = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
    const G = { wk: { on: true, f: 9, t: 18 }, sa: { on: true, f: 10, t: 14 }, so: { on: false, f: 10, t: 14 } };
    const opt = { mo: false, lunch: false };
    const cols = $('#calc-cols');
    const cells = D.map((d) => {
      const c = document.createElement('div'); c.className = 'wk__col';
      const bar = document.createElement('div'); bar.className = 'wk__bar';
      const hs = Array.from({ length: 24 }, () => { const h = document.createElement('i'); bar.append(h); return h; });
      const l = document.createElement('span'); l.className = 'wk__d'; l.textContent = d;
      c.append(bar, l); cols.append(c); return hs;
    });
    const dayOf = (i) => (i < 5 ? G.wk : i === 5 ? G.sa : G.so);
    const openMap = () => D.map((_, i) => {
      const g = dayOf(i), closedDay = !g.on || (i === 0 && opt.mo);
      return Array.from({ length: 24 }, (_, h) => !closedDay && h >= g.f && h < g.t && !(opt.lunch && i < 6 && h === 13));
    });
    $$('.hrow').forEach((row) => {
      const g = G[row.dataset.g];
      $$('select', row).forEach((sel) => {
        for (let h = 0; h <= 24; h++) { const o = document.createElement('option'); o.value = h; o.textContent = `${pad(h)}:00`; sel.append(o); }
        sel.value = g[sel.dataset.k];
        sel.addEventListener('change', () => {
          g[sel.dataset.k] = +sel.value;
          if (g.t <= g.f) { if (sel.dataset.k === 'f') g.t = Math.min(24, g.f + 1); else g.f = Math.max(0, g.t - 1); }
          if (!g.on) { g.on = true; }
          update();
        });
      });
      $('.sw', row).addEventListener('click', () => { g.on = !g.on; update(); });
    });
    const chip = (id, k) => $(id).addEventListener('click', () => { opt[k] = !opt[k]; update(); });
    chip('#calc-mo', 'mo'); chip('#calc-lunch', 'lunch');

    let shown = null;
    const countTo = (el, to) => {
      if (reduce || shown === null) { el.textContent = to; shown = to; return; }
      const from = shown, t0 = performance.now(); shown = to;
      const tick = (t) => { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    };
    function update() {
      const bot = calc.classList.contains('is-bot');
      $$('.hrow').forEach((row) => {
        const g = G[row.dataset.g];
        row.classList.toggle('is-off', !g.on);
        $('.sw', row).setAttribute('aria-pressed', String(g.on));
        $$('select', row).forEach((sel) => { sel.value = g[sel.dataset.k]; });
      });
      $('#calc-mo').setAttribute('aria-pressed', String(opt.mo));
      $('#calc-lunch').setAttribute('aria-pressed', String(opt.lunch));
      const map = openMap();
      map.forEach((day, i) => day.forEach((o, h) => { cells[i][h].className = o ? 'is-open' : ''; }));
      const closed = 168 - map.flat().filter(Boolean).length;
      countTo($('#calc-closed'), bot ? 0 : closed);
      $('#calc-closed-label').textContent = bot
        ? `ohne Antwort. Ihr Assistent übernimmt alle ${closed} Stunden, sofort und in Ihrem Namen.`
        : 'pro Woche ist bei Ihnen niemand erreichbar.';
    }
    const toggle = $('#calc-toggle');
    toggle.addEventListener('click', () => {
      const on = toggle.getAttribute('aria-pressed') !== 'true';
      toggle.setAttribute('aria-pressed', String(on));
      calc.classList.toggle('is-bot', on); wrap.classList.toggle('is-bot', on);
      update();
    });
    update();

    window.__calcSummary = () => {
      const map = openMap(), open = map.flat().filter(Boolean).length;
      const t = (g) => (g.on ? `${g.f}–${g.t} Uhr` : 'geschlossen');
      return `Öffnungszeiten: Mo–Fr ${t(G.wk)}${opt.mo ? ' (Montag geschlossen)' : ''}, Sa ${t(G.sa)}, So ${t(G.so)}${opt.lunch ? ', Mittagspause 13–14 Uhr' : ''}. Geöffnet: ${open} Std./Woche, ohne Antwort: ${168 - open} Std./Woche.`;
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
    if (bad) { if (form.schritte) form.schritte.go(form.schritte.stepOf(bad), false); msg.className = 'formmsg is-err'; msg.textContent = 'Bitte füllen Sie die markierten Felder aus.'; bad.focus(); form.dispatchEvent(new CustomEvent('formresult', { detail: 'err' })); return; }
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
    // Begrüßung erst nach Hero und Wochenend-Szene zeigen, damit sie nichts verdeckt
    if (!closed) {
      let ready = false, shown = false;
      const after = () => { const z = $('#szene'); return z ? z.offsetTop + z.offsetHeight * 0.7 : innerHeight * 0.6; };
      const show = () => { if (shown || !ready || scrollY < after() || $('#launcher').classList.contains('is-gone')) return; shown = true; if (matchMedia('(max-width: 700px)').matches) $('#launcher').classList.add('is-tip'); else greet.hidden = false; removeEventListener('scroll', show); };
      setTimeout(() => { ready = true; show(); }, 2500);
      addEventListener('scroll', show, { passive: true });
    }
    const closeGreet = () => { greet.hidden = true; try { sessionStorage.setItem('ka-greet', 'x'); } catch {} };
    $('.greet__x', greet).addEventListener('click', closeGreet);
    // Tippen irgendwo daneben schließt die Begrüßung auch
    document.addEventListener('pointerdown', (e) => { if (!greet.hidden && !e.target.closest('#launcher')) closeGreet(); });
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
.footer-icons-wrapper,.emoji-switch{display:none!important}
.widgetLabel{display:none!important}
button:hover,button:focus-visible,[role=button]:hover{background-color:rgba(217,168,102,.14)!important;color:#f4efe7!important}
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
