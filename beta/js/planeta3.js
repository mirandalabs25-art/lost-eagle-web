/* Lost Eagle — portada Beta 3: el planeta detrás de la cinta de videos.
   Primero se ve el planeta (intro del visor, solo la primera vez de la sesión); después la cinta de lugares (Beta 1)
   pasa por delante y, cada vez que una tarjeta queda al centro, el planeta gira hasta ese lugar y una línea une el lugar
   con su video. No hay acercamiento ni «entrada» al lugar.
   Texturas: NASA Blue Marble (dominio público, vía Wikimedia Commons), con las nubes reales separadas en una capa propia.
   Intro: video generado en Google Flow (referencial: no es un lugar capturado). */
import * as THREE from '../../assets/vendor/three.module.min.js';
import { soportaWebGL2, angulos, aVector } from './tierra.js';

const hero = document.querySelector('.hero--orbita');
const canvas = document.getElementById('planeta');
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = new URLSearchParams(location.search);
const CAPTURA = Q.has('captura');

/* Leve inclinación para que el lugar activo quede un poco por encima del centro del disco (radianes) */
const ELEVAR = { escritorio: 0.12, celular: 0.12 };

/* Tiempos (segundos) */
export const TIEMPOS = { intro: 5.0, salidaIntro: 1.1, girar: 2.6 };

/* Lugar de cada tarjeta de la cinta (mismos id que js/cinta.js). null = lugar sin confirmar: el planeta solo gira despacio. */
const COORD = {
  'costa-rica': [9.75, -83.75], borneo: [1.0, 114.0], horseshoe: [36.88, -111.51], zion: [37.3, -113.0],
  palcoyo: [-13.95, -71.3], 'new-hampshire': [43.9, -71.6], flores: null, california: [36.0, -121.6],
};

const VERT = `
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

/* Tierra: color real de la NASA, luz suave, brillo del sol solo en el agua, sombra de las nubes y borde azul fino */
const FRAG_TIERRA = `
uniform sampler2D dia; uniform sampler2D mar; uniform sampler2D nubes; uniform vec3 sol; uniform float desfase; uniform vec2 texel;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vec3 N = normalize(vN), V = normalize(vV), L = normalize(sol);
  vec3 c = texture2D(dia, vUv).rgb;
  vec3 b = (texture2D(dia, vUv + vec2(texel.x, 0.)).rgb + texture2D(dia, vUv - vec2(texel.x, 0.)).rgb
          + texture2D(dia, vUv + vec2(0., texel.y)).rgb + texture2D(dia, vUv - vec2(0., texel.y)).rgb) * .25;
  c = clamp(c + (c - b) * .55, 0., 1.);
  float agua = texture2D(mar, vUv).r;
  float sombra = texture2D(nubes, vUv + vec2(desfase + .0016, .0012)).r;
  float nl = dot(N, L);
  float luz = smoothstep(-.12, .65, nl);
  vec3 col = c * (.035 + 1.08 * luz) * (1. - sombra * .32 * luz);
  col += vec3(.004, .012, .03) * (1. - luz);
  vec3 H = normalize(L + V);
  col += vec3(.85, .92, 1.) * pow(max(dot(N, H), 0.), 260.) * agua * luz * .28;
  float fr = pow(1. - max(dot(N, V), 0.), 2.6);
  col = mix(col, vec3(.36, .62, 1.) * (.2 + .9 * luz), fr * .42);
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

const FRAG_NUBES = `
uniform sampler2D nubes; uniform vec3 sol; uniform float desfase;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vec3 N = normalize(vN), L = normalize(sol), V = normalize(vV);
  float a = pow(texture2D(nubes, vUv + vec2(desfase, 0.)).r, 1.35);
  float luz = smoothstep(-.1, .6, dot(N, L));
  float borde = 1. - pow(1. - max(dot(N, V), 0.), 4.) * .6;
  vec3 col = vec3(.97, .98, 1.) * (.06 + .98 * luz);
  gl_FragColor = vec4(col, clamp(a * .82, 0., 1.) * borde * (.12 + .88 * luz));
  #include <colorspace_fragment>
}`;

