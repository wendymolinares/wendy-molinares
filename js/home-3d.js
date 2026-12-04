/* home-3d.js · Escena de partículas de la portada (ES y EN)
   Cada sección con data-shape="n" pide una figura: 0 cerebro, 1 conversación, 2 escudo,
   3 lentes de piña de Wendy, 4 nube. Respeta el modo calma (clase .calm en <html>, también
   el movimiento reducido del sistema) y se pausa cuando la pestaña no está visible.
   El contenido de la página no depende de este archivo: sin él, todo se lee igual.
   Requiere three.js r128 (/js/vendor/three-r128.min.js). */
(() => {
  const root = document.documentElement;
  const isCalm = () => root.classList.contains('calm');

  /* contadores de cifras: el valor final ya está en el HTML */
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return; io.unobserve(en.target);
    if (isCalm()) return;
    const el = en.target, n = +el.dataset.n, pre = el.dataset.pre || '', suf = el.dataset.suf || '', t0 = performance.now(), fin = el.textContent;
    const step = now => { const p = Math.min(1, (now - t0) / 1400); el.textContent = p < 1 ? pre + Math.round(n * (1 - Math.pow(1 - p, 3))) + suf : fin; if (p < 1) requestAnimationFrame(step) };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  document.querySelectorAll('[data-n]').forEach(n => io.observe(n));

  const cv = document.getElementById('gl');
  if (!cv || !window.THREE) return;
  const T = THREE;
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' }) } catch (e) { return }
  const small = innerWidth < 900;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, .1, 100); cam.position.z = 7.2;
  const N = small ? 3200 : 6500;
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) * .5;
  const C = { uva: new T.Color('#82527A'), lila: new T.Color('#C3A2BC'), oro: new T.Color('#C9992E'), sol: new T.Color('#E8C25A'), marfil: new T.Color('#F6EFE3') };
  const tmp = new T.Color();

  const base = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const r = rnd(); if (r < .06) tmp.copy(C.oro); else if (r < .12) tmp.copy(C.marfil); else tmp.copy(C.uva).lerp(C.lila, rnd()); base.set([tmp.r, tmp.g, tmp.b], i * 3) }

  let netPts = new Float32Array(0);
  function brain() {
    const a = [], c = new Float32Array(N * 3), put = (i, x, y, z, col) => { a.push(x, y, z); c.set([col.r, col.g, col.b], i * 3) };
    const RX = 1.7, RY = 1.02, RZ = .74, CZ = .58, CY = .14;
    const dir = () => { const x = gauss(), y = gauss(), z = gauss(), n = Math.hypot(x, y, z) || 1; return [x / n, y / n, z / n] };
    const surf = s => { let ux, uy, uz, g; do { [ux, uy, uz] = dir(); g = Math.sin(9 * ux + 3 * Math.sin(7 * uy)) * Math.sin(8 * uy + 3 * Math.sin(6 * uz)) } while (g < -.15 && rnd() < .65);
      let x = ux * RX * (1 + .05 * g), y = CY + uy * RY * (1 + .05 * g), z = s * CZ + uz * RZ * (1 + .05 * g);
      if (s * z < .05) z = s * (.05 + Math.abs(gauss()) * .03);
      if (y < -.68) y = -.68 + gauss() * .02;
      return [x, y, z] };
    const cbl = () => { const [ux, uy, uz] = dir(); return [-1.02 + ux * .58, -.72 + uy * .32, uz * .8] };
    const nodes = []; for (let k = 0; k < 200; k++) nodes.push(k < 182 ? surf(k % 2 ? 1 : -1) : cbl());
    const seen = new Set(), seg = [];
    nodes.forEach((p, i) => nodes.map((q, j) => [j, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])]).filter(([j]) => j !== i).sort((u, v) => u[1] - v[1]).slice(0, 3).forEach(([j]) => { const key = Math.min(i, j) + '-' + Math.max(i, j); if (!seen.has(key)) { seen.add(key); seg.push(...p, ...nodes[j]) } }));
    netPts = new Float32Array(seg);
    for (let i = 0; i < N; i++) { const r = rnd();
      if (r < .1) { const [x, y, z] = cbl(); tmp.copy(C.uva).lerp(C.lila, rnd()); put(i, x, y + Math.sin(x * 30) * .015, z, tmp); continue }
      if (r < .18) { const [x, y, z] = nodes[Math.floor(rnd() * nodes.length)]; tmp.copy(rnd() < .45 ? C.sol : C.marfil); put(i, x + gauss() * .025, y + gauss() * .025, z + gauss() * .025, tmp); continue }
      const [x, y, z] = surf(rnd() < .5 ? -1 : 1), k = rnd(); if (k < .04) tmp.copy(C.oro); else if (k < .1) tmp.copy(C.marfil); else tmp.copy(C.uva).lerp(C.lila, rnd()); put(i, x, y, z, tmp) }
    return { p: a, c } }
  function bubble() { const a = [], w = 2.1, h = 1.35, rr = .55; const inside = (x, y) => { const dx = Math.max(Math.abs(x) - (w - rr), 0), dy = Math.max(Math.abs(y) - (h - rr), 0); return dx * dx + dy * dy <= rr * rr };
    for (let i = 0; i < N; i++) { const m = i % 10; let x, y;
      if (m < 3) { const d = Math.floor(rnd() * 3), t = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * .22; a.push((d - 1) * .72 + Math.cos(t) * r, .05 + Math.sin(t) * r, gauss() * .15); continue }
      if (m === 3) { const u = rnd(), v = rnd() * (1 - u); a.push(-1.1 + u * .9 + v * .2, -h - v * .75 + u * .05, gauss() * .12); continue }
      do { x = (rnd() * 2 - 1) * w; y = (rnd() * 2 - 1) * h } while (!inside(x, y)); a.push(x, y, gauss() * .22) } return { p: a } }
  function shield() { const a = []; const half = y => y > .35 ? 1.35 : 1.35 * Math.sqrt(Math.max(0, (y + 1.9) / 2.25));
    for (let i = 0; i < N; i++) { let x, y; const m = i % 6;
      if (m === 0) { const t = rnd(); if (t < .35) { const s = t / .35; x = -.6 + s * .45; y = -.05 - s * .45 } else { const s = (t - .35) / .65; x = -.15 + s * .85; y = -.5 + s * 1 } a.push(x + gauss() * .05, y + gauss() * .05, .25 + gauss() * .05); continue }
      if (m === 1) { y = -1.9 + rnd() * 3.4; const s = rnd() < .5 ? -1 : 1; x = s * half(Math.min(y, 1.5)); if (y > 1.5) { y = 1.5; x = (rnd() * 2 - 1) * 1.35 } a.push(x, y, gauss() * .06); continue }
      do { y = -1.9 + rnd() * 3.4; x = (rnd() * 2 - 1) * 1.35 } while (Math.abs(x) > half(y)); a.push(x, y, gauss() * .25) } return { p: a } }
  /* los lentes de piña: aros gruesos redondeados, cristal oscuro, corona de hojas, puente y patillas */
  function glasses() {
    const a = [], c = new Float32Array(N * 3), CX = 1.12, A = .9, B = .84, E = 3.2, TOP = -.12;
    const se = t => { const ct = Math.cos(t), st = Math.sin(t); return [Math.sign(ct) * Math.pow(Math.abs(ct), 2 / E), Math.sign(st) * Math.pow(Math.abs(st), 2 / E)] };
    const put = (i, x, y, z, col) => { a.push(x, y + TOP, z); c.set([col.r, col.g, col.b], i * 3) };
    for (let i = 0; i < N; i++) {
      const s = rnd() < .5 ? -1 : 1, cx = s * CX, r = rnd();
      if (r < .46) { const t = rnd() * Math.PI * 2, [ux, uy] = se(t), k = .8 + rnd() * .2; tmp.copy(C.sol).lerp(C.oro, rnd() * .6); put(i, cx + ux * A * k, uy * B * k, gauss() * .1, tmp); continue }
      if (r < .56) { const t = rnd() * Math.PI * 2, [ux, uy] = se(t), k = Math.sqrt(rnd()) * .78; tmp.copy(C.uva).multiplyScalar(.55); put(i, cx + ux * A * k, uy * B * k, -.05 + gauss() * .04, tmp); continue }
      if (r < .84) { const n = 7, j = Math.floor(rnd() * n), d = j - (n - 1) / 2, ang = d * .34, L = .9 - Math.abs(d) * .1, t = Math.pow(rnd(), .85), w = .15 * Math.sin(Math.PI * Math.min(1, t * 1.04)) * (1 - t * .3), off = (rnd() * 2 - 1) * w;
        const by = B * .9, x = cx + off * Math.cos(ang) + t * L * Math.sin(ang), y = by - off * Math.sin(ang) + t * L * Math.cos(ang);
        tmp.copy(C.lila).lerp(C.marfil, t * .35); put(i, x, y, gauss() * .06, tmp); continue }
      if (r < .9) { const u = rnd() * 2 - 1; tmp.copy(C.sol); put(i, u * (CX - A * .92), .28 + Math.cos(u * 1.3) * .06 + gauss() * .035, gauss() * .05, tmp); continue }
      const u = rnd(); tmp.copy(C.oro); put(i, s * (CX + A * .98), .18 + gauss() * .04, -u * 2.2, tmp) }
    return { p: a, c } }
  function cloud() { const a = []; for (let i = 0; i < N; i++) { const t = rnd() * Math.PI * 2, r = 2.2 + gauss() * 1.6; a.push(Math.cos(t) * r, gauss() * 2.4, Math.sin(t) * r * .6) } return { p: a } }
  const shapes = [brain(), bubble(), shield(), glasses(), cloud()].map(s => ({ p: s.p, c: s.c || base }));

  /* dónde vive cada figura: computadora (x, y, escala) y celular (y, escala) */
  const DESK = [[2.05, .05, 1.05], [2.6, -.2, .95], [2.6, -.3, .88], [1.9, -.3, .8], [2.6, -.1, 1]];
  const MOB = [[1.05, .62], [1.15, .6], [1.12, .58], [1.12, .5], [1.2, .62]];

  const pos = new Float32Array(shapes[0].p), col = new Float32Array(base), cur = new Float32Array(pos);
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 64; const dx = dot.getContext('2d'), gr = dx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); dx.fillStyle = gr; dx.fillRect(0, 0, 64, 64);
  const mat = new T.PointsMaterial({ size: small ? .07 : .06, map: new T.CanvasTexture(dot), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .9 });
  const grp = new T.Group(); grp.add(new T.Points(geo, mat)); scene.add(grp);
  const ring = new T.Mesh(new T.TorusGeometry(2.9, .006, 8, 200), new T.MeshBasicMaterial({ color: 0xC9992E, transparent: true, opacity: .5 })); ring.rotation.x = 1.25; grp.add(ring);
  const ring2 = new T.Mesh(new T.TorusGeometry(3.4, .004, 8, 200), new T.MeshBasicMaterial({ color: 0xC3A2BC, transparent: true, opacity: .28 })); ring2.rotation.x = 1.1; ring2.rotation.y = .4; grp.add(ring2);
  const netGeo = new T.BufferGeometry(); netGeo.setAttribute('position', new T.BufferAttribute(netPts, 3));
  const net = new T.LineSegments(netGeo, new T.LineBasicMaterial({ color: 0xC3A2BC, transparent: true, opacity: .38, blending: T.AdditiveBlending, depthWrite: false })); grp.add(net);

  let M = false;
  function size() { const w = innerWidth, h = innerHeight; M = w < 900; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
  size(); addEventListener('resize', size);
  const place = (k) => M ? [0, MOB[k][0], MOB[k][1]] : DESK[k];

  const secs = [...document.querySelectorAll('[data-shape]')];
  function target() { const mid = innerHeight * .55; let k = 0, f = 0;
    for (let i = 0; i < secs.length; i++) { const r = secs[i].getBoundingClientRect(); if (r.top <= mid) { k = i; f = 0; const nx = secs[i + 1]; if (nx) { const r2 = nx.getBoundingClientRect(); f = Math.min(1, Math.max(0, (mid - (r2.top - innerHeight * .35)) / (innerHeight * .35))) } } }
    const a = +secs[k].dataset.shape, b = secs[k + 1] ? +secs[k + 1].dataset.shape : a; return [a, b, f] }
  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5 }, { passive: true });
  const sm = t => t * t * (3 - 2 * t);
  const gp = [0, 0, 1];

  let running = false;
  function frame(t) {
    if (isCalm() || document.hidden) { running = false; return }
    const [a, b, f] = target(), e = sm(f), A = shapes[a], B = shapes[b], tt = t * .001;
    for (let i = 0; i < N * 3; i += 3) {
      const w = i * .37;
      for (let k = 0; k < 3; k++) { const g = A.p[i + k] + (B.p[i + k] - A.p[i + k]) * e; cur[i + k] += (g - cur[i + k]) * .06; const gc = A.c[i + k] + (B.c[i + k] - A.c[i + k]) * e; col[i + k] += (gc - col[i + k]) * .06 }
      pos[i] = cur[i] + Math.sin(tt * 1.3 + w) * .016; pos[i + 1] = cur[i + 1] + Math.cos(tt * 1.1 + w) * .016; pos[i + 2] = cur[i + 2];
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    const pa = place(a), pb = place(b); for (let k = 0; k < 3; k++) gp[k] += ((pa[k] + (pb[k] - pa[k]) * e) - gp[k]) * .06;
    grp.position.set(gp[0], gp[1], 0); grp.scale.setScalar(gp[2]);
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    const glassesOn = (a === 3 && e < .5) || (b === 3 && e >= .5);
    const spin = (a === 0 && b === 0) ? tt * .12 : glassesOn ? -.28 + Math.sin(tt * .5) * .12 : Math.sin(tt * .25) * .25;
    grp.rotation.y = spin + mx * .8; grp.rotation.x = my * .45 + (glassesOn ? .08 : 0);
    const ro = Math.max(0, 1 - (a === 0 ? e : 1)); ring.material.opacity = .5 * ro; ring2.material.opacity = .28 * ro; net.material.opacity = .38 * ro; ring.rotation.z = tt * .2; ring2.rotation.z = -tt * .15;
    R.render(scene, cam);
    requestAnimationFrame(frame);
  }
  function still() { const [a] = target(), p = place(a); pos.set(shapes[a].p); cur.set(shapes[a].p); col.set(shapes[a].c); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; gp[0] = p[0]; gp[1] = p[1]; gp[2] = p[2]; grp.position.set(p[0], p[1], 0); grp.scale.setScalar(p[2]); grp.rotation.set(0, a === 3 ? -.3 : -.2, 0); ring.material.opacity = a === 0 ? .5 : 0; ring2.material.opacity = a === 0 ? .28 : 0; net.material.opacity = a === 0 ? .38 : 0; R.render(scene, cam) }
  function go() { if (isCalm()) { still(); return } if (!running && !document.hidden) { running = true; requestAnimationFrame(frame) } }
  addEventListener('scroll', () => { if (isCalm()) still() }, { passive: true });
  addEventListener('resize', () => { if (isCalm()) still() });
  document.addEventListener('visibilitychange', go);
  document.addEventListener('wm:prefs', go);
  go();
})();
