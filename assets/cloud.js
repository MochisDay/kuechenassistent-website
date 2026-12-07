/* Küchenassistent: eine Küche als Punktwolke (WebGL, ohne Bibliothek) */
(() => {
  const canvas = document.getElementById('cloud');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false });
  if (!gl) return;

  // Farben aus den Tokens lesen (oklch -> rgb über ein 1px-Canvas)
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const css = getComputedStyle(document.documentElement);
  const tok = (name) => {
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = css.getPropertyValue(name).trim() || '#fff'; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255];
  };
  const C_LO = tok('--point-lo'), C_MID = tok('--point-mid'), C_HI = tok('--point-hi'), C_FOUND = tok('--color-accent');

  // --- Szene erzeugen: Punkte auf Flächen einer Küche -------------------------
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const P = []; // x,y,z,found
  const mobile = window.matchMedia('(max-width: 52rem)').matches;
  const D = mobile ? 0.45 : 1; // Dichte

  function quad(o, u, v, n) { // Ursprung, Kante u, Kante v, Anzahl
    n = Math.round(n * D);
    for (let i = 0; i < n; i++) { const a = rnd(), b = rnd(); P.push(o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b, 0); }
  }
  function box(x0, y0, z0, x1, y1, z1, dens, faces = 'all') {
    const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0, k = dens;
    const f = (id) => faces === 'all' || faces.includes(id);
    if (f('t')) quad([x0, y1, z0], [sx, 0, 0], [0, 0, sz], sx * sz * k);
    if (f('f')) quad([x0, y0, z1], [sx, 0, 0], [0, sy, 0], sx * sy * k);
    if (f('l')) quad([x0, y0, z0], [0, 0, sz], [0, sy, 0], sz * sy * k);
    if (f('r')) quad([x1, y0, z0], [0, 0, sz], [0, sy, 0], sz * sy * k);
    if (f('b')) quad([x0, y0, z0], [sx, 0, 0], [0, sy, 0], sx * sy * k * 0.3);
  }
  function sphere(c, r, n, found) {
    n = Math.round(n * D);
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, t = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      P.push(c[0] + r * s * Math.cos(t), c[1] + r * u, c[2] + r * s * Math.sin(t), found ? 1 : 0);
    }
  }
  function line(a, b, n) { n = Math.round(n * D); for (let i = 0; i < n; i++) { const t = rnd(); P.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 0); } }

  // Raum
  quad([-3.2, 0, -2.6], [6.4, 0, 0], [0, 0, 5.2], 7000);               // Boden
  quad([-3.2, 0, -2.6], [6.4, 0, 0], [0, 2.8, 0], 3200);               // Rückwand
  quad([-3.2, 0, -2.6], [0, 0, 5.2], [0, 2.8, 0], 2600);               // linke Wand
  // Unterschränke + Arbeitsplatte entlang der Rückwand
  box(-3.0, 0, -2.6, 1.9, 0.86, -1.98, 2200, 'tfl');
  box(-3.05, 0.86, -2.62, 1.95, 0.92, -1.92, 2400, 'tf');
  for (let x = -2.4; x < 1.9; x += 0.6) line([x, 0.08, -1.97], [x, 0.84, -1.97], 40);   // Fronten
  // Hängeschränke
  box(-3.0, 1.5, -2.6, -0.2, 2.3, -2.22, 1500, 'tfb');
  for (let x = -2.3; x < -0.2; x += 0.7) line([x, 1.52, -2.21], [x, 2.28, -2.21], 40);
  // Dunstabzug über dem Kochfeld
  box(0.35, 1.75, -2.6, 1.35, 1.9, -2.15, 2600, 'tfb');
  box(0.7, 1.9, -2.6, 1.0, 2.8, -2.4, 1800, 'flr');
  // Hochschrank mit Kühlgerät
  box(1.95, 0, -2.6, 2.75, 2.35, -1.95, 1300, 'tfl');
  line([2.6, 0.9, -1.94], [2.6, 1.6, -1.94], 60);
  // Kochinsel
  box(-1.3, 0, -0.45, 1.3, 0.88, 0.65, 2600, 'tfrl');
  box(-1.38, 0.88, -0.5, 1.38, 0.94, 0.7, 2600, 'tf');
  // Pendelleuchten
  [-0.7, 0, 0.7].forEach((x) => { line([x, 2.8, 0.1], [x, 1.95, 0.1], 50); sphere([x, 1.85, 0.1], 0.13, 320, false); });
  // Hocker
  [-0.75, 0, 0.75].forEach((x) => { box(x - 0.18, 0.62, 0.95, x + 0.18, 0.68, 1.3, 2600, 't'); line([x, 0, 1.12], [x, 0.62, 1.12], 50); });
  // Fenster in der linken Wand: Rahmen
  [[-3.19, 1.0, -0.6], [-3.19, 1.0, 1.0]].forEach((p) => line(p, [p[0], 2.2, p[2]], 90));
  line([-3.19, 1.0, -0.6], [-3.19, 1.0, 1.0], 90); line([-3.19, 2.2, -0.6], [-3.19, 2.2, 1.0], 90);

  // Gefundene Stellen: beantwortete Fragen
  const FOUND = [[0.55, 1.02, 0.05], [-1.9, 1.15, -2.55]];
  sphere(FOUND[0], 0.07, 420, true);
  sphere(FOUND[1], 0.06, 360, true);

  const N = P.length / 4;
  const data = new Float32Array(P);

  // --- Shader -----------------------------------------------------------------
  const vs = `
    attribute vec4 a; uniform mat4 m; uniform float sweep, dpr, scale; varying float vH, vF, vS, vD;
    void main(){
      vec4 p = m * vec4(a.xyz, 1.0);
      gl_Position = p;
      float d = p.w; vD = d;
      vH = clamp(a.y / 2.6, 0.0, 1.0);
      vF = a.w;
      vS = smoothstep(0.32, 0.0, abs(a.x - sweep));
      gl_PointSize = (a.w > 0.5 ? 3.6 : 2.5) * dpr * scale / d;
    }`;
  const fs = `
    precision mediump float; varying float vH, vF, vS, vD; uniform vec3 lo, mid, hi, found;
    void main(){
      vec2 c = gl_PointCoord - 0.5; if (dot(c,c) > 0.25) discard;
      vec3 col = vH < 0.5 ? mix(lo, mid, vH * 2.0) : mix(mid, hi, (vH - 0.5) * 2.0);
      col = mix(col, hi, vS * 0.85);
      col = mix(col, found, vF);
      float fade = clamp(1.85 - vD * 0.11, 0.35, 1.0);
      gl_FragColor = vec4(col, (0.72 + 0.28 * max(vS, vF)) * fade);
    }`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 4, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  gl.uniform3fv(U('lo'), C_LO); gl.uniform3fv(U('mid'), C_MID); gl.uniform3fv(U('hi'), C_HI); gl.uniform3fv(U('found'), C_FOUND);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  // --- Matrizen ---------------------------------------------------------------
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; };
  const mul = (a, b) => { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
  const lookAt = (e, t) => {
    let z = [e[0] - t[0], e[1] - t[1], e[2] - t[2]]; let l = Math.hypot(...z); z = z.map((v) => v / l);
    let x = [z[2], 0, -z[0]]; l = Math.hypot(...x); x = x.map((v) => v / l);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
  };

  // --- Callouts ---------------------------------------------------------------
  const calls = [document.getElementById('callout-a'), document.getElementById('callout-b')];
  calls.forEach((c) => c && (c.hidden = false));

  let W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize(); window.addEventListener('resize', resize);

  let px = 0, py = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', (e) => { tx = (e.clientX / window.innerWidth - 0.5); ty = (e.clientY / window.innerHeight - 0.5); }, { passive: true });

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true, t0 = performance.now(), raf = 0;

  function frame(now) {
    const t = reduce ? 18000 : now - t0;
    px += (tx - px) * 0.04; py += (ty - py) * 0.04;
    const ang = -0.55 + Math.sin(t / 120000 * Math.PI * 2) * 0.32 + px * 0.08; // ruhiges Pendeln
    const R = 5.4, eye = [Math.sin(ang) * R + (mobile ? 0 : -3.0), 2.7 - py * 0.4, Math.cos(ang) * R + 0.6];
    const target = [mobile ? -0.4 : -3.1, 0.95, -0.8];
    const asp = W / Math.max(H, 1);
    const m = mul(persp(0.78, asp, 0.1, 40), lookAt(eye, target));
    const period = 7000, ph = (t % period) / period;
    const sweep = reduce ? 0.4 : -3.6 + 7.2 * (ph < 0.5 ? 2 * ph * ph : 1 - Math.pow(-2 * ph + 2, 2) / 2);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix4fv(U('m'), false, new Float32Array(m));
    gl.uniform1f(U('sweep'), sweep); gl.uniform1f(U('dpr'), dpr); gl.uniform1f(U('scale'), Math.min(W, 1600) / 260);
    gl.drawArrays(gl.POINTS, 0, N);
    // Callouts an die Fundstellen hängen
    FOUND.forEach((p, i) => {
      const c = calls[i]; if (!c) return;
      const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
      const sx = (x / w * 0.5 + 0.5) * W, sy = (1 - (y / w * 0.5 + 0.5)) * H;
      c.style.transform = `translate(${Math.round(sx + 4)}px, ${Math.round(sy - c.offsetHeight - 4)}px)`;
    });
    if (!reduce && visible) raf = requestAnimationFrame(frame);
  }

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !reduce) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
  }).observe(canvas);
  requestAnimationFrame(frame);
})();
