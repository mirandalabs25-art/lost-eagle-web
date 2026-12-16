import { cielo } from './estrellas.js';
/* Lost Eagle — portada Beta 3: apertura (logo + frase de su presentación) → intro del visor (Google Flow) → planeta de Flow.
   La intro sale solo la primera vez de la sesión (sessionStorage «le-intro3»); se salta con el botón o con Escape.
   Después queda la imagen del planeta con un acercamiento muy lento y un leve movimiento con el mouse. */
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = new URLSearchParams(location.search);
export const TIEMPOS = { abre: 3.1, iris: 2.7, presentarEn: 0.6, presentacion: 4.6, salida: 0.9, seguro: 14 };

const intro = document.querySelector('.intro3');
const presenta = document.querySelector('.presenta3');
const raiz = document.documentElement;
function quitar(inmediato) {
  if (!intro || !intro.isConnected) return;
  if (inmediato) { intro.remove(); return; }
  if (intro.classList.contains('is-saliendo')) return;
  intro.classList.add('is-saliendo');
  setTimeout(() => intro.remove(), TIEMPOS.salida * 1000 + 100);
}
/* La presentación (logo + frase) da paso a la entrada de la web: menú, titular y botones */
function entrada() {
  if (presenta && presenta.isConnected && !presenta.classList.contains('is-fuera')) {
    presenta.classList.add('is-fuera');
    setTimeout(() => presenta.remove(), 1200);
  }
  if (!raiz.classList.contains('presentando')) return;
  raiz.classList.remove('presentando'); raiz.classList.add('entrando');
  setTimeout(() => raiz.classList.remove('entrando'), 2600);
}
function presentar() {
  if (!presenta || presenta.classList.contains('is-on') || !raiz.classList.contains('presentando')) return;
  presenta.classList.add('is-on');
  setTimeout(entrada, TIEMPOS.presentacion * 1000);
}
function saltar() { quitar(false); entrada(); }
if (intro) {
  let primera = true;
  try { primera = !sessionStorage.getItem('le-intro3'); sessionStorage.setItem('le-intro3', '1'); } catch (e) {}
  if (!primera || REDUCE || Q.has('captura') || Q.has('sinintro')) { quitar(true); if (presenta) presenta.remove(); raiz.classList.remove('presentando'); }
  else {
    raiz.classList.add('presentando');
    const v = intro.querySelector('video');
    intro.querySelector('.intro3__saltar').addEventListener('click', saltar);
    addEventListener('keydown', (e) => { if (['Escape', ' ', 'Enter', 'ArrowDown', 'PageDown'].includes(e.key)) saltar(); });
    addEventListener('wheel', saltar, { passive: true, once: true });
    addEventListener('touchmove', saltar, { passive: true, once: true });
    /* Dos entradas posibles (data-modo en .intro3, lo pone construir.js):
       - «video» (la vigente, Rodrigo 15/12 «vuélvelo»): el video completo del visor al planeta; la presentación aparece
         cuando el lente se abre; en el último cuadro la foto de la portada se pone exactamente sobre el planeta del video,
         se funde y se acomoda suave.
       - «iris» (guardada): el video es solo el visor; el reflejo del lente se convierte en el planeta de la portada. */
    let terminado = false;
    if (intro.dataset.modo === 'iris') {
      const abrir = () => { if (terminado) return; terminado = true; v.pause(); iris(v); };
      v.addEventListener('ended', abrir);
      v.addEventListener('timeupdate', () => { if (v.duration && v.currentTime >= v.duration - 0.04) abrir(); });
    } else {
      const terminarVideo = () => {
        if (terminado) return; terminado = true;
        presentar(); alinearConVideo(v); quitar(false);
        setTimeout(soltarPlaneta, TIEMPOS.salida * 1000 + 60);
      };
      v.addEventListener('timeupdate', () => {
        if (v.currentTime >= TIEMPOS.abre) presentar();                       // el lente ya se abrió al planeta
        if (v.duration && v.currentTime >= v.duration - 0.06) terminarVideo(); // último cuadro
      });
      v.addEventListener('ended', terminarVideo);
    }
    v.play().catch(() => { quitar(false); presentar(); });
    setTimeout(() => { if (!terminado) { quitar(false); presentar(); } }, TIEMPOS.seguro * 1000); // seguro si el video no carga
  }
}

