/* wm-base.js · Comportamiento compartido del sitio
   Panel "Lee a tu manera" (dislexia y calma, claves wm-dys / wm-calm, iguales en todo el sitio),
   navegación que se vuelve sólida al hacer scroll y aparición de bloques .reveal.
   Las preferencias se aplican antes de pintar con el script en línea del <head>.
   Emite el evento "wm:prefs" en document cuando cambia una preferencia. */
(() => {
  const root = document.documentElement, $ = id => document.getElementById(id);
  const store = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} } };

  const btn = $('a11y-btn'), panel = $('a11y');
  if (btn && panel) {
    const open = on => { panel.hidden = !on; btn.setAttribute('aria-expanded', String(on)); if (on) $('sw-dys').focus() };
    btn.addEventListener('click', e => { e.stopPropagation(); open(panel.hidden) });
    document.addEventListener('click', e => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) open(false) });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus() } });
    for (const k of ['dys', 'calm']) {
      const sw = $('sw-' + k);
      if (!sw) continue;
      sw.setAttribute('aria-checked', String(root.classList.contains(k)));
      sw.addEventListener('click', () => {
        const on = sw.getAttribute('aria-checked') !== 'true';
        root.classList.toggle(k, on); sw.setAttribute('aria-checked', String(on)); store.set('wm-' + k, on ? '1' : '0');
        document.dispatchEvent(new CustomEvent('wm:prefs'));
      });
    }
  }

  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  rm.addEventListener('change', () => {
    if (store.get('wm-calm') !== null) return;
    root.classList.toggle('calm', rm.matches);
    const sw = $('sw-calm'); if (sw) sw.setAttribute('aria-checked', String(rm.matches));
    document.dispatchEvent(new CustomEvent('wm:prefs'));
  });

  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal,.grid4,.firma').forEach(el => io.observe(el));

  const top = $('top');
  if (top) { const f = () => top.classList.toggle('solid', scrollY > 40); addEventListener('scroll', f, { passive: true }); f() }
})();
