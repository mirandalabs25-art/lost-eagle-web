/* Beta 4 · Lost Eagle: desplazamiento suave, cabecera, pasos, video de #places, CTAs y formulario. */
(() => {
  'use strict';
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Desplazamiento suave
  let lenis = null;
  if (!REDUCE && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1 });
    window.__lenis = lenis;
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  // Anclas internas
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const arriba = id === '#inicio';
    const destino = arriba ? 0 : document.querySelector(id);
    if (destino === null) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(destino, { offset: arriba ? 0 : -68, duration: 1.4, force: true });
    else if (arriba) scrollTo({ top: 0, behavior: REDUCE ? 'instant' : 'smooth' });
    else destino.scrollIntoView({ behavior: REDUCE ? 'instant' : 'smooth' });
    if (!arriba) { destino.setAttribute('tabindex', '-1'); destino.focus({ preventScroll: true }); }
  });

  // Cabecera sólida al bajar
  const top = document.querySelector('.top');
  if (top) {
    const solido = () => top.classList.toggle('is-solid', scrollY > 40);
    addEventListener('scroll', solido, { passive: true });
    solido();
  }

  // Pasos del proceso: avanzan solos mientras se ven; clic elige
  const pasos = [...document.querySelectorAll('.process .step')];
  const fotos = [...document.querySelectorAll('.process__media img')];
  if (pasos.length) {
    let i = 0, timer = 0, visible = false, fijo = false;
    const activar = (n) => {
      i = n;
      pasos.forEach((p, k) => p.classList.toggle('is-on', k === n));
      fotos.forEach((f, k) => f.classList.toggle('is-on', k === n));
    };
    const ciclo = () => {
      clearInterval(timer);
      if (visible && !fijo && !REDUCE) timer = setInterval(() => activar((i + 1) % pasos.length), 3800);
    };
    pasos.forEach((p, n) => p.addEventListener('click', () => { fijo = true; clearInterval(timer); activar(n); }));
    const sec = document.querySelector('.process');
    if (sec) new IntersectionObserver(([e]) => { visible = e.isIntersecting; ciclo(); }, { threshold: 0.35 }).observe(sec);
  }

  // Video de la cascada en #places (carga diferida, pausa fuera de vista)
  const lug = document.querySelector('.lugares4');
  const lv = lug && lug.querySelector('video');
  if (lv && !REDUCE && !new URLSearchParams(location.search).has('captura')) {
    lv.addEventListener('playing', () => lv.classList.add('is-play'), { once: true });
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!lv.getAttribute('src')) {
          const movil = matchMedia('(max-aspect-ratio: 3/5)').matches && lv.dataset.srcMovil;
          lv.src = movil ? lv.dataset.srcMovil : lv.dataset.src;
        }
        const p = lv.play(); if (p) p.catch(() => {});
      } else lv.pause();
    }, { rootMargin: '200px 0px' }).observe(lug);
  }

  // «View Experience» abre la galería en ese lugar
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-abrir]');
    if (b) document.dispatchEvent(new CustomEvent('cinta:abrir', { detail: { id: b.dataset.abrir } }));
  });

  // Qué botón trajo al formulario (talk / demo)
  const form = document.getElementById('form');
  const cta = form && form.querySelector('input[name="cta"]');
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-cta]');
    if (a && cta) cta.value = a.dataset.cta;
  });

  // Formulario (vista previa: todavía sin destino)
  if (form) {
    const estado = form.querySelector('.form__status');
    const ENDPOINT = null; // REVISAR: conectar a correo o CRM del cliente
    const correo = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.elements.website && form.elements.website.value) return;
      form.querySelectorAll('[aria-invalid]').forEach((c) => c.removeAttribute('aria-invalid'));
      const faltan = [...form.querySelectorAll('[required]')].filter((c) => !c.value.trim() || (c.type === 'email' && !correo.test(c.value.trim())));
      if (faltan.length) {
        faltan.forEach((c) => c.setAttribute('aria-invalid', 'true'));
        estado.textContent = 'Please add your name, a valid work email and a few words about your project.';
        estado.className = 'form__status is-error';
        faltan[0].focus();
        return;
      }
      if (!ENDPOINT) {
        estado.textContent = '[Preview] The form is not connected yet. Your message was not sent.';
        estado.className = 'form__status is-error';
      }
    });
  }
})();
