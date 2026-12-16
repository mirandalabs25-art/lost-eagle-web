// Beta 4 · intro (visor → planeta, se conserva) que entra al planeta y abre la cascada de Costa Rica.
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = new URLSearchParams(location.search);
const raiz = document.documentElement;
const TIEMPOS = { abre: 3.1, presentacion: 4.6, salida: 1.6, seguro: 16 };
const PLANETA = { video: { cx: 0.670, cy: 0.4995, r: 0.4185 } };
const MOVIL = matchMedia('(max-aspect-ratio: 3/5)');

const intro = document.querySelector('.intro3');
const presenta = document.querySelector('.presenta3');
const hero = document.querySelector('.hero--cascada');
const video = hero && hero.querySelector('.hc__video');
const espacio = document.querySelector('.hero-space');

// ---------- Video de portada ----------
let enVista = true;
const jugar = () => { const p = video.play(); if (p) p.catch(() => {}); };
function reproducirPortada() {
  if (!video || REDUCE || Q.has('captura')) return;
  if (!video.getAttribute('src')) {
    video.addEventListener('playing', () => hero.classList.add('is-play'), { once: true });
    video.src = MOVIL.matches && video.dataset.srcMovil ? video.dataset.srcMovil : video.dataset.src;
  }
  if (enVista) jugar();
}
if (espacio && video) {
  new IntersectionObserver(([e]) => {
    enVista = e.isIntersecting;
    if (!video.getAttribute('src')) return;
    if (enVista) jugar(); else video.pause();
  }).observe(espacio);
}

// ---------- Intro ----------
function circuloEnPantalla(el, iw, ih, c) {
  const b = el.getBoundingClientRect();
  const pos = getComputedStyle(el).objectPosition.split(' ').map((p) => { const n = parseFloat(p) / 100; return Number.isFinite(n) ? n : 0.5; });
  const s = Math.max(b.width / iw, b.height / ih);
  return { x: b.left + (b.width - iw * s) * pos[0] + c.cx * iw * s, y: b.top + (b.height - ih * s) * (pos[1] ?? 0.5) + c.cy * ih * s, r: c.r * ih * s };
}

let salio = false;
function quitar(inmediato) {
  if (!intro || salio) return;
  salio = true;
  if (inmediato) { intro.remove(); return; }
  const v = intro.querySelector('video');
  try {
    if (v && v.videoWidth) {
      const c = circuloEnPantalla(v, v.videoWidth, v.videoHeight, PLANETA.video);
      intro.style.transformOrigin = `${Math.round(c.x)}px ${Math.round(c.y)}px`;
    }
  } catch (e) { /* se usa el origen del CSS */ }
  intro.classList.add('is-saliendo');
  setTimeout(() => intro.remove(), TIEMPOS.salida * 1000 + 100);
}

let entro = false;
function entrada() {
  if (entro) return;
  entro = true;
  if (presenta) { presenta.classList.add('is-fuera'); setTimeout(() => presenta.remove(), 1200); }
  raiz.classList.remove('presentando');
  raiz.classList.add('entrando');
  setTimeout(() => raiz.classList.remove('entrando'), 2600);
}

let presentado = false;
function presentar() {
  if (presentado) return;
  presentado = true;
  if (presenta) presenta.classList.add('is-on');
  setTimeout(entrada, TIEMPOS.presentacion * 1000);
}

function abrirCascada() { quitar(false); reproducirPortada(); }
function saltar() { abrirCascada(); entrada(); }

const primera = !sessionStorage.getItem('le-intro4');
try { sessionStorage.setItem('le-intro4', '1'); } catch (e) { /* modo privado */ }

if (!primera || REDUCE || Q.has('captura') || Q.has('sinintro') || !intro) {
  quitar(true);
  if (presenta) presenta.remove();
  raiz.classList.remove('presentando');
  reproducirPortada();
} else {
  raiz.classList.add('presentando');
  const btn = intro.querySelector('.intro3__saltar');
  if (btn) btn.addEventListener('click', saltar);
  addEventListener('keydown', (e) => { if (['Escape', ' ', 'Enter', 'ArrowDown', 'PageDown'].includes(e.key) && !salio) saltar(); });
  addEventListener('wheel', () => { if (!salio) saltar(); }, { once: true, passive: true });
  addEventListener('touchmove', () => { if (!salio) saltar(); }, { once: true, passive: true });

  const v = intro.querySelector('video');
  if (intro.dataset.modo === 'video' && v) {
    const terminar = () => { presentar(); abrirCascada(); };
    v.addEventListener('timeupdate', () => {
      if (v.currentTime >= TIEMPOS.abre) presentar();
      if (v.duration && v.currentTime >= v.duration - 0.25) terminar();
    });
    v.addEventListener('ended', terminar);
    const p = v.play();
    if (p) p.catch(() => { presentar(); abrirCascada(); });
  } else {
    presentar();
    abrirCascada();
  }
  setTimeout(() => { presentar(); abrirCascada(); }, TIEMPOS.seguro * 1000);
}
