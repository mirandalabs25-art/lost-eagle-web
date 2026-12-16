/* Lost Eagle — mejoras de usabilidad v6 (beta).
   1) Menú en celular (antes los enlaces desaparecían y no había cómo navegar).
   2) Enlace activo en la cabecera según la sección que se está viendo.
   3) Botón de volver arriba al bajar mucho. */
(function () {
  const top = document.getElementById('top-bar');
  const btn = document.querySelector('.top__menu');
  const menu = document.getElementById('menu');
  if (btn && menu) {
    const cerrar = () => { btn.setAttribute('aria-expanded', 'false'); menu.classList.remove('is-open'); document.documentElement.classList.remove('menu-abierto'); };
    const abrir = () => { btn.setAttribute('aria-expanded', 'true'); menu.classList.add('is-open'); document.documentElement.classList.add('menu-abierto'); };
    btn.addEventListener('click', () => (btn.getAttribute('aria-expanded') === 'true' ? cerrar() : abrir()));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', cerrar));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { cerrar(); btn.focus(); } });
    addEventListener('resize', () => { if (innerWidth > 960) cerrar(); });
    document.addEventListener('click', (e) => { if (!top.contains(e.target) && !menu.contains(e.target)) cerrar(); });
  }

  // Enlace activo
  const enlaces = [...document.querySelectorAll('.top__links a, .menu a')];
  const mapa = new Map();
  enlaces.forEach((a) => { const id = a.getAttribute('href'); if (id && id.startsWith('#') && id.length > 1) { (mapa.get(id) || mapa.set(id, []).get(id)).push(a); } });
  const secciones = [...mapa.keys()].map((id) => document.querySelector(id)).filter(Boolean);
  if (secciones.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { const id = '#' + e.target.id; enlaces.forEach((a) => a.classList.remove('is-active')); (mapa.get(id) || []).forEach((a) => a.classList.add('is-active')); } });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secciones.forEach((s) => io.observe(s));
    addEventListener('scroll', () => { if (scrollY < innerHeight * 0.6) enlaces.forEach((a) => a.classList.remove('is-active')); }, { passive: true });
  }

  // Volver arriba
  const up = document.querySelector('.to-top');
  if (up) {
    addEventListener('scroll', () => up.classList.toggle('is-on', scrollY > innerHeight * 2.2), { passive: true });
    up.addEventListener('click', () => { const l = window.__lenis; if (l) l.scrollTo(0, { duration: 1.6 }); else scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); });
  }
})();
