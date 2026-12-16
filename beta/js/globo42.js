// GENERADO por construir4.js (Beta 4.2) desde globo3.js: no editar a mano.
/* Lost Eagle — sección del globo, Beta 3: planeta realista (tierra3.js) y giro más rápido entre lugares.
   El planeta (módulo tierra.js) queda fijo y gira hasta cada lugar mientras pasan sus tarjetas.
   Movimiento continuo: respiración de cámara, balanceo y nubes que derivan aunque no haya scroll.
   Sin WebGL2 o con movimiento reducido queda como lista de tarjetas (clase .globe--quieto). */
import * as THREE from '../../assets/vendor/three.module.min.js';
import { crearPlaneta, soportaWebGL2, angulos } from './tierra3.js';

const seccion = document.querySelector('.globe');
const canvas = document.getElementById('globo');
const lugares = [...document.querySelectorAll('.place')];
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!seccion || !canvas || REDUCE || !soportaWebGL2()) {
  seccion && seccion.classList.add('globe--quieto');
} else {
  // optimización: el planeta (texturas 4K) se crea recién cuando la sección se acerca
  const io0 = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io0.disconnect(); iniciar(); } }, { rootMargin: '200% 0px' });
  io0.observe(seccion);
}

function iniciar() {
  const escenario = canvas.parentElement;
  const dpr = window.devicePixelRatio || 1;
  // menos memoria gráfica: resolución máx. 1,5× y sin antialias cuando la pantalla ya es nítida
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: dpr < 1.5, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.5, dpr));
  // Si el navegador apaga el 3D (falta de memoria), se muestra una foto del planeta en vez de un recuadro blanco
  canvas.addEventListener('webglcontextlost', () => seccion.classList.add('globe--sin3d'));
  canvas.addEventListener('webglcontextrestored', () => seccion.classList.remove('globe--sin3d'));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camara.position.set(0, 0, 5);

  THREE.DefaultLoadingManager.onLoad = () => seccion.classList.add('globe--cargado');
  const P = crearPlaneta(THREE, renderer, '../assets/img/tierra-nasa.webp');
  escena.add(P.inclinacion, P.atmosfera);

  const pines = lugares.map((li) => (li.hasAttribute('data-sin-punto') ? null : P.crearPin(+li.dataset.lat, +li.dataset.lon)));

  const estado = { ry: angulos(THREE, 36.88, -111.51).ry, rx: 0.12, auto: true };
  let activo = -1;

  function enfocar(i) {
    if (i === activo) return;
    activo = i;
    const li = lugares[i];
    const { ry, rx } = angulos(THREE, +li.dataset.lat, +li.dataset.lon);
    let delta = ry - estado.ry;
    delta = Math.atan2(Math.sin(delta), Math.cos(delta)); // camino más corto
    estado.auto = false;
    const destino = { ry: estado.ry + delta, rx };
    if (window.gsap) window.gsap.to(estado, { ...destino, duration: 1.2, ease: 'power3.inOut' });
    else Object.assign(estado, destino);
    pines.forEach((p, k) => {
      if (!p) return;
      const on = k === i;
      if (window.gsap) window.gsap.to(p.nucleo.scale, { x: on ? 1.7 : 1, y: on ? 1.7 : 1, z: on ? 1.7 : 1, duration: 0.6, ease: 'power2.out' });
      else p.nucleo.scale.setScalar(on ? 1.7 : 1);
      p.rayo.material.opacity = on ? 0.55 : 0;
    });
    lugares.forEach((l, k) => l.classList.toggle('is-on', k === i));
    seccion.dispatchEvent(new CustomEvent('lugar', { detail: { i } }));
  }

  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => { if (e.isIntersecting) enfocar(lugares.indexOf(e.target)); });
  }, { rootMargin: '-48% 0px -48% 0px' });
  lugares.forEach((l) => io.observe(l));

  seccion.addEventListener('lugar', (e) => {
    document.querySelectorAll('.globe__index a').forEach((a, k) => { a.classList.toggle('is-on', k === e.detail.i); a.toggleAttribute('aria-current', k === e.detail.i); });
  });

  const zBase = () => (camara.aspect < 0.9 ? 5 : 5.9);
  function medir() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    camara.position.z = zBase();
    camara.updateProjectionMatrix();
  }
  medir();
  addEventListener('resize', medir);
  if (window.ResizeObserver) new ResizeObserver(medir).observe(escenario);

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(seccion);
  /* Arrastrar el planeta con el mouse o el dedo para girarlo de derecha a izquierda */
  let arr = false, xPrev = 0, extra = 0, inercia = 0;
  canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', (e) => { arr = true; xPrev = e.clientX; inercia = 0; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', (e) => { if (!arr) return; const d = (e.clientX - xPrev) * 0.006; xPrev = e.clientX; extra += d; inercia = d; });
  const soltar = () => { arr = false; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', soltar); canvas.addEventListener('pointercancel', soltar);
  const reloj = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const t = reloj.getElapsedTime();
    if (estado.auto) estado.ry += 0.006;
    if (!arr) { extra += inercia; inercia *= 0.94; }
    P.giro.rotation.y = extra + estado.ry + Math.sin(t * 0.22) * 0.045 + t * 0.006;
    P.inclinacion.rotation.x = estado.rx + Math.sin(t * 0.17) * 0.014;
    P.inclinacion.rotation.z = Math.sin(t * 0.13) * 0.012;
    
    P.matNubes.uniforms.t.value = t;
    camara.position.z += (zBase() + Math.sin(t * 0.35) * 0.05 - camara.position.z) * 0.05;
    pines.forEach((p, k) => {
      if (!p) return;
      const ciclo = (t * 0.7 + k * 0.37) % 1;
      if (k === activo) {
        p.onda.scale.setScalar(1 + ciclo * 2.2);
        p.onda.material.opacity = 0.85 * (1 - ciclo);
        p.rayo.material.opacity = 0.35 + Math.sin(t * 2.2) * 0.12;
      } else p.onda.material.opacity = 0;
    });
    renderer.render(escena, camara);
  });
  seccion.classList.add('globe--listo');
}
