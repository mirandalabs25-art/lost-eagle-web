// GENERADO por construir4.js (Beta 4.2) desde cinta.js: no editar a mano.
/* Lost Eagle — portada Beta 1: «cinta» de lugares reales en WebGL.
   Estructura tomada de la plantilla work-ribbon (MotionSites): tarjetas con video en una cinta continua en forma de S,
   curvada en profundidad sobre una rejilla con reflejo. Se implementa su matemática (curva, inclinación, iluminación,
   esquinas redondeadas, piso, inercia y velocidad que curva la cinta).
   Adaptación a esta página (que sí hace scroll): la cinta avanza sola despacio; se arrastra, se mueve con flechas o botones,
   y la velocidad del scroll de la página la curva más. Los videos y fotos son reales de Lost Eagle (sin imágenes de IA).
   Sin WebGL2 o con movimiento reducido: tarjetas quietas con su foto. */
import * as THREE from '../../assets/vendor/three.module.min.js';

const hero = document.querySelector('[data-cinta]') || document.querySelector('.hero'); // Beta 3: la cinta va en su propia sección
const canvas = document.getElementById('gl');
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAPTURA = new URLSearchParams(location.search).has('captura');
/* Beta 3 («órbita»): la cinta va delante del planeta → fondo transparente, sin piso ni reflejo, y avisa qué lugar queda al centro */
const ORBITA = !!(hero && hero.classList.contains('hero--orbita'));

/* REVISAR (nombres de lugar): costa-rica, borneo, zion y california salen del nombre del archivo que pasó Luke.
   Palcoyo y Flores: lugar sin confirmar con el cliente. */
const LUGARES = [
  { id: 'costa-rica', name: 'Costa Rica', where: 'Central America', video: 'media/costa-rica.mp4', poster: 'media/costa-rica.jpg' },
  { id: 'borneo', name: 'Borneo', where: 'Southeast Asia', video: 'media/borneo.mp4', poster: 'media/borneo.jpg' },
  { id: 'horseshoe', name: 'Horseshoe Bend', where: 'Arizona, United States', poster: '../assets/img/horseshoe-bend.webp' },
  { id: 'zion', name: 'Zion', where: 'Utah, United States', video: 'media/zion.mp4', poster: 'media/zion.jpg' },
  { id: 'palcoyo', name: 'Palcoyo', where: 'Cusco, Peru · to confirm', video: 'media/palcoyo.mp4', poster: 'media/palcoyo.jpg' },
  { id: 'new-hampshire', name: 'New Hampshire', where: 'United States', poster: '../assets/img/new-hampshire-rio.webp' },
  { id: 'flores', name: 'Flores', where: 'To confirm', video: 'media/flores.mp4', poster: 'media/flores.jpg' },
  { id: 'california', name: 'California beach', where: 'California, United States', video: 'media/california-beach.mp4', poster: 'media/california-beach.jpg' },
];
const LISTA = LUGARES;
/* Beta 3 (cinta en su propia sección, [data-cinta]): copias livianas de 960 px solo para la cinta; la galería usa los originales */
const LIGERA = !!(hero && hero.hasAttribute('data-cinta'));
const ruta = (u) => (LIGERA && u && u.startsWith('media/') ? u.replace('media/', 'media/cinta/') : u);

function soportaWebGL2() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } }


/* ---------- Shaders ---------- */
const FORMA = `
const float PI = 3.141592653589793;
const float BANK = -0.16, REAR_Y = 0.1, REAR_Z = 0.2, VTWIST = 1.8, TAIL = 1.0, SHIFT = -0.2;
uniform float u_W, u_T, u_C;
float qf(float wx){ return wx / u_W * u_T + SHIFT; }
float shape(float q){ return mix(1. - q*q, sin(PI*q), u_C) * exp(-TAIL*q*q); }
float shapeSlope(float q){
  float bowl = -2.*q*(1. + TAIL*(1. - q*q));
  float ess = PI*cos(PI*q) - 2.*TAIL*q*sin(PI*q);
  return mix(bowl, ess, u_C) * exp(-TAIL*q*q);
}
`;

