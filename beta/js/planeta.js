/* Lost Eagle — portada Beta 2: el planeta gira, se acerca a un lugar y se abre a su video real.
   Ciclo por lugar (en segundos, ver TIEMPOS): GIRAR hasta el lugar → ACERCAR la cámara mientras se abre el «portal» con el video
   → VER el lugar → VOLVER al planeta y pasar al siguiente.
   Intro: la primera vez que se abre la pestaña (por sesión) el planeta gira solo unos segundos antes de empezar el ciclo;
   en las visitas siguientes de la misma sesión (recargar, volver a la página) salta la intro y empieza directo.
   Se pausa cuando la pestaña no está visible, cuando la portada sale de pantalla y con el botón de pausa.
   Movimiento reducido: no hay ciclo automático; el visitante elige el lugar con los puntos. Fotos y videos reales de Lost Eagle. */
import * as THREE from '../../assets/vendor/three.module.min.js';
import { crearPlaneta, soportaWebGL2, angulos } from './tierra.js';

const hero = document.querySelector('.hero');
const canvas = document.getElementById('gl');
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAPTURA = new URLSearchParams(location.search).has('captura');

/* Tiempos del ciclo, en segundos (todo ajustable aquí) */
export const TIEMPOS = { introGiro: 3.2, girar: 2.2, acercar: 2.0, portalAbre: 1.5, ver: 5.0, volver: 1.6 };

/* Coordenadas a nivel región (no se muestran). Solo lugares con ubicación confirmada por el nombre del archivo o de la web.
   REVISAR: Palcoyo (Perú, por confirmar con el cliente). Flores y la cueva derrumbada no entran: se desconoce su lugar. */
const LUGARES = [
  { name: 'Costa Rica', where: 'Central America', lat: 9.75, lon: -83.75, video: 'media/costa-rica.mp4', poster: 'media/costa-rica.jpg' },
  { name: 'Borneo', where: 'Southeast Asia', lat: 1.0, lon: 114.0, video: 'media/borneo.mp4', poster: 'media/borneo.jpg' },
  { name: 'Horseshoe Bend', where: 'Arizona, United States', lat: 36.88, lon: -111.51, poster: '../assets/img/horseshoe-bend.webp' },
  { name: 'Zion', where: 'Utah, United States', lat: 37.3, lon: -113.0, video: 'media/zion.mp4', poster: 'media/zion.jpg' },
  { name: 'Palcoyo', where: 'Cusco, Peru · to confirm', lat: -13.95, lon: -71.3, video: 'media/palcoyo.mp4', poster: 'media/palcoyo.jpg' },
  { name: 'California beach', where: 'California, United States', lat: 36.0, lon: -121.6, video: 'media/california-beach.mp4', poster: 'media/california-beach.jpg' },
];

if (!hero || !canvas) { /* sin portada */ }
else if (!soportaWebGL2()) { hero.classList.add('hero--sinwebgl'); activarFallback(); }
else iniciar();

function activarFallback() {
  // Sin WebGL2: los lugares se muestran como fotos a pantalla completa (sin el planeta)
  hero.classList.add('is-dentro');
  const slides = [...hero.querySelectorAll('.hp__portal .hslide')];
  if (slides[0]) { slides[0].classList.add('is-on'); hero.querySelector('.hp__portal').style.clipPath = 'none'; }
}