/* Halo de la atmósfera: fino, del azul del cielo, más fuerte del lado del sol */
const FRAG_HALO = `
uniform vec3 sol;
varying vec3 vN; varying vec3 vV;
void main(){
  vec3 N = normalize(vN), V = normalize(vV);
  // máximo pegado al borde del planeta y se apaga hacia afuera (esfera 1.03: en el borde del planeta |N·V| ≈ .24)
  float g = pow(clamp(abs(dot(N, V)) / .24, 0., 1.), 2.2);
  float luz = .25 + .75 * smoothstep(-.4, .7, dot(N, normalize(sol)));
  gl_FragColor = vec4(vec3(.3, .56, 1.) * g * .75 * luz, 1.);
}`;

if (!hero || !canvas) { /* sin portada órbita */ }
else if (!soportaWebGL2()) { hero.classList.add('hero--sinwebgl'); terminarIntro(true); }
else iniciar();

/* ---------- Intro del visor (primera vez de la sesión) ---------- */
function terminarIntro(inmediato) {
  const intro = document.querySelector('.intro3');
  document.documentElement.classList.remove('con-intro');
  if (!intro) return;
  if (inmediato) { intro.remove(); return; }
  intro.classList.add('is-saliendo');
  setTimeout(() => intro.remove(), TIEMPOS.salidaIntro * 1000 + 100);
}
function correrIntro() {
  const intro = document.querySelector('.intro3');
  if (!intro) return;
  let primera = true;
  try { primera = !sessionStorage.getItem('le-intro3'); sessionStorage.setItem('le-intro3', '1'); } catch (e) {}
  if (!primera || REDUCE || CAPTURA || Q.has('sinintro')) { terminarIntro(true); return; }
  const v = intro.querySelector('video');
  const salir = () => { if (!intro.isConnected || intro.classList.contains('is-saliendo')) return; terminarIntro(false); };
  intro.querySelector('.intro3__saltar').addEventListener('click', salir);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') salir(); }, { once: true });
  intro.classList.add('is-on');
  v.addEventListener('timeupdate', () => { if (v.duration && v.currentTime > v.duration - TIEMPOS.salidaIntro * 0.8) salir(); });
  v.addEventListener('ended', salir);
  v.play().catch(salir);
  setTimeout(salir, (TIEMPOS.intro + 2.5) * 1000); // seguro por si el video no carga
}

