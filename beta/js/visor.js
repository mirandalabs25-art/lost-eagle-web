/* Beta 3 — «Questions»: la escena de la señora con el visor (Google Flow, referencial) se ve en movimiento en bucle
   mientras está en pantalla y se pausa al salir. Con movimiento reducido queda la imagen final quieta. */
const v = document.querySelector('.faq__visor video');
if (v) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) v.poster = v.dataset.fin;
  else {
    v.loop = true;
    new IntersectionObserver(([e]) => { if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); }, { threshold: 0.25 }).observe(v);
  }
}
