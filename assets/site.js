/* Küchenassistent: Wochenprofil, Chat erst nach Klick, eine Einblendung */
(() => {
  document.documentElement.classList.add('js');

  // Wochenprofil: Beispiel Mo-Fr 9-18, Sa 9-13, So zu; Assistent antwortet abends/am Wochenende
  const week = document.getElementById('week');
  if (week) {
    const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
    const open = (d, h) => (d < 5 && h >= 9 && h < 18) || (d === 5 && h >= 9 && h < 13);
    const found = { 1: [20], 3: [21], 4: [19], 5: [18], 6: [11, 20] };
    days.forEach((name, d) => {
      const col = document.createElement('div'); col.className = 'day';
      const bar = document.createElement('div'); bar.className = 'day__bar';
      for (let h = 0; h < 24; h++) {
        const c = document.createElement('i');
        c.className = 'h' + (open(d, h) ? ' h--open' : '') + ((found[d] || []).includes(h) ? ' h--found' : '');
        bar.appendChild(c);
      }
      const lab = document.createElement('span'); lab.className = 'day__name'; lab.textContent = name;
      col.append(bar, lab); week.appendChild(col);
    });
  }

  // Chat: Tidio wird erst nach einem Klick geladen (Zwei-Klick-Lösung, ohne Cookie-Banner)
  const TIDIO_KEY = document.documentElement.dataset.tidio || '';
  let loading = false;
  function openChat(btn) {
    if (!TIDIO_KEY) { window.location.href = 'mailto:gianluca@kuechenassistent.de?subject=Assistent%20testen'; return; }
    if (window.tidioChatApi) { window.tidioChatApi.show(); window.tidioChatApi.open(); return; }
    if (loading) return; loading = true;
    btn && btn.setAttribute('aria-busy', 'true');
    document.addEventListener('tidioChat-ready', () => {
      document.querySelectorAll('[data-chat]').forEach((b) => b.removeAttribute('aria-busy'));
      window.tidioChatApi.show(); window.tidioChatApi.open();
    }, { once: true });
    const s = document.createElement('script'); s.src = `https://code.tidio.co/${TIDIO_KEY}.js`; s.async = true;
    document.body.appendChild(s);
  }
  document.querySelectorAll('[data-chat]').forEach((b) => b.addEventListener('click', () => openChat(b)));

  // Live-Chat im Hero: Nachrichten erscheinen nacheinander, mit Tipp-Punkten
  const live = document.getElementById('live');
  if (live && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const fig = live.closest('.live');
    const msgs = [...live.children].map((li) => li.cloneNode(true));
    const typing = document.createElement('li'); typing.className = 'msg msg--out msg--typing'; typing.setAttribute('aria-hidden', 'true'); typing.innerHTML = '<i></i><i></i><i></i>';
    let timer = 0, visible = true, step = 0;
    const wait = (ms) => new Promise((r) => { timer = setTimeout(r, ms); });
    async function play() {
      fig.classList.add('is-playing');
      while (true) {
        live.replaceChildren(); step = 0;
        await wait(900);
        for (const m of msgs) {
          while (!visible) await wait(400);
          if (m.classList.contains('msg--out')) { live.append(typing); await wait(1300); typing.remove(); }
          live.append(m.cloneNode(true)); step++;
          await wait(m.classList.contains('msg--out') ? 2200 : 1100);
        }
        await wait(5000);
      }
    }
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(live);
    play();
  }

  // eine Einblendung pro Abschnitt
  const els = document.querySelectorAll('.sec .container > *');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach((e) => e.classList.add('reveal'));
    const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('is-in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -10% 0px' });
    els.forEach((e) => io.observe(e));
  }
})();
