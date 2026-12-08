/* Studios-Seite: Navigation, Einblenden, Anfrageformular */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const MAIL = 'gianluca@kuechenassistent.de';

  const nav = $('#nav');
  const onNav = () => nav && nav.classList.toggle('is-solid', scrollY > 40);
  onNav(); addEventListener('scroll', onNav, { passive: true });

  const rv = $$('.rv');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach((el) => io.observe(el));
  } else rv.forEach((el) => el.classList.add('is-in'));

  // Paket-Knopf wählt die passende Option im Formular vor
  $$('[data-pick]').forEach((a) => a.addEventListener('click', () => {
    const r = $(`#studio-form input[name="interesse"][value="${a.dataset.pick}"]`);
    if (r) r.checked = true;
  }));

  const GFORM = 'https://docs.google.com/forms/d/e/1FAIpQLSf83OKRmsZmGSLpZP1vm_ZwDfrNvgHIAPWkcp1P-pCmt0Aepg/formResponse';
  const FIELDS = { art: 'entry.1900915883', name: 'entry.1615769956', studio: 'entry.12793378', website: 'entry.1752055690', email: 'entry.521588964', telefon: 'entry.1444289335', interesse: 'entry.1207667405', ergebnis: 'entry.1444918047' };
  const form = $('#studio-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('.formmsg', form);
    let bad = null;
    $$('input[required]', form).forEach((i) => { const ok = i.type === 'checkbox' ? i.checked : i.checkValidity() && i.value.trim(); i.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (!ok && !bad) bad = i; });
    if (bad) { msg.className = 'formmsg is-err'; msg.textContent = 'Bitte füllen Sie die markierten Felder aus.'; bad.focus(); return; }
    const data = Object.fromEntries(new FormData(form));
    data.art = 'Studio-Anfrage';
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