function iniciar() {
  correrIntro();
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camara.position.set(0, 0, 8);

  const chico = Math.min(screen.width, screen.height) < 700;
  const carga = new THREE.TextureLoader();
  const tex = (url, color) => {
    const t = carga.load(url, () => { cargadas++; if (cargadas >= 3) hero.classList.add('is-planeta'); });
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.wrapS = THREE.RepeatWrapping;
    return t;
  };
  let cargadas = 0;
  const texDia = tex(chico ? 'media/flow/tierra-dia-2k.webp' : 'media/flow/tierra-dia.webp', true);
  const texMar = tex('media/flow/mar-2k.webp', false);
  const texNubes = tex(chico ? 'media/flow/nubes-2k.webp' : 'media/flow/nubes.webp', false);
  const sol = new THREE.Vector3(-0.72, 0.42, 0.56).normalize();
  const U = { dia: { value: texDia }, mar: { value: texMar }, nubes: { value: texNubes }, sol: { value: sol }, desfase: { value: 0 },
    texel: { value: new THREE.Vector2(1 / (chico ? 2048 : 3840), 1 / (chico ? 1024 : 1920)) } };

  const inclinacion = new THREE.Group(), giro = new THREE.Group();
  inclinacion.add(giro);
  const planeta = new THREE.Group();
  planeta.add(inclinacion);
  escena.add(planeta);
  giro.add(new THREE.Mesh(new THREE.SphereGeometry(1, 160, 160), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG_TIERRA })));
  giro.add(new THREE.Mesh(new THREE.SphereGeometry(1.007, 128, 128), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG_NUBES, transparent: true, depthWrite: false })));
  planeta.add(new THREE.Mesh(new THREE.SphereGeometry(1.03, 96, 96), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG_HALO, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide })));

  /* Pin del lugar activo: punto, aro y onda verdes de la marca */
  const VERDE = new THREE.Color('#9FD38C');
  const pin = new THREE.Group();
  const nucleo = new THREE.Mesh(new THREE.CircleGeometry(0.014, 24), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true }));
  const aro = new THREE.Mesh(new THREE.RingGeometry(0.022, 0.027, 48), new THREE.MeshBasicMaterial({ color: VERDE, transparent: true, side: THREE.DoubleSide }));
  const onda = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.035, 48), new THREE.MeshBasicMaterial({ color: VERDE, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  nucleo.position.z = aro.position.z = onda.position.z = 0.002;
  pin.add(nucleo, aro, onda);
  giro.add(pin);
  const ponerPin = (lat, lon) => { const p = aVector(THREE, lat, lon, 1.004); pin.position.copy(p); pin.lookAt(p.clone().multiplyScalar(2)); };

  const linea = hero.querySelector('.o3__linea path');
  const lineaSvg = hero.querySelector('.o3__linea');
  const etiqueta = hero.querySelector('.o3__aqui');

  /* Estado */
  const inicio = angulos(THREE, 14, -86);
  const E = { ry: inicio.ry + 0.9, rx: inicio.rx, objRy: inicio.ry, objRx: inicio.rx, pin: 0, objPin: 0 };
  let vw = 1, vh = 1, movil = false, R = 1, oculto = document.hidden, fuera = false;

  function medir() {
    vw = canvas.clientWidth; vh = canvas.clientHeight; if (!vw || !vh) return;
    renderer.setSize(vw, vh, false);
    camara.aspect = vw / vh; camara.updateProjectionMatrix();
    movil = vw / vh < 0.9;
    // centro y radio del planeta en pantalla (px): escritorio arriba a la derecha, detrás de la cinta; celular arriba al centro
    // el centro del disco queda por encima de la cinta: el lugar activo se ve y la mitad baja del planeta pasa detrás de los videos
    const cx = movil ? vw * 0.5 : vw * 0.69, cyP = movil ? vh * 0.24 : vh * 0.3;
    const rPx = movil ? Math.min(vw * 0.45, vh * 0.2) : Math.min(vh * 0.29, vw * 0.2);
    const Hh = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)) * camara.position.z; // media altura del mundo en z=0
    const k = (2 * Hh) / vh;
    R = rPx * k;
    planeta.scale.setScalar(R);
    planeta.position.set((cx - vw / 2) * k, -(cyP - vh / 2) * k, 0);
    hero.style.setProperty('--o3-cx', cx + 'px'); hero.style.setProperty('--o3-cy', cyP + 'px'); hero.style.setProperty('--o3-r', rPx + 'px');
  }
  medir(); addEventListener('resize', medir);
  if (Q.has('depurar')) window.__o3 = { escena, planeta, giro, renderer, camara, U, get R() { return R; } };

  /* La cinta avisa qué lugar quedó al centro */
  let lugarId = 'costa-rica';
  function irA(id) {
    lugarId = id;
    const c = COORD[id];
    if (!c) { E.objPin = 0; return; }
    const a = angulos(THREE, c[0], c[1]);
    let d = a.ry - E.objRy; d = Math.atan2(Math.sin(d), Math.cos(d));
    E.objRy += d; E.objRx = a.rx;
    E.objPin = 0; // el pin se apaga mientras gira y se enciende al llegar
    if (Q.has('fijo')) { E.ry = E.objRy; E.rx = E.objRx; ponerPin(c[0], c[1]); E.objPin = E.pin = 1; return; } // pruebas: sin animación
    clearTimeout(irA._t);
    irA._t = setTimeout(() => { if (lugarId === id) { ponerPin(c[0], c[1]); E.objPin = 1; } }, REDUCE ? 0 : TIEMPOS.girar * 550);
  }
  hero.addEventListener('cinta:lugar', (e) => irA(e.detail.id));
  irA(lugarId);

  document.addEventListener('visibilitychange', () => { oculto = document.hidden; });
  new IntersectionObserver(([e]) => { fuera = !e.isIntersecting; }, { threshold: 0.05 }).observe(hero);

  /* Bucle */
  const reloj = new THREE.Clock();
  const vPin = new THREE.Vector3(), vNorm = new THREE.Vector3(), vCam = new THREE.Vector3();
  let t = 0;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(0.05, reloj.getDelta());
    if (oculto || fuera) return;
    if (!REDUCE && !CAPTURA) t += dt;
    const f = REDUCE ? 1 : 1 - Math.exp(-dt * (3.2 / TIEMPOS.girar));
    E.ry += (E.objRy - E.ry) * f; E.rx += (E.objRx - E.rx) * f;
    E.pin += (E.objPin - E.pin) * (1 - Math.exp(-dt * 5));
    giro.rotation.y = E.ry + Math.sin(t * 0.09) * 0.07;  // balanceo lento (sin acumular: el lugar no se sale del centro)
    inclinacion.rotation.x = E.rx - (movil ? ELEVAR.celular : ELEVAR.escritorio) + Math.sin(t * 0.15) * 0.01; // el lugar queda al centro del disco, por encima de la cinta
    inclinacion.rotation.z = 0.06;
    U.desfase.value = t * 0.0009;                        // las nubes derivan sobre el suelo
    // pin y línea hasta la tarjeta del centro
    const pulso = (t * 0.6) % 1;
    onda.scale.setScalar(1 + pulso * 2.4); onda.material.opacity = 0.8 * (1 - pulso) * E.pin;
    aro.material.opacity = 0.95 * E.pin; nucleo.material.opacity = E.pin;
    pin.getWorldPosition(vPin);
    vNorm.copy(vPin).sub(planeta.position).normalize();
    vCam.copy(camara.position).sub(vPin).normalize();
    const frente = Math.max(0, Math.min(1, (vNorm.dot(vCam) - 0.12) / 0.2));
    const ancla = window.__cintaAncla;
    const vis = movil ? 0 : E.pin * frente * (ancla && ancla.listo ? 1 : 0); // en celular no cabe la línea: solo el pin
    const p = vPin.clone().project(camara);
    if (linea && ancla && [ancla.x, ancla.y, p.x, p.y].every(Number.isFinite)) {
      const x1 = (p.x * 0.5 + 0.5) * vw, y1 = (-p.y * 0.5 + 0.5) * vh;
      const x2 = (ancla.x * 0.5 + 0.5) * vw, y2 = (-ancla.y * 0.5 + 0.5) * vh - 10;
      const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - Math.abs(x2 - x1) * 0.12;
      linea.setAttribute('d', `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
      lineaSvg.style.opacity = (vis * 0.9).toFixed(3);
      if (etiqueta) { etiqueta.style.transform = `translate(${(x1 + 14).toFixed(1)}px, ${(y1 - 12).toFixed(1)}px)`; etiqueta.style.opacity = vis.toFixed(3); }
    }
    renderer.render(escena, camara);
  });
  if (etiqueta) hero.addEventListener('cinta:lugar', (e) => { const n = hero.querySelector(`.sr-only li[data-id="${e.detail.id}"]`); etiqueta.textContent = n ? n.dataset.donde : ''; });
}
