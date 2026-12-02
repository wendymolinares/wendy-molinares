/* wm-motion.js · Efectos compartidos (requiere wm-base.js): páginas de producto y guías
   Aura WebGL del hero, manifiesto cinético, partículas "Tu marca.", contador
   de capacidades y movimiento del retrato. Todo es decorativo: el texto ya está
   en el HTML. Con modo calma, movimiento reducido o sin WebGL se muestra el
   estado final estático. La frase de las partículas se lee de data-word. */
(() => {
  const root = document.documentElement, $ = s => document.querySelector(s);
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const calm = () => root.classList.contains('calm');

  /* AURA: shader líquido Uva/Tinta con brillo de oro */
  const aura = (() => {
    const c = $('#aura'); const gl = c && c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return { kick() {} };
    const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    const fs = `precision mediump float;uniform vec2 r;uniform float t,s;uniform vec2 m;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=(gl_FragCoord.xy-.5*r)/r.y*1.7+(m-.5)*.5;
vec2 q=vec2(fbm(p+.05*t),fbm(p+vec2(5.2,1.3)-.04*t));
vec2 w=vec2(fbm(p+3.*q+vec2(1.7,9.2)+.07*t),fbm(p+3.*q+vec2(8.3,2.8)-.05*t));
float f=fbm(p+3.*w);
vec3 ink=vec3(.106,.09,.102),deep=vec3(.25,.15,.24),uva=vec3(.51,.32,.48),gold=vec3(.79,.6,.18);
vec3 c=mix(ink,deep,smoothstep(.25,.7,f));c=mix(c,uva,smoothstep(.58,.95,f)*.7);
c+=gold*pow(smoothstep(.55,1.,f*length(w)),4.)*.6;
float v=smoothstep(1.3,.2,length((uv-.5)*vec2(1.,1.15)));c=mix(ink,c,v*(1.-s));
c+=(h(gl_FragCoord.xy+fract(t))-.5)*.035;gl_FragColor=vec4(c,1.);}`;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return { kick() {} };
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(pr, k), ur = U('r'), ut = U('t'), us = U('s'), um = U('m');
    let vis = true, raf = 0, last = 0, started = false, mx = .5, my = .5, tx = .5, ty = .5; const t0 = performance.now();
    const size = () => { const q = innerWidth < 700 ? .35 : .5; c.width = Math.max(1, c.clientWidth * q | 0); c.height = Math.max(1, c.clientHeight * q | 0); gl.viewport(0, 0, c.width, c.height) };
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth; ty = 1 - e.clientY / innerHeight }, { passive: true });
    function draw(now) {
      if (!calm() && now - last < 32) { raf = vis ? requestAnimationFrame(draw) : 0; return }
      last = now; mx += (tx - mx) * .08; my += (ty - my) * .08;
      gl.uniform2f(ur, c.width, c.height); gl.uniform1f(ut, calm() ? 12 : (now - t0) / 1000);
      gl.uniform1f(us, clamp(scrollY / innerHeight) * .85); gl.uniform2f(um, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3); c.classList.add('on');
      raf = (!calm() && vis) ? requestAnimationFrame(draw) : 0;
    }
    function kick() { if (!started) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(draw) }
    new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis && !raf) kick() }).observe(c);
    addEventListener('resize', () => { size(); if (!raf) kick() }); size();
    /* arranca cuando la página ya cargó y el hilo está libre, para no competir con el contenido */
    const start = () => { started = true; kick() };
    addEventListener('load', () => ('requestIdleCallback' in window) ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300), { once: true });
    return { kick };
  })();

  /* PARTÍCULAS: polvo disperso que forma la frase de data-word */
  const dust = (() => {
    const sec = $('#sistema'), c = $('#dust'); if (!sec || !c) return { kick() {}, set() {} };
    const x = c.getContext('2d'), word = c.dataset.word || 'Tu marca.';
    let P = [], W = 0, H = 0, dpr = 1, p = 1, raf = 0, vis = false, built = false;
    function build() {
      dpr = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr;
      const o = document.createElement('canvas'), ox = o.getContext('2d'); o.width = W; o.height = H;
      const fam = getComputedStyle(root).getPropertyValue('--display').trim() || 'sans-serif';
      let fs = 200; ox.font = '800 ' + fs + 'px ' + fam; fs = Math.min(fs * W * (W < 600 ? .94 : .84) / ox.measureText(word).width, H * .32);
      ox.font = '800 ' + fs + 'px ' + fam; ox.textAlign = 'center'; ox.textBaseline = 'middle'; ox.fillStyle = '#fff'; ox.fillText(word, W / 2, H * .56);
      const d = ox.getImageData(0, 0, W, H).data, T = [], step = W < 600 ? 3 : 4;
      for (let y = 0; y < H; y += step) for (let xx = 0; xx < W; xx += step) if (d[(y * W + xx) * 4 + 3] > 128) T.push([xx, y]);
      const N = Math.min(T.length, W < 600 ? 1600 : 4200); P = [];
      for (let i = 0; i < N; i++) { const t = T[(i * T.length / N) | 0]; P.push({ tx: t[0], ty: t[1], sx: Math.random() * W, sy: Math.random() * H, ph: Math.random() * 6.28, d: Math.random() * .35, g: Math.random() < .28, r: 1 + Math.random() * 1.6 }) }
    }
    function draw(now) {
      const t = now / 1000; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
      for (const q of P) {
        const k = ease(clamp((p - q.d) / .6)), j = (1 - k) * 14;
        const px = q.sx + (q.tx - q.sx) * k + Math.sin(t * .7 + q.ph) * j, py = q.sy + (q.ty - q.sy) * k + Math.cos(t * .6 + q.ph) * j;
        x.fillStyle = q.g ? 'rgba(201,153,46,' + (.6 + .4 * k) + ')' : 'rgba(246,239,227,' + (.45 + .55 * k) + ')'; x.fillRect(px, py, q.r, q.r);
      }
      raf = (!calm() && vis) ? requestAnimationFrame(draw) : 0;
    }
    function kick() { if (!built) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(draw) }
    /* se prepara solo cuando la sección se acerca a la pantalla */
    const ready = document.fonts ? document.fonts.ready : Promise.resolve();
    new IntersectionObserver(e => { if (e[0].isIntersecting && !built) ready.then(() => { build(); built = true; kick() }) }, { rootMargin: '100% 0px' }).observe(c);
    new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) kick() }).observe(c);
    let rt; addEventListener('resize', () => { if (!built) return; clearTimeout(rt); rt = setTimeout(() => { build(); kick() }, 200) });
    document.addEventListener('wm:prefs', () => { if (built) { build(); kick() } });
    return { kick, set(v) { p = v; sec.classList.toggle('done', v > .75) } };
  })();

  /* MANIFIESTO y CAPACIDADES */
  const maniEl = $('.mani'), mT = $('.mani-track'), sT = $('.dust-track'), capT = $('.caps-track');
  const capEls = [...document.querySelectorAll('#capacidades .cap')], chN = [...document.querySelectorAll('#capacidades .ch-name')];
  const cnum = $('#cnum'), tk = $('#ticks'); if (tk) tk.innerHTML = '<i></i>'.repeat(capEls.length);
  const tks = tk ? [...tk.children] : [], port = $('#portrait img');
  const prog = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)) };
  let tick = false;
  function frame() {
    tick = false;
    if (!root.classList.contains('mo')) {
      if (maniEl) { maniEl.style.removeProperty('--m'); maniEl.style.removeProperty('--m3') }
      capEls.forEach(c => { c.style.removeProperty('--d'); c.style.removeProperty('--a'); c.classList.remove('far') });
      dust.set(1); return;
    }
    if (mT) { const m = prog(mT); maniEl.style.setProperty('--m', clamp(m / .8).toFixed(4)); maniEl.style.setProperty('--m3', clamp((m - .55) / .3).toFixed(3)) }
    if (sT) dust.set(clamp((prog(sT) - .02) / .5));
    if (capT && capEls.length) {
      const last = capEls.length - 1, cur = clamp((prog(capT) - .03) / .9) * last, k = Math.round(cur);
      capEls.forEach((c, i) => { const d = i - cur; c.style.setProperty('--d', d.toFixed(3)); c.style.setProperty('--a', Math.min(Math.abs(d), 3).toFixed(3)); c.classList.toggle('far', Math.abs(d) > 2.6) });
      cnum.textContent = String(k + 1).padStart(2, '0'); tks.forEach((t, i) => t.classList.toggle('on', i <= k));
      chN.forEach((n, j) => n.classList.toggle('cur', j === Math.floor(k / 3)));
    }
    if (port) { const r = port.parentElement.getBoundingClientRect(); port.style.setProperty('--y', ((r.top + r.height / 2 - innerHeight / 2) * -.06).toFixed(1)) }
  }
  const onScroll = () => { if (!tick) { tick = true; requestAnimationFrame(frame) } };
  function mode() { root.classList.toggle('mo', !calm() && innerHeight >= 520); aura.kick(); dust.kick(); onScroll() }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', mode);
  document.addEventListener('wm:prefs', mode);
  mode();
})();

