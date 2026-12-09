/* Studio-Baukasten: Premium-Bausteine (lokal, ohne CDN)
   Braucht für Scroll-Effekte: gsap.min.js, ScrollTrigger.min.js, lenis.min.js (liegen daneben).
   window.Premium = { still, smooth(), inkField(canvas, opts), inkReveal(el, opts), cursor(), inkLinks(color), fillText(el) }
*/
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} }, del: (k) => { try { sessionStorage.removeItem(k); } catch (e) {} } };

  // ---------- Weiches Scrollen (Lenis) mit ScrollTrigger verbunden ----------
  function smooth() {
    if (still || !window.Lenis) return null;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    if (window.ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      const t = document.getElementById(a.getAttribute('href').slice(1));
      if (!t) return;
      e.preventDefault();
      lenis.scrollTo(t, { offset: -10, duration: 1.4 });
    });
    return lenis;
  }

  // ---------- Tinte im Wasser (WebGL) ----------
  const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uMouseAmt; uniform float uFlood; uniform float uIntro;
uniform vec3 uPaper; uniform vec3 uInk; uniform vec2 uOrigin; uniform vec3 uGuard;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; } return v; }
void main(){
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime * 0.05;
  vec2 q = vec2(fbm(p * 1.4 + t), fbm(p * 1.4 - t + 3.1));
  vec2 r = vec2(fbm(p * 1.4 + 2.2 * q + vec2(1.7, 9.2) + t * 1.4), fbm(p * 1.4 + 2.2 * q + vec2(8.3, 2.8) - t));
  float f = fbm(p * 1.7 + 2.8 * r);
  vec2 o = (uOrigin - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float d = length(p - o);
  float bloom = smoothstep(uIntro * 0.95 + 0.02, 0.0, d + (f - 0.5) * 1.1);
  vec2 m = (uMouse - 0.5 * uRes) / uRes.y;
  float md = length(p - m);
  float mouse = smoothstep(0.30, 0.0, md + (f - 0.5) * 0.45) * uMouseAmt;
  vec2 uv = gl_FragCoord.xy / uRes;
  float guard = uGuard.x < 0.5 ? 1.0 : (uGuard.x < 1.5 ? smoothstep(uGuard.y, uGuard.z, uv.x + (f - 0.5) * 0.22 + (r.y - 0.5) * 0.12) : smoothstep(uGuard.y, uGuard.z, uv.y + (f - 0.5) * 0.3 + (r.y - 0.5) * 0.16));
  float dens = (bloom + mouse * 0.8) * guard + uFlood * 1.9 * (f + 0.25);
  dens = clamp(dens, 0.0, 1.0);
  float ink = smoothstep(0.38, 0.72, dens + (r.x - 0.5) * 0.12);
  float wash = smoothstep(0.04, 0.55, dens) * 0.22;
  float fibre = smoothstep(0.48, 0.5, fract(f * 9.0)) * smoothstep(0.2, 0.55, dens) * (1.0 - ink) * 0.12;
  vec3 col = mix(uPaper, uInk, clamp(ink + wash + fibre, 0.0, 1.0));
  col += (hash(gl_FragCoord.xy + floor(uTime * 24.0)) - 0.5) * 0.035;
  gl_FragColor = vec4(col, 1.0);
}`;
  const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

  function inkField(canvas, o = {}) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: !!o.keep });
    if (!gl) { canvas.classList.add('no-gl'); return null; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { canvas.classList.add('no-gl'); return null; }
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['uRes', 'uTime', 'uMouse', 'uMouseAmt', 'uFlood', 'uIntro', 'uPaper', 'uInk', 'uOrigin', 'uGuard'].forEach((n) => U[n] = gl.getUniformLocation(pr, n));
    gl.uniform3fv(U.uPaper, hex(o.paper || '#ece6dc'));
    gl.uniform3fv(U.uInk, hex(o.ink || '#0c0b0a'));
    gl.uniform2fv(U.uOrigin, o.origin || [0.68, 0.5]);
    gl.uniform3fv(U.uGuard, o.guard || [0, 0, 0]);
    const st = { flood: 0, intro: still ? 1 : 0, mx: -9999, my: -9999, tx: -9999, ty: -9999, amt: 0, tamt: 0, t0: performance.now(), on: true, time: null };
    const q = Math.min(devicePixelRatio || 1, 1.5) * (o.quality || (touch ? 0.5 : 0.7));
    const size = () => { const r = canvas.getBoundingClientRect(); canvas.width = Math.max(2, Math.round(r.width * q)); canvas.height = Math.max(2, Math.round(r.height * q)); gl.viewport(0, 0, canvas.width, canvas.height); st.rect = r; };
    size(); addEventListener('resize', size);
    if (!touch) addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); st.tx = (e.clientX - r.left) * q; st.ty = (r.height - (e.clientY - r.top)) * q; st.tamt = 1; });
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { st.on = es[0].isIntersecting; }).observe(canvas);
    const draw = () => {
      const t = st.time != null ? st.time : (performance.now() - st.t0) / 1000;
      if (st.mx < -999) { st.mx = st.tx; st.my = st.ty; }
      st.mx += (st.tx - st.mx) * 0.06; st.my += (st.ty - st.my) * 0.06; st.amt += (st.tamt - st.amt) * 0.04;
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uTime, still ? 4 : t);
      gl.uniform2f(U.uMouse, st.mx, st.my);
      gl.uniform1f(U.uMouseAmt, st.amt);
      gl.uniform1f(U.uFlood, st.flood);
      gl.uniform1f(U.uIntro, st.intro);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const loop = () => { if (st.on) draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    return { st, draw };
  }

  // ---------- Bild erscheint wie Tinte, die sich ausbreitet (Canvas-Maske) ----------
  let NZ = null; const NS = 160;
  const noiseField = () => {
    if (NZ) return NZ;
    const h = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v; };
    NZ = new Float32Array(NS * NS);
    for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) {
      let v = 0, a = .5, f = 1 / 26;
      for (let i = 0; i < 5; i++) { v += a * n(x * f, y * f); a *= .5; f *= 2; }
      NZ[y * NS + x] = v;
    }
    return NZ;
  };
  function inkReveal(el, o = {}) {
    const img = el.querySelector('img');
    if (!img || still) { el.classList.add('is-inked'); return; }
    const nz = noiseField();
    const mask = document.createElement('canvas'); mask.width = mask.height = NS;
    const mx = mask.getContext('2d'); const md = mx.createImageData(NS, NS);
    const cv = document.createElement('canvas'); cv.className = 'ink-cv'; cv.setAttribute('aria-hidden', 'true');
    el.append(cv);
    const cx = cv.getContext('2d');
    const ox = o.ox ?? Math.random() * .6 + .2, oy = o.oy ?? Math.random() * .6 + .2;
    const dur = o.dur || 1500;
    const run = () => {
      const r = el.getBoundingClientRect(); const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      const go = () => {
        const s = Math.max(cv.width / img.naturalWidth, cv.height / img.naturalHeight);
        const w = img.naturalWidth * s, h = img.naturalHeight * s;
        const px = parseFloat(o.px ?? .5), py = parseFloat(o.py ?? .5);
        const dx = (cv.width - w) * px, dy = (cv.height - h) * py;
        const t0 = performance.now();
        const frame = (t) => {
          const k = Math.min(1, (t - t0) / dur);
          const p = 1 - Math.pow(1 - k, 2.2);
          const th = p * 1.55;
          for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) {
            const d = Math.hypot(x / NS - ox, (y / NS - oy) * (cv.height / cv.width));
            const v = d * 1.05 + (nz[y * NS + x] - .5) * .75;
            const a = Math.max(0, Math.min(1, (th - v) / .07));
            md.data[(y * NS + x) * 4 + 3] = a * 255;
          }
          mx.putImageData(md, 0, 0);
          cx.globalCompositeOperation = 'copy';
          cx.imageSmoothingEnabled = true;
          cx.drawImage(mask, 0, 0, cv.width, cv.height);
          cx.globalCompositeOperation = 'source-in';
          cx.drawImage(img, dx, dy, w, h);
          if (k < 1) requestAnimationFrame(frame);
          else { el.classList.add('is-inked'); setTimeout(() => cv.remove(), 60); }
        };
        requestAnimationFrame(frame);
      };
      if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
    };
    if (o.now) run();
    else new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { io.disconnect(); run(); } }, { rootMargin: '0px 0px -15% 0px' }).observe(el);
  }

  // ---------- Cursor: Tintentropfen, wächst über Links ----------
  function cursor() {
    if (touch || still) return;
    const c = document.createElement('div'); c.className = 'cur'; c.innerHTML = '<span></span>';
    document.body.append(c); document.documentElement.classList.add('has-cur');
    let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y;
    addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; c.classList.add('is-on'); });
    document.addEventListener('pointerleave', () => c.classList.remove('is-on'));
    const loop = () => { x += (tx - x) * .2; y += (ty - y) * .2; c.style.transform = `translate(${x}px, ${y}px)`; requestAnimationFrame(loop); };
    loop();
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('a, button, [data-cursor], input, label');
      c.classList.toggle('is-big', !!t);
      c.querySelector('span').textContent = t && t.dataset.cursor ? t.dataset.cursor : '';
      c.classList.toggle('is-text', !!(t && t.dataset.cursor));
    });
  }

  // ---------- Seitenwechsel: Tinte läuft über den Bildschirm ----------
  function inkLinks(color = '#0c0b0a') {
    const o = document.createElement('div'); o.className = 'inkwipe'; o.style.background = color; document.body.append(o);
    if (store.get('inkwipe')) {
      store.del('inkwipe');
      o.classList.add('is-full');
      requestAnimationFrame(() => requestAnimationFrame(() => { o.classList.remove('is-full'); o.classList.add('is-out'); }));
    }
    if (still) return;
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-ink]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      e.preventDefault();
      o.classList.remove('is-out');
      o.style.setProperty('--x', e.clientX + 'px'); o.style.setProperty('--y', e.clientY + 'px');
      o.classList.add('is-in');
      store.set('inkwipe', '1');
      setTimeout(() => { location.href = a.href; }, 650);
    });
    addEventListener('pageshow', (e) => { if (e.persisted) { o.classList.remove('is-in', 'is-full'); } });
  }

  // ---------- Text füllt sich beim Scrollen Wort für Wort ----------
  function fillText(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map((w) => `<span class="fw" aria-hidden="true">${w}</span>`).join(' ');
    if (still || !window.gsap || !window.ScrollTrigger) { el.classList.add('is-filled'); return; }
    gsap.fromTo(el.querySelectorAll('.fw'), { opacity: .45 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 40%', scrub: true } });
  }

  window.Premium = { still, touch, smooth, inkField, inkReveal, cursor, inkLinks, fillText };
})();