/* Movimiento leve del planeta con el mouse (solo escritorio) */
const img = document.querySelector('.hf__planeta');
if (img && !REDUCE && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let tx = 0, ty = 0, x = 0, y = 0;
  let corre = false;
  function paso() {
    x += (tx - x) * 0.05; y += (ty - y) * 0.05; img.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
    if (Math.abs(tx - x) > 0.05 || Math.abs(ty - y) > 0.05) requestAnimationFrame(paso); else corre = false;
  }
  addEventListener('pointermove', (e) => {
    if (scrollY > innerHeight) return; // fuera de la portada no se calcula nada
    tx = (e.clientX / innerWidth - 0.5) * -14; ty = (e.clientY / innerHeight - 0.5) * -10;
    if (!corre) { corre = true; requestAnimationFrame(paso); }
  }, { passive: true });
}

/* Planeta que gira: un disco recortado con la misma imagen, superpuesto exacto sobre el planeta, rota muy despacio.
   Posición del planeta dentro de cada imagen de Flow (medida en la foto): centro y radio relativos. */
// Medido el 15/12 con umbral de brillo (antes había un desfase de ~1 % que movía la silueta al girar). r relativo al alto.
const PLANETA = {
  video: { cx: 0.670, cy: 0.4995, r: 0.4185 },    // último cuadro de lente-a-planeta.mp4
  reflejo: { cx: 0.4332, cy: 0.4736, r: 0.0903 }, // reflejo de la Tierra en el último cuadro de lente-visor.mp4
  ancho: { cx: 0.6732, cy: 0.500, r: 0.4236 },   // planeta-16x9
  alto: { cx: 0.4987, cy: 0.3515, r: 0.2445 },   // planeta-9x16
};
// el disco que gira es un poco más grande que el planeta, para que gire también su halo
const GEO = { ancho: { ...PLANETA.ancho, r: 0.432 }, alto: { ...PLANETA.alto, r: 0.252 } };
const foto = document.querySelector('.hf__planeta img');
const hero = document.querySelector('.hero--flow');
let disco = null, circulo = null;
function geometria() {
  if (!foto || !foto.naturalWidth) return;
  const W = foto.clientWidth, H = foto.clientHeight, iw = foto.naturalWidth, ih = foto.naturalHeight;
  const vertical = iw < ih, g = vertical ? GEO.alto : GEO.ancho;
  const s = Math.max(W / iw, H / ih);
  const [px, py] = vertical ? [0.5, 0] : [0.68, 0.5];
  const ox = (W - iw * s) * px, oy = (H - ih * s) * py;
  const cx = ox + g.cx * iw * s, cy = oy + g.cy * ih * s, r = g.r * ih * s;
  const caja = foto.getBoundingClientRect(), base = hero.getBoundingClientRect();
  circulo = { x: caja.left - base.left + cx, y: caja.top - base.top + cy, r: r * 1.12 };
  if (!disco) { disco = document.createElement('div'); disco.className = 'hf__giro'; disco.setAttribute('aria-hidden', 'true'); foto.parentElement.appendChild(disco); }
  Object.assign(disco.style, { left: cx - r + 'px', top: cy - r + 'px', width: 2 * r + 'px', height: 2 * r + 'px',
    backgroundImage: `url("${foto.currentSrc || foto.src}")`, backgroundSize: `${iw * s}px ${ih * s}px`, backgroundPosition: `${ox - (cx - r)}px ${oy - (cy - r)}px` });
}
/* Centro y radio en pantalla de un círculo medido en una imagen o video que se muestra con object-fit: cover */
function circuloEnPantalla(el, iw, ih, c) {
  const b = el.getBoundingClientRect();
  const pos = getComputedStyle(el).objectPosition.split(' ').map((p) => { const n = parseFloat(p) / 100; return Number.isFinite(n) ? n : 0.5; });
  const s = Math.max(b.width / iw, b.height / ih);
  return { x: b.left + (b.width - iw * s) * pos[0] + c.cx * iw * s, y: b.top + (b.height - ih * s) * (pos[1] ?? 0.5) + c.cy * ih * s, r: c.r * ih * s };
}
/* Modo «video»: la foto de la portada se pone exactamente sobre el planeta del último cuadro del video */
function alinearConVideo(v) {
  const pic = document.querySelector('.hf__planeta');
  if (!pic || !foto || !foto.naturalWidth || !v.videoWidth) return;
  const V = circuloEnPantalla(v, v.videoWidth, v.videoHeight, PLANETA.video);
  const H = circuloEnPantalla(foto, foto.naturalWidth, foto.naturalHeight, foto.naturalWidth < foto.naturalHeight ? PLANETA.alto : PLANETA.ancho);
  const b = pic.getBoundingClientRect();
  pic.classList.remove('is-soltando');
  pic.style.transformOrigin = `${(H.x - b.left).toFixed(1)}px ${(H.y - b.top).toFixed(1)}px`;
  pic.style.transform = `translate(${(V.x - H.x).toFixed(1)}px, ${(V.y - H.y).toFixed(1)}px) scale(${(V.r / H.r).toFixed(4)})`;
}
/* …y después la foto se acomoda suave a su lugar (en escritorio casi nada; en celular el planeta se aleja hacia arriba) */
function soltarPlaneta() {
  const pic = document.querySelector('.hf__planeta');
  if (!pic || !pic.style.transform) return;
  void pic.offsetWidth;
  pic.classList.add('is-soltando'); pic.style.transform = '';
}
/* Modo «iris»: el planeta de la portada sale del reflejo del lente y viaja a su lugar; el lente se abre desde el planeta */
function iris(v) {
  const pic = document.querySelector('.hf__planeta');
  if (!pic || !foto || !foto.naturalWidth || !v.videoWidth) { quitar(false); presentar(); return; }
  const E = circuloEnPantalla(v, v.videoWidth, v.videoHeight, PLANETA.reflejo);
  const H = circuloEnPantalla(foto, foto.naturalWidth, foto.naturalHeight, foto.naturalWidth < foto.naturalHeight ? PLANETA.alto : PLANETA.ancho);
  const b = pic.getBoundingClientRect();
  pic.style.transformOrigin = `${(H.x - b.left).toFixed(1)}px ${(H.y - b.top).toFixed(1)}px`;
  const s0 = E.r / H.r, dx = E.x - H.x, dy = E.y - H.y;
  const r0 = E.r * 1.04, F = Math.max(8, E.r * 0.3), Rmax = Math.hypot(innerWidth, innerHeight) * 1.15;
  const suave = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const t0 = performance.now(), T = TIEMPOS.iris * 1000;
  let presentado = false;
  (function paso(now) {
    const p = Math.min(1, (now - t0) / T), e = suave(p);
    const cx = H.x + dx * (1 - e), cy = H.y + dy * (1 - e);
    pic.style.transform = `translate(${(dx * (1 - e)).toFixed(1)}px, ${(dy * (1 - e)).toFixed(1)}px) scale(${Math.pow(s0, 1 - e).toFixed(4)})`;
    const R = r0 * Math.pow(Rmax / r0, suave(Math.min(1, p / 0.8)));   // el lente se abre un poco más rápido que el viaje
    const m = `radial-gradient(circle at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, transparent ${R.toFixed(1)}px, #000 ${(R + F).toFixed(1)}px)`;
    intro.style.webkitMaskImage = m; intro.style.maskImage = m;
    if (!presentado && p >= TIEMPOS.presentarEn) { presentado = true; presentar(); }
    if (p < 1) requestAnimationFrame(paso);
    else { pic.style.transform = ''; pic.style.transformOrigin = ''; if (intro.isConnected) intro.remove(); }
  })(t0);
}
if (foto && hero) {
  if (foto.complete) geometria(); else foto.addEventListener('load', geometria);
  addEventListener('resize', geometria);
  cielo(hero, { densidad: 0.7, z: 1, hueco: () => circulo });
}