/* Guías: cifras que cuentan al aparecer, botones para copiar textos y lista de verificación.
   El valor final, el texto a copiar y las casillas existen en el HTML; esto solo los mejora. */
(() => {
  const root = document.documentElement;
  const io = new IntersectionObserver(es => {
    for (const e of es) {
      if (!e.isIntersecting) continue; io.unobserve(e.target);
      const el = e.target, to = parseFloat(el.dataset.to), pre = el.dataset.pre || '', suf = el.dataset.suf || '', fin = el.textContent;
      if (root.classList.contains('calm') || !to) continue;
      const t0 = performance.now(), dur = 1400;
      const step = now => { const k = Math.min(1, (now - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
        el.textContent = k < 1 ? pre + v.toLocaleString('en-US') + suf : fin; if (k < 1) requestAnimationFrame(step) };
      requestAnimationFrame(step);
    }
  }, { threshold: .6 });
  document.querySelectorAll('.count[data-to]').forEach(el => io.observe(el));

  document.querySelectorAll('button.copy[data-target]').forEach(b => {
    b.hidden = false;
    b.addEventListener('click', async () => {
      const t = document.getElementById(b.dataset.target), label = b.textContent;
      try { await navigator.clipboard.writeText(t.innerText.trim()); b.textContent = b.dataset.done || '✓'; }
      catch (e) { const r = document.createRange(); r.selectNodeContents(t); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      setTimeout(() => { b.textContent = label }, 1800);
    });
  });

  const list = document.querySelector('.checklist');
  if (list) {
    const boxes = [...list.querySelectorAll('input[type=checkbox]')], out = document.getElementById('check-out');
    const upd = () => { const n = boxes.filter(b => b.checked).length; if (out) out.textContent = out.dataset.tpl.replace('{n}', n).replace('{t}', boxes.length); list.classList.toggle('all', n === boxes.length) };
    boxes.forEach(b => b.addEventListener('change', upd)); upd();
  }
})();