function iniciar() {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
  const P = crearPlaneta(THREE, renderer, '../assets/img/tierra-nasa.webp');
  const grupo = new THREE.Group();
  grupo.add(P.inclinacion, P.atmosfera);
  escena.add(grupo);
  const pines = LUGARES.map((l) => P.crearPin(l.lat, l.lon));

  const portal = hero.querySelector('.hp__portal');
  const slides = [...hero.querySelectorAll('.hp__portal .hslide')];
  const dots = [...hero.querySelectorAll('.hp__dots button')];
  const nameEl = hero.querySelector('.hud__name'), whereEl = hero.querySelector('.hud__where'), countEl = hero.querySelector('.hud__count');
  const lugarEl = hero.querySelector('.hp__lugar');
  const pauseBtn = hero.querySelector('.hero__pause');
  const bar = hero.querySelector('.hero__bar');
  const gsap = window.gsap;
  const pad = (n) => String(n).padStart(2, '0');

  /* Estado animable */
  const E = { ry: angulos(THREE, LUGARES[0].lat, LUGARES[0].lon).ry - 2.4, rx: 0.1, dive: 0, portal: 0, idle: 1 };
  let vw = 1, vh = 1, aspect = 1, movil = false, px = 1.1, py = 0, escala = 1.2, camZ = 5;
  let activo = 0, pausaUsuario = REDUCE, fuera = false, oculto = document.hidden, tl = null, ciclo = 0, vivo = true;

  function medir() {
    vw = canvas.clientWidth; vh = canvas.clientHeight; if (!vw || !vh) return;
    renderer.setSize(vw, vh, false); aspect = vw / vh; camara.aspect = aspect; camara.updateProjectionMatrix();
    movil = aspect < 0.9;
    camZ = movil ? 4.7 : 5;
    px = movil ? 0 : Math.min(1.05, 0.45 + aspect * 0.33); py = movil ? 0.68 : 0; escala = movil ? 0.66 : 0.86;
    grupo.scale.setScalar(escala);
  }
  medir(); addEventListener('resize', medir);

  const vP = new THREE.Vector3(), vN = new THREE.Vector3(), vTmp = new THREE.Vector3(), cen = new THREE.Vector3();
  const ease = (x) => x * x * (3 - 2 * x);

  /* Pone la cámara: en reposo mira al centro; al «acercar» vuela hacia el pin y lo mira */
  function ponerCamara(t) {
    grupo.position.set(px * (1 - E.dive * 0), py, 0);
    grupo.updateMatrixWorld(true);
    const pin = pines[activo].g;
    pin.getWorldPosition(vP);
    cen.set(grupo.position.x, grupo.position.y, 0);
    vN.copy(vP).sub(cen).normalize();
    const d = ease(Math.min(1, Math.max(0, E.dive)));
    // destino: cerca del pin, sobre su normal
    vTmp.copy(vP).addScaledVector(vN, 0.42);
    const base = camara.position.set(0, 0, camZ + Math.sin(t * 0.35) * 0.05 * E.idle);
    camara.position.lerpVectors(base.clone(), vTmp, d);
    const mira = new THREE.Vector3(0, 0, 0).lerp(vP, d);
    camara.lookAt(mira);
    camara.updateMatrixWorld(true);
  }

  /* Posición del pin en pantalla (para abrir el portal desde ahí) */
  function pinPantalla() {
    const v = new THREE.Vector3(); pines[activo].g.getWorldPosition(v); v.project(camara);
    return { x: (v.x * 0.5 + 0.5) * 100, y: (-v.y * 0.5 + 0.5) * 100 };
  }
  function pintarPortal() {
    const p = pinPantalla();
    const rMax = Math.hypot(vw, vh) * 0.78;
    hero.style.setProperty('--px', p.x.toFixed(2) + '%'); hero.style.setProperty('--py', p.y.toFixed(2) + '%');
    const r = rMax * ease(E.portal);
    portal.style.setProperty('clip-path', `circle(${r.toFixed(1)}px at ${p.x.toFixed(2)}% ${p.y.toFixed(2)}%)`);
    portal.style.setProperty('-webkit-clip-path', `circle(${r.toFixed(1)}px at ${p.x.toFixed(2)}% ${p.y.toFixed(2)}%)`);
    // anillo verde que acompaña la apertura
    hero.style.setProperty('--rr', (r * 1.0).toFixed(1) + 'px');
    hero.style.setProperty('--ro', String(E.portal > 0.02 && E.portal < 0.98 ? 0.9 * (1 - E.portal) : 0));
  }

  function mostrarLugar(i) {
    activo = i;
    const l = LUGARES[i];
    nameEl.textContent = l.name; whereEl.textContent = l.where; countEl.textContent = pad(i + 1) + ' / ' + pad(LUGARES.length);
    if (lugarEl) { lugarEl.querySelector('strong').textContent = l.name; lugarEl.querySelector('em').textContent = l.where; lugarEl.querySelector('span').textContent = pad(i + 1) + ' / ' + pad(LUGARES.length); }
    dots.forEach((d, k) => { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    pines.forEach((p, k) => { p.rayo.material.opacity = k === i ? 0.55 : 0; const s = k === i ? 1.7 : 1; p.nucleo.scale.setScalar(s); });
    slides.forEach((s, k) => {
      const on = k === i; s.classList.toggle('is-on', on);
      if (on) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true');
      const v = s.querySelector('video');
      if (v) { if (on) { try { v.currentTime = 0; } catch (e) {} if (!REDUCE) v.play().catch(() => {}); } else v.pause(); }
    });
  }

  /* ---------- Secuencia de un lugar ---------- */
  function secuencia(i, opciones = {}) {
    const mi = ++ciclo;
    if (tl) tl.kill();
    mostrarLugar(i);
    const l = LUGARES[i];
    const { ry, rx } = angulos(THREE, l.lat, l.lon);
    let d = ry - E.ry; d = Math.atan2(Math.sin(d), Math.cos(d));
    const T = TIEMPOS;
    const girar = opciones.rapido ? 0.9 : T.girar;
    tl = gsap.timeline({ paused: pausado(), onComplete: () => { if (mi === ciclo) secuencia((i + 1) % LUGARES.length); } });
    hero.classList.remove('is-dentro');
    // 1) GIRAR hasta el lugar (el portal ya está cerrado)
    tl.to(E, { ry: E.ry + d, rx, duration: girar, ease: 'power3.inOut' }, 0);
    tl.to(E, { portal: 0, dive: 0, idle: 1, duration: 0.6, ease: 'power2.out' }, 0);
    // 2) ACERCAR la cámara y abrir el portal con el video
    const t2 = girar;
    tl.to(E, { idle: 0, duration: 0.5, ease: 'power2.out' }, t2 - 0.3);
    tl.to(E, { dive: 1, duration: T.acercar, ease: 'power2.inOut' }, t2);
    tl.to(E, { portal: 1, duration: T.portalAbre, ease: 'power2.inOut' }, t2 + T.acercar - T.portalAbre + 0.35);
    tl.call(() => hero.classList.add('is-dentro'), null, t2 + T.acercar - T.portalAbre + 0.2);
    // 3) VER el lugar
    const t3 = t2 + T.acercar + 0.35;
    if (bar) tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: T.ver, ease: 'none' }, t3);
    // 4) VOLVER al planeta
    const t4 = t3 + T.ver;
    tl.call(() => hero.classList.remove('is-dentro'), null, t4 + 0.5);
    tl.to(E, { portal: 0, duration: T.volver - 0.2, ease: 'power2.inOut' }, t4);
    tl.to(E, { dive: 0, duration: T.volver, ease: 'power2.inOut' }, t4 + 0.1);
    tl.to(E, { idle: 1, duration: 0.8, ease: 'power2.out' }, t4 + T.volver - 0.2);
    tl.set({}, {}, t4 + T.volver + 0.15);
    return tl;
  }
  function pausado() { return pausaUsuario || fuera || oculto || CAPTURA; }
  function aplicarPausa() {
    const p = pausado();
    if (tl) tl.paused(p);
    const v = slides.map((s) => s.querySelector('video'))[activo];
    if (v) { if (p) v.pause(); else if (hero.classList.contains('is-dentro')) v.play().catch(() => {}); }
    if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', String(pausaUsuario)); pauseBtn.classList.toggle('is-paused', pausaUsuario); }
  }
  if (pauseBtn) pauseBtn.addEventListener('click', () => { pausaUsuario = !pausaUsuario; aplicarPausa(); });
  document.addEventListener('visibilitychange', () => { oculto = document.hidden; aplicarPausa(); });
  new IntersectionObserver(([e]) => { fuera = !e.isIntersecting; aplicarPausa(); }, { threshold: 0.2 }).observe(hero);

  /* Puntos: ir directo a un lugar */
  dots.forEach((b, k) => b.addEventListener('click', () => {
    if (REDUCE) { mostrarLugar(k); hero.classList.add('is-dentro'); E.portal = 1; E.dive = 1; return; }
    pausaUsuario = false; secuencia(k, { rapido: true });
  }));

  /* ---------- Bucle de dibujo ---------- */
  const reloj = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const t = reloj.getElapsedTime();
    if (!vivo || oculto) return;
    P.giro.rotation.y = E.ry + E.idle * (Math.sin(t * 0.22) * 0.045 + t * 0.006);
    P.inclinacion.rotation.x = E.rx + E.idle * Math.sin(t * 0.17) * 0.014;
    P.inclinacion.rotation.z = E.idle * Math.sin(t * 0.13) * 0.012;
    P.nubes.rotation.y = t * 0.011; P.matNubes.uniforms.t.value = t;
    ponerCamara(t);
    pintarPortal();
    pines.forEach((p, k) => {
      if (k === activo) { const c = (t * 0.7) % 1; p.onda.scale.setScalar(1 + c * 2.2); p.onda.material.opacity = 0.85 * (1 - c) * (1 - E.dive); p.rayo.material.opacity = (0.35 + Math.sin(t * 2.2) * 0.12) * (1 - E.dive); }
      else p.onda.material.opacity = 0;
    });
    renderer.render(escena, camara);
  });

  /* ---------- Arranque ---------- */
  hero.classList.add('is-gl');
  let intro = true;
  try { intro = !sessionStorage.getItem('le-intro'); sessionStorage.setItem('le-intro', '1'); } catch (e) {}
  mostrarLugar(0);
  const empezar = () => { hero.classList.add('is-ready'); if (REDUCE) { E.ry = angulos(THREE, LUGARES[0].lat, LUGARES[0].lon).ry; E.rx = angulos(THREE, LUGARES[0].lat, LUGARES[0].lon).rx; return; } secuencia(0); };
  if (REDUCE) empezar();
  else if (intro && !CAPTURA) {
    // Intro (solo la primera vez de la sesión): el planeta gira solo con el titular a la vista
    hero.classList.add('is-ready');
    gsap.to(E, { ry: E.ry + 2.4 + (angulos(THREE, 20, 0).ry - angulos(THREE, 20, 0).ry), duration: TIEMPOS.introGiro, ease: 'power2.out', onComplete: () => secuencia(0) });
  } else empezar();
  // ?lugar=N (pruebas y capturas): salta directo al lugar N ya dentro del portal
  const q = Number(new URLSearchParams(location.search).get('lugar'));
  if (q >= 1 && q <= LUGARES.length) {
    if (tl) tl.kill(); ciclo++;
    mostrarLugar(q - 1);
    const a = angulos(THREE, LUGARES[q - 1].lat, LUGARES[q - 1].lon); E.ry = a.ry; E.rx = a.rx; E.idle = 0; E.dive = 1; E.portal = 1; hero.classList.add('is-dentro', 'is-ready');
  }
}
