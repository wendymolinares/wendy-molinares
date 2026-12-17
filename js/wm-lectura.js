/* wm-lectura.js · Ayudas de lectura (requiere wm-base.js): artículos y guías
   Barra de progreso, índice que marca la sección actual, botones para copiar
   textos, lista de verificación con contador y cifras que cuentan al aparecer.
   Todo el contenido ya está en el HTML; esto solo lo mejora. */
(() => {
  const root = document.documentElement, calm = () => root.classList.contains('calm');

  const bar = document.querySelector('.progress'), art = document.querySelector('.art');
  if (bar && art) {
    let t = false;
    const f = () => { t = false; const r = art.getBoundingClientRect(); bar.style.setProperty('--read', Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))).toFixed(3)) };
    addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(f) } }, { passive: true }); f();
  }

  const links = [...document.querySelectorAll('.toc a[href^="#"]')];
  if (links.length) {
    const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver(es => {
      for (const e of es) if (e.isIntersecting) { const a = sec.get(e.target); if (a) { links.forEach(l => l.removeAttribute('aria-current')); a.setAttribute('aria-current', 'true'); const ol = a.closest('.uni .toc ol'); if (ol) ol.scrollTo({ left: a.offsetLeft - ol.offsetLeft - (ol.clientWidth - a.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' }) } }
    }, { rootMargin: '-20% 0px -70% 0px' });
    const sec = new Map();
    map.forEach((a, id) => { const h = document.getElementById(id); if (!h) return; const el = h.closest('section') || h; sec.set(el, a); io.observe(el) });
  }

  /* copiar: botones con data-target (guías) o dentro de .copy (artículos) */
  const copy = async (b, text) => {
    const label = b.innerHTML;
    try { await navigator.clipboard.writeText(text.trim()); b.textContent = b.dataset.done || (root.lang === 'en' ? 'Copied' : 'Copiado') }
    catch (e) { b.textContent = root.lang === 'en' ? 'Select and copy' : 'Selecciona y copia' }
    setTimeout(() => { b.innerHTML = label }, 1800);
  };
  document.querySelectorAll('button.copy[data-target]').forEach(b => { b.hidden = false; b.addEventListener('click', () => copy(b, document.getElementById(b.dataset.target).innerText)) });
  document.querySelectorAll('.copy .copy-act button').forEach(b => b.addEventListener('click', () => copy(b, b.closest('.copy').querySelector('.bubble').innerText)));

  /* listas de verificación */
  document.querySelectorAll('.checklist,.checks').forEach(list => {
    const boxes = [...list.querySelectorAll('input[type=checkbox]')], out = list.parentElement.querySelector('.check-out');
    const upd = () => { const n = boxes.filter(b => b.checked).length; if (out) out.textContent = out.dataset.tpl.replace('{n}', n).replace('{t}', boxes.length); list.classList.toggle('all', n === boxes.length) };
    boxes.forEach(b => b.addEventListener('change', upd)); upd();
  });

  /* cifras que cuentan al aparecer */
  const io2 = new IntersectionObserver(es => {
    for (const e of es) {
      if (!e.isIntersecting) continue; io2.unobserve(e.target);
      const el = e.target, to = parseFloat(el.dataset.to), pre = el.dataset.pre || '', suf = el.dataset.suf || '', fin = el.textContent;
      if (calm() || !to) continue;
      const t0 = performance.now();
      const step = now => { const k = Math.min(1, (now - t0) / 1400), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
        el.textContent = k < 1 ? pre + v.toLocaleString('en-US') + suf : fin; if (k < 1) requestAnimationFrame(step) };
      requestAnimationFrame(step);
    }
  }, { threshold: .6 });
  document.querySelectorAll('.count[data-to]').forEach(el => io2.observe(el));
})();