const VERT_TARJETA = `
${FORMA}
uniform float u_D, u_V, u_leanA, u_leanW, u_diag, u_hover, u_dent, u_y0;
uniform vec2 u_res;
varying vec2 vUv; varying float vX; varying vec3 vWorld;
void main(){
  vUv = uv;
  vec2 qd = 2.*uv - 1.;
  float dome = (1. - qd.x*qd.x)*(1. - qd.y*qd.y);
  vec4 wp = modelMatrix * vec4(position, 1.);
  wp.z -= u_hover * 0.035 * u_res.y * dome;
  float x = wp.x;
  float qq = qf(x);
  float a = BANK * shapeSlope(qq) / PI * u_C;
  if (u_V > 0.) a += VTWIST * u_V * smoothstep(.3, .9, abs(x/u_W)) * sign(x/u_W);
  float dy = wp.y - u_y0;
  float c = cos(a), s = sin(a);
  float ny = dy*c - wp.z*s, nz = dy*s + wp.z*c;
  wp.y = u_y0 + ny; wp.z = nz;
  wp.z += -u_D * shape(qq);
  wp.y += u_diag * x;
  if (u_V > 0.){ float m = 1. - smoothstep(-1., .3, x/u_W); wp.y += REAR_Y*u_W*u_V*m; wp.z += REAR_Z*u_W*u_V*m; }
  float sl = clamp(x/u_leanW, -1., 1.);
  wp.z += u_leanA * sl * (1.5 - .5*sl*sl);
  vX = x; vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG_TARJETA = `
${FORMA}
uniform sampler2D u_media, u_overlay;
uniform vec4 u_crop;
uniform float u_alpha, u_corner, u_aspect, u_shade, u_shadeS, u_hover, u_D, u_leanA, u_leanW;
varying vec2 vUv; varying float vX; varying vec3 vWorld;
void main(){
  vec3 rgb = texture2D(u_media, u_crop.xy + vUv * u_crop.zw).rgb;
  vec4 ov = texture2D(u_overlay, vUv);
  rgb = mix(rgb, ov.rgb, ov.a);
  float qq = qf(vX);
  float depth = clamp((u_D + u_D*shape(qq)) / (2.*u_D), 0., 1.);
  vec2 qd = 2.*vUv - 1.;
  float dome = (1. - qd.x*qd.x)*(1. - qd.y*qd.y);
  depth = clamp(depth + u_hover*dome*.35, 0., 1.);
  rgb = mix(rgb, vec3(.059), u_shade * .8 * pow(depth, u_shadeS));
  float dz = -u_D * shapeSlope(qq) * u_T / u_W;
  float sl = clamp(vX/u_leanW, -1., 1.);
  dz += (u_leanA/u_leanW) * 1.5 * (1. - min(abs(sl),1.)*min(abs(sl),1.));
  vec3 n = normalize(vec3(-dz, 0., 1.));
  float roll = BANK * shapeSlope(qq) / PI * u_C;
  n = vec3(n.x, n.y*cos(roll) - n.z*sin(roll), n.y*sin(roll) + n.z*cos(roll));
  vec3 L = normalize(vec3(-.4, .5, 1.));
  rgb *= 1. - .12*(1. - (dot(n, L)*.5 + .5));
  vec3 V = normalize(cameraPosition - vWorld);
  rgb += pow(max(dot(n, normalize(L + V)), 0.), 48.) * .35 * (1. - u_hover*.5);
  vec2 pc = (vUv - .5) * vec2(u_aspect, 1.);
  vec2 d = abs(pc) - (vec2(u_aspect, 1.)*.5 - u_corner);
  float sd = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - u_corner;
  float aa = fwidth(sd);
  float al = 1. - smoothstep(-aa, aa, sd);
  gl_FragColor = vec4(rgb, al * u_alpha);
  #include <colorspace_fragment>
}`;

const VERT_PISO = `
${FORMA}
uniform float u_leanA, u_leanW, u_o;
varying vec2 vUv; varying float vFar; varying vec3 vWorld;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.);
  float sl = clamp(wp.x/u_leanW, -1., 1.);
  wp.z += u_leanA * sl * (1.5 - .5*sl*sl);
  vFar = -wp.z / u_o;
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG_PISO = `
uniform float u_alpha, u_o, u_cellsX, u_cellsY, u_W, u_lightX;
uniform sampler2D u_refl; uniform mat4 u_reflVP;
varying vec2 vUv; varying float vFar; varying vec3 vWorld;
void main(){
  float fade = 1. - smoothstep(.2, .95, vFar);
  vec3 col = mix(vec3(.03,.07,.06), vec3(.0), smoothstep(0., .8, vFar));
  col *= 1. - .55*exp(-14.*abs(vFar));
  vec2 g = vec2(vUv.x * u_cellsX, vFar * u_cellsY);
  vec2 fw = fwidth(g);
  vec2 ln = 1. - smoothstep(vec2(0.), 1.5*fw, abs(fract(g) - .5));
  float line = max(ln.x, ln.y);
  col += line * .13 * fade;
  vec4 wpos = vec4(vWorld, 1.);
  wpos.x -= (vWorld.x - u_lightX) * .35 * abs(vFar);
  vec4 cp = u_reflVP * wpos;
  vec2 ruv = cp.xy / cp.w * .5 + .5;
  vec2 e = smoothstep(vec2(0.), vec2(.1), ruv) * (1. - smoothstep(vec2(.9), vec2(1.), ruv));
  float edges = e.x * e.y;
  float wgt = vFar >= 0. ? exp(-6.*vFar) : exp(2.2*vFar);
  vec3 refl = texture2D(u_refl, ruv).rgb;
  col += refl * line * .9 * wgt * edges * fade;
  gl_FragColor = vec4(col, u_alpha * fade);
  #include <colorspace_fragment>
}`;

