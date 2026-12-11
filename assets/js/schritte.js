/* Formular Frage für Frage: macht aus einem normalen Formular mit .fstep-Gruppen eine Schritt-für-Schritt-Abfrage.
   Ohne JavaScript bleibt es ein ganz normales Formular. Nutzung: <form data-steps> … <div class="fstep" data-q="Frage?"> … </div> */
(() => {
  const init = (form) => {
    const steps = [...form.querySelectorAll(':scope .fstep')];
    if (steps.length < 2) return;
    form.classList.add('is-steps');
    const head = document.createElement('div');
    head.className = 'fsteps__head';
    head.innerHTML = '<div class="fsteps__dots" aria-hidden="true">' + steps.map(() => '<i></i>').join('') + '</div><p class="fsteps__n"></p><p class="fsteps__q" tabindex="-1"></p>';
    form.prepend(head);
    const nav = document.createElement('div');
    nav.className = 'fsteps__nav';
    nav.innerHTML = '<button type="button" class="btn btn--ghost fsteps__back">Zurück</button><button type="button" class="btn fsteps__next">Weiter</button>';
    const send = form.querySelector('[type="submit"]');
    const back = nav.querySelector('.fsteps__back'), next = nav.querySelector('.fsteps__next');
    if (send.classList.contains('btn')) { send.before(nav); nav.append(send); }
    else { send.before(nav); send.after(back.cloneNode(true)); }   // eigener Absende-Knopf (z. B. Schieberegler): Zurück steht darunter
    const back2 = send.classList.contains('btn') ? null : send.nextElementSibling;
    if (back2) back2.classList.add('fsteps__back--under');
    const dots = [...head.querySelectorAll('i')], q = head.querySelector('.fsteps__q'), num = head.querySelector('.fsteps__n');
    let cur = 0;
    const valid = (i) => {
      let bad = null;
      steps[i].querySelectorAll('input[required], textarea[required], select[required]').forEach((el) => {
        const ok = el.type === 'checkbox' ? el.checked : el.type === 'radio' ? !!form.querySelector(`input[name="${el.name}"]:checked`) : el.checkValidity() && el.value.trim() !== '';
        el.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok && !bad) bad = el;
      });
      return bad;
    };
    const go = (i, focus = true) => {
      cur = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach((s, k) => { s.classList.toggle('is-cur', k === cur); s.hidden = k !== cur; });
      dots.forEach((d, k) => { d.classList.toggle('is-done', k < cur); d.classList.toggle('is-cur', k === cur); });
      num.textContent = `Frage ${cur + 1} von ${steps.length}`;
      q.textContent = steps[cur].dataset.q || '';
      const last = cur === steps.length - 1;
      back.hidden = cur === 0 || (last && !!back2);
      if (back2) back2.hidden = !last;
      next.hidden = last; send.hidden = !last;
      nav.hidden = back.hidden && next.hidden && (send.hidden || !nav.contains(send));
      if (focus) {
        const f = steps[cur].querySelector('input:not([type="hidden"]):not([type="radio"]), textarea, select') || steps[cur].querySelector('input:checked, input[type="radio"]');
        if (f && matchMedia('(hover: hover)').matches) f.focus({ preventScroll: true }); else q.focus({ preventScroll: true });
      }
    };
    const msg = form.querySelector('.formmsg');
    const forward = () => {
      const bad = valid(cur);
      if (bad) { if (msg) { msg.className = 'formmsg is-err'; msg.textContent = bad.type === 'email' ? 'Bitte prüfen Sie die E-Mail-Adresse.' : 'Bitte füllen Sie das Feld aus.'; } bad.focus(); return; }
      if (msg && msg.classList.contains('is-err')) { msg.className = 'formmsg'; msg.textContent = ''; }
      go(cur + 1);
    };
    next.addEventListener('click', forward);
    back.addEventListener('click', () => go(cur - 1));
    if (back2) back2.addEventListener('click', () => go(cur - 1));
    form.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON' || cur === steps.length - 1) return;
      e.preventDefault(); forward();
    });
    // Auswahl antippen führt direkt zur nächsten Frage
    steps.forEach((s, k) => {
      const radios = s.querySelectorAll('input[type="radio"]');
      if (!radios.length || s.querySelector('input:not([type="radio"]), textarea, select')) return;
      radios.forEach((r) => r.addEventListener('click', () => { if (k === cur && k < steps.length - 1) setTimeout(() => go(k + 1), 220); }));
    });
    form.addEventListener('reset', () => setTimeout(() => go(0, false)));
    form.schritte = { go, stepOf: (el) => steps.findIndex((s) => s.contains(el)) };
    go(0, false);
  };
  const run = () => document.querySelectorAll('form[data-steps]').forEach(init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
