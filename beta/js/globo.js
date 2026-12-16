/* Lost Eagle — sección del globo (beta, igual en las dos versiones).
   El planeta (módulo tierra.js) queda fijo y gira hasta cada lugar mientras pasan sus tarjetas.
   Movimiento continuo: respiración de cámara, balanceo y nubes que derivan aunque no haya scroll.
   Sin WebGL2 o con movimiento reducido queda como lista de tarjetas (clase .globe--quieto). */
import * as THREE from '../../assets/vendor/three.module.min.js';
import { crearPlaneta, soportaWebGL2, angulos } from './tierra.js';

const seccion = document.querySelector('.globe');
const canvas = document.getElementById('globo');
const lugares = [...document.querySelectorAll('.place')];
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!seccion || !canvas || REDUCE || !soportaWebGL2()) {
  seccion && seccion.classList.add('globe--quieto');
} else {
  iniciar();
}

function iniciar() {
  const escenario = canvas.parentElement;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camara.position.set(0, 0, 5);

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
    if (window.gsap) window.gsap.to(estado, { ...destino, duration: 2.1, ease: 'power3.inOut' });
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
  const reloj = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const t = reloj.getElapsedTime();
    if (estado.auto) estado.ry += 0.0028;
    P.giro.rotation.y = estado.ry + Math.sin(t * 0.22) * 0.045 + t * 0.006;
    P.inclinacion.rotation.x = estado.rx + Math.sin(t * 0.17) * 0.014;
    P.inclinacion.rotation.z = Math.sin(t * 0.13) * 0.012;
    P.nubes.rotation.y = t * 0.011;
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