function iniciar() {
  // Beta 3: lienzo transparente para que se vea el fondo de la sección (si no hay imagen, se ve el color de la sección, igual que antes)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: ORBITA || LIGERA, premultipliedAlpha: true });
  renderer.setClearColor('#06100d', ORBITA || LIGERA ? 0 : 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(LIGERA ? 1.5 : 2, devicePixelRatio || 1)); // Beta 3: menos memoria gráfica
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(53.4, 1, 0.1, 2000);
  camara.position.set(0, 0, 41.18);
  const espejo = camara.clone();
  const rt = new THREE.WebGLRenderTarget(8, 8, { colorSpace: THREE.SRGBColorSpace });

  const ASPECT = 1.777;
  const tarjetas = [];
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const hayFuentes = document.fonts && document.fonts.load ? document.fonts.load('600 18px Jost').catch(() => {}) : Promise.resolve();

  let vw = 0, vh = 0, U = 1, M = false, H = 20.71, Wd = 30, k = 1, cardH = 300, cardW = 530, gap = 10, L = 0, cy = 0;
  let current = 0, target = 0, pausado = false, hoverPausa = false, fuera = true, oculto = document.hidden, arrastrando = false;
  const pointer = new THREE.Vector2(-9, -9);
  let hover = -1, activa = 0, ultimaAvisada = -1;

  /* Overlay (título y botón en cada tarjeta), igual que la plantilla: se dibuja en un canvas 2D */
  function dibujarOverlay(c) {
    const s = 2 * Math.min(devicePixelRatio || 1, 2) / 1.5;
    const w = Math.round(cardW * s), h = Math.round(cardH * s);
    if (c.ov.width !== w || c.ov.height !== h) { c.ov.width = w; c.ov.height = h; if (c.ovTex) { c.ovTex.dispose(); c.ovTex = null; } }
    const g = c.ov.getContext('2d'); g.clearRect(0, 0, w, h);
    const u = U * s; const fs = (M ? 16 : 18) * u;
    g.font = `600 ${fs}px Jost, "Century Gothic", sans-serif`; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 12 * u;
    const ix = (M ? 10 : 20) * u;
    g.fillText(c.l.name, ix, h - 10 * u - 0.22 * fs);
    g.shadowBlur = 0;
    const r = 12.5 * u, px = w - ix - r, py = h - 10 * u - r;
    g.fillStyle = 'rgba(8,18,14,.92)'; g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1.4 * u; g.lineCap = 'round'; g.lineJoin = 'round';
    const a = 4.5 * u; g.beginPath(); g.moveTo(px - a, py); g.lineTo(px + a, py); g.moveTo(px + .2*a, py - .8*a); g.lineTo(px + a, py); g.lineTo(px + .2*a, py + .8*a); g.stroke();
    if (!c.ovTex) { c.ovTex = new THREE.CanvasTexture(c.ov); c.ovTex.colorSpace = THREE.SRGBColorSpace; c.ovTex.anisotropy = maxAniso; c.mat.uniforms.u_overlay.value = c.ovTex; }
    else c.ovTex.needsUpdate = true;
  }

  function crearTarjeta(l) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT_TARJETA, fragmentShader: FRAG_TARJETA, transparent: true, depthTest: false, depthWrite: false,
      uniforms: {
        u_W: { value: 30 }, u_D: { value: 6 }, u_T: { value: 1.15 }, u_C: { value: 1 }, u_V: { value: 0 }, u_leanA: { value: -3 }, u_leanW: { value: 30 },
        u_diag: { value: 0.03 }, u_hover: { value: 0 }, u_dent: { value: 0.035 }, u_y0: { value: 0 }, u_res: { value: new THREE.Vector2(1, 1) },
        u_media: { value: null }, u_overlay: { value: null }, u_crop: { value: new THREE.Vector4(0, 0, 1, 1) },
        u_alpha: { value: 0 }, u_corner: { value: 0.07 }, u_aspect: { value: ASPECT }, u_shade: { value: 1 }, u_shadeS: { value: 1 }
      }
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 96, 24), mat);
    mesh.frustumCulled = false;
    escena.add(mesh);
    const c = { l, mat, mesh, ov: document.createElement('canvas'), ovTex: null, hover: 0, x: 0, cargada: false, video: null, tienePoster: false };
    // póster (inmediato) y luego video (reemplaza al póster en el primer cuadro)
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.needsUpdate = true;
      c.mat.uniforms.u_media.value = t; c.mat.uniforms.u_crop.value.copy(recorte(img.naturalWidth / img.naturalHeight)); c.tienePoster = true; c.cargada = true;
    };
    img.src = ruta(l.poster);
    if (l.video && !REDUCE) {
      const v = document.createElement('video');
      Object.assign(v, { crossOrigin: 'anonymous', muted: true, defaultMuted: true, loop: true, playsInline: true, preload: 'none', src: ruta(l.video) }); // optimización: se descarga recién cuando la tarjeta se acerca a la pantalla
      v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      const usar = () => {
        const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
        c.mat.uniforms.u_media.value = t; c.mat.uniforms.u_crop.value.copy(recorte(v.videoWidth / v.videoHeight));
      };
      if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(usar); else v.addEventListener('playing', usar, { once: true });
      c.video = v;
    }
    return c;
  }
  function recorte(ma) {
    const a = ASPECT; let sx = 1, sy = 1;
    if (a > ma) sy = ma / a; else sx = a / ma;
    return new THREE.Vector4((1 - sx) / 2, (1 - sy) / 2, sx, sy);
  }

  /* Piso con rejilla y reflejo (solo escritorio) */
  const matPiso = new THREE.ShaderMaterial({
    vertexShader: VERT_PISO, fragmentShader: FRAG_PISO, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { u_W: { value: 30 }, u_T: { value: 1.15 }, u_C: { value: 1 }, u_leanA: { value: -3 }, u_leanW: { value: 30 }, u_o: { value: 120 }, u_alpha: { value: 0 },
      u_cellsX: { value: 10 }, u_cellsY: { value: 10 }, u_lightX: { value: -18 }, u_refl: { value: rt.texture }, u_reflVP: { value: new THREE.Matrix4() } }
  });
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 48, 24), matPiso);
  piso.rotation.x = -Math.PI / 2; piso.renderOrder = -1; piso.frustumCulled = false;
  escena.add(piso);

  LISTA.forEach((l) => tarjetas.push(crearTarjeta(l)));

  /* ---------- Medidas y colocación ---------- */
  function medir() {
    vw = hero.clientWidth; vh = LIGERA ? hero.clientHeight : innerHeight;
    M = vw <= 649;
    U = M ? vw / 390 : vw / 1500;
    renderer.setSize(vw, vh, false);
    camara.aspect = vw / vh; camara.updateProjectionMatrix();
    H = Math.tan(THREE.MathUtils.degToRad(53.4 / 2)) * 41.18; Wd = H * camara.aspect; k = 2 * H / vh;
    cardH = M ? Math.min(vh * 0.3, 270 * U) : Math.min(vh * 0.3, 400 * U);
    cardW = cardH * ASPECT; gap = (M ? 14 : 10) * U;
    L = tarjetas.length * (cardW + gap);
    cy = vh * (M ? 0.55 : 0.6);
    const y0 = -(cy - vh / 2) * k;
    tarjetas.forEach((c) => {
      const u = c.mat.uniforms;
      u.u_W.value = Wd; u.u_leanA.value = M ? 0 : Wd * -0.12; u.u_leanW.value = Wd; u.u_diag.value = M ? 0.02 : 0.03; u.u_y0.value = y0;
      u.u_res.value.set(cardW * k, cardH * k); u.u_corner.value = ((M ? 15 : 20) * U) / cardH; u.u_shade.value = M ? 0.5 : 1; u.u_shadeS.value = 1;
      c.mesh.scale.set(cardW * k, cardH * k, 1);
      c.mat.uniforms.u_aspect.value = ASPECT;
      hayFuentes.then(() => dibujarOverlay(c));
    });
    piso.visible = !M && !ORBITA;
    if (!M && !ORBITA) {
      const a = -cardH * k / 2 - 0.06 * H - (cy - vh / 2) * k * 1;
      const o = 6 * H, near = Math.min(41.18 * (1 - Math.abs(a) / H) + 0.2 * H, 41.18 * 0.8);
      const cell = 0.22 * H;
      piso.position.set(0, a, (near - o) / 2);
      piso.scale.set(Wd * 2 * 4, 1, near + o);
      const pu = matPiso.uniforms;
      pu.u_W.value = Wd; pu.u_leanA.value = -0.12 * Wd; pu.u_leanW.value = Wd; pu.u_o.value = o;
      pu.u_cellsX.value = (Wd * 8) / cell; pu.u_cellsY.value = o / cell; pu.u_lightX.value = -0.6 * Wd;
      const mm = a - 0.07 * H;
      espejo.position.set(0, 2 * mm - camara.position.y, camara.position.z); espejo.lookAt(0, 2 * mm - camara.position.y, 0);
      espejo.aspect = camara.aspect; espejo.updateProjectionMatrix(); espejo.updateMatrixWorld(true);
      pu.u_reflVP.value.copy(espejo.projectionMatrix).multiply(espejo.matrixWorldInverse);
      rt.setSize(Math.max(2, Math.round(vw * Math.min(2, devicePixelRatio || 1) / 2)), Math.max(2, Math.round(vh * Math.min(2, devicePixelRatio || 1) / 2)));
    }
  }

  /* x de cada tarjeta (px) con la cinta sin fin */
  function xTarjeta(i) {
    let x = i * (cardW + gap) - current;
    const left = -(L - vw) / 2;
    x = ((x - left) % L + L) % L + left;
    return x;
  }

  /* Réplica CPU de la deformación, para el hover y el clic (5 columnas, borde superior e inferior) */
  function contorno(c, x) {
    const u = c.mat.uniforms; const W = u.u_W.value, D = u.u_D.value, V = u.u_V.value, y0 = u.u_y0.value;
    const pts = [];
    const wx0 = (x + cardW / 2 - vw / 2) * k, wy0 = -(cy - vh / 2) * k;
    for (const vy of [0, 1]) for (let i = 0; i < 5; i++) {
      const uvx = i / 4;
      let wx = wx0 + (uvx - 0.5) * cardW * k, wy = wy0 + (vy - 0.5) * cardH * k, wz = 0;
      const q = wx / W * 1.15 - 0.2;
      const slope = (Math.PI * Math.cos(Math.PI * q) - 2 * Math.PI * 0 - 2 * q * Math.sin(Math.PI * q)) * Math.exp(-q * q);
      let a = -0.16 * slope / Math.PI;
      if (V > 0) a += 1.8 * V * Math.min(1, Math.max(0, (Math.abs(wx / W) - 0.3) / 0.6)) * Math.sign(wx);
      const dy = wy - y0, cs = Math.cos(a), sn = Math.sin(a);
      wy = y0 + dy * cs - wz * sn; wz = dy * sn + wz * cs;
      const sh = (Math.sin(Math.PI * q)) * Math.exp(-q * q);
      wz += -D * sh; wy += u.u_diag.value * wx;
      const s = Math.max(-1, Math.min(1, wx / u.u_leanW.value)); wz += u.u_leanA.value * s * (1.5 - 0.5 * s * s);
      pts.push(new THREE.Vector3(wx, wy, wz).project(camara));
    }
    return pts;
  }

  /* ---------- Entrada: arrastre, flechas, teclado, scroll de la página ---------- */
  const AUTO = M => (LIGERA ? (M ? 28 : 46) : (M ? 22 : 34)); // px por segundo (Beta 3 un poco más ágil)
  let lastX = null, moved = 0, downX = 0;
  let hoverAlPresionar = -1, downY = 0;
  canvas.addEventListener('pointerdown', (e) => { hoverAlPresionar = hover; arrastrando = true; lastX = e.clientX; downX = e.clientX; downY = e.clientY; moved = 0; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); });
  addEventListener('pointerup', (e) => {
    if (arrastrando) {
      arrastrando = false; canvas.releasePointerCapture && canvas.releasePointerCapture(e.pointerId);
      // Beta 3: clic (sin arrastrar) en una tarjeta → se abre a pantalla completa. En celular no hay hover: abre la del centro.
      const elegida = hoverAlPresionar >= 0 ? hoverAlPresionar : (M ? activa : -1);
      if (moved < 6 && Math.abs(e.clientY - downY) < 10 && elegida >= 0) { centrar(elegida); if (hero.hasAttribute('data-cinta')) document.dispatchEvent(new CustomEvent('cinta:abrir', { detail: { id: tarjetas[elegida].l.id } })); }
    }
  });
  // Si el navegador toma el gesto (deslizar la página en el celular), se suelta el arrastre: así el siguiente toque no abre la galería
  addEventListener('pointercancel', () => { arrastrando = false; hoverAlPresionar = -1; });
  addEventListener('pointermove', (e) => {
    { const r = canvas.getBoundingClientRect(); pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); }
    if (arrastrando) { const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); empujar(-dx * 1.4); }
  });
  document.documentElement.addEventListener('mouseleave', () => pointer.set(-9, -9));
  function empujar(d) {
    target += d;
    if (!M) target = current + Math.tanh((target - current) / vw) * vw;
  }
  function centrar(i) {
    const centroPantalla = vw / 2;
    const x = xTarjeta(i) + cardW / 2;
    empujar(x - centroPantalla);
  }
  hero.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => empujar(Number(b.dataset.dir) * (cardW + gap))));
  const btnPausa = hero.querySelector('.hero__pause');
  if (btnPausa) btnPausa.addEventListener('click', () => { pausado = !pausado; btnPausa.setAttribute('aria-pressed', String(pausado)); btnPausa.classList.toggle('is-paused', pausado); });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!hero.contains(document.activeElement) && document.activeElement !== document.body) return;
    { const r = hero.getBoundingClientRect(); if (r.bottom < innerHeight * 0.3 || r.top > innerHeight * 0.7) return; }
    if (e.key === 'ArrowRight') { empujar(100); }
    if (e.key === 'ArrowLeft') { empujar(-100); }
  });
  let yPrev = scrollY;
  addEventListener('scroll', () => { const d = scrollY - yPrev; yPrev = scrollY; empujar(d * 0.55); }, { passive: true });
  document.addEventListener('visibilitychange', () => { oculto = document.hidden; });
  new IntersectionObserver(([e]) => { fuera = !e.isIntersecting; }, { threshold: 0.02 }).observe(hero); // con 0 cuenta «tocar el borde» como visible
  hero.addEventListener('mouseenter', () => {});
  const zonaCinta = canvas;
  zonaCinta.addEventListener('mouseenter', () => { hoverPausa = !LIGERA; }); // Beta 3 (Rodrigo 15/12: «que se mueva solo»): no se detiene con el mouse encima
  zonaCinta.addEventListener('mouseleave', () => { hoverPausa = false; });
  addEventListener('resize', () => { clearTimeout(medir._t); medir._t = setTimeout(medir, 100); });

  /* ---------- Bucle ---------- */
  const nombre = hero.querySelector('.hud__name'), donde = hero.querySelector('.hud__where'), cuenta = hero.querySelector('.hud__count');
  const pad = (n) => String(n).padStart(2, '0');
  let t0 = performance.now(), listo = false, tListo = 0;
  const seguro = setTimeout(() => hero.classList.add('is-ready'), 8000);

  medir();
  hayFuentes.then(() => tarjetas.forEach(dibujarOverlay));
  target = current = M ? 0 : 100;

  function cuadro(now) {
    // Fuera de pantalla no se dibuja nada y los videos se pausan (antes la escena se dibujaba siempre: gastaba tarjeta gráfica y batería)
    if (fuera || oculto) {
      tarjetas.forEach((c) => { if (c.video && !c.video.paused) c.video.pause(); });
      t0 = now; requestAnimationFrame(cuadro); return;
    }
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
    const mueve = !(pausado || hoverPausa || fuera || oculto || arrastrando || REDUCE || CAPTURA);
    if (mueve) target += AUTO(M) * dt * (LIGERA && hover >= 0 ? 0.35 : 1); // sobre una tarjeta va más lento, para poder elegirla
    const ratio = Math.min(dt * 60, 2);
    current += (target - current) * 0.1 * ratio; current = Math.round(current * 100) / 100;
    if (REDUCE) current = target;
    const N = M ? 245 : 550;
    const tt = Math.tanh((target - current) / N), vel = tt * Math.abs(tt), r = REDUCE ? 0 : Math.min(1, Math.abs(vel));
    const D = M ? H * 0.12 * (1 + 1.1 * r) : Wd * 0.2 * (1 + 1.1 * r), V = r;

    // listo cuando hay al menos 2 pósters
    if (!listo && tarjetas.filter((c) => c.tienePoster).length >= 2) { listo = true; tListo = now; hero.classList.add('is-ready'); clearTimeout(seguro); }
    const fadeT = listo ? Math.min(1, (now - tListo) / 600) : 0;

    // hover (CPU) y selección de la tarjeta de en medio
    let h = -1, mejor = 1e9;
    tarjetas.forEach((c, i) => {
      const x = xTarjeta(i);
      const u = c.mat.uniforms;
      u.u_D.value = D; u.u_V.value = V; u.u_alpha.value = fadeT;
      const wx = (x + cardW / 2 - vw / 2) * k, wy = -(cy - vh / 2) * k;
      c.mesh.position.set(wx, wy, 0);
      const d = Math.abs(x + cardW / 2 - vw / 2); if (d < mejor) { mejor = d; activa = i; }
      // reproducir solo cerca de la pantalla
      if (c.video) {
        const cerca = LIGERA ? x + cardW > 0 && x < vw : x + cardW > -0.5 * vw && x < 1.5 * vw; // Beta 3: solo los videos que se ven
        if (cerca && !oculto && !fuera && c.video.paused) c.video.play().catch(() => {});
        if ((!cerca || oculto || fuera) && !c.video.paused) c.video.pause();
      }
      if (!M && !REDUCE && !arrastrando && pointer.x > -2 && x + cardW > 0 && x < vw) {
        const pts = contorno(c, x); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        pts.forEach((p) => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
        if (pointer.x >= x0 && pointer.x <= x1 && pointer.y >= y0 && pointer.y <= y1) h = i;
      }
    });
    hover = h;
    canvas.style.cursor = h >= 0 ? 'pointer' : arrastrando ? 'grabbing' : 'grab';
    tarjetas.forEach((c, i) => { c.hover += ((i === h ? 1 : 0) - c.hover) * (1 - Math.exp(-(i === h ? 8 : 6) * dt)); c.mat.uniforms.u_hover.value = REDUCE ? 0 : c.hover; });
    if (nombre && tarjetas[activa]) { const l = tarjetas[activa].l; if (nombre.textContent !== l.name) { nombre.textContent = l.name; donde.textContent = l.where; cuenta.textContent = pad(activa + 1) + ' / ' + pad(tarjetas.length); } }

    // piso
    if (!M) matPiso.uniforms.u_alpha.value = listo ? Math.min(0.9, ((now - tListo) / 800) * 0.9) : 0;

    // Beta 3: avisar al planeta del lugar que queda al centro y dónde está el borde superior de esa tarjeta
    if (ORBITA && tarjetas[activa]) {
      if (activa !== ultimaAvisada) { ultimaAvisada = activa; hero.dispatchEvent(new CustomEvent('cinta:lugar', { detail: { id: tarjetas[activa].l.id, i: activa } })); }
      const p = contorno(tarjetas[activa], xTarjeta(activa))[7];
      window.__cintaAncla = { x: p.x, y: p.y, listo };
    }

    // pasada de reflejo (sin el piso) y pasada principal
    if (!M && !ORBITA) {
      piso.visible = false;
      renderer.setRenderTarget(rt); renderer.setClearColor('#06100d', 1); renderer.render(escena, espejo); renderer.setRenderTarget(null);
      if (LIGERA) renderer.setClearColor('#06100d', 0);
      piso.visible = true;
    }
    renderer.render(escena, camara);
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
  hero.classList.add('is-gl');
  // Si el navegador apaga el 3D (falta de memoria), se muestra la foto de respaldo en vez de un recuadro blanco
  canvas.addEventListener('webglcontextlost', () => hero.classList.add('hero--sinwebgl'));
  canvas.addEventListener('webglcontextrestored', () => hero.classList.remove('hero--sinwebgl'));
}

/* Arranque (al final: los shaders ya están definidos) */
if (!hero || !canvas) { /* sin portada */ } else if (!soportaWebGL2()) { hero.classList.add('hero--sinwebgl'); }
else if (LIGERA) {
  // Beta 3: la cinta (su 3D, texturas y videos) se crea recién cuando su sección se acerca a la pantalla
  const io0 = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io0.disconnect(); iniciar(); } }, { rootMargin: '400px 0px' });
  io0.observe(hero);
} else { iniciar(); }
