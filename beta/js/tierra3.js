/* Lost Eagle — planeta realista para la sección del globo (Beta 3).
   Aspecto como el planeta de Flow de la portada: mosaico NASA Blue Marble 4K con sus nubes reales integradas
   (dominio público; el mar se recolorea a azul profundo), brillo del sol solo en el agua abierta, oscurecimiento
   hacia el borde y halo fino. (Rodrigo 15/12: el planeta con nubes en capa aparte se veía blanco.) Misma interfaz que tierra.js (crearPlaneta), para que globo.js no cambie su lógica. */
export { soportaWebGL2, angulos, aVector } from './tierra.js';
import { aVector } from './tierra.js';

const VERT = `
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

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
  // tierra con más color y contraste (la textura de la NASA es pálida); el mar queda azul profundo
  vec3 t = pow(c, vec3(1.06));
  t = clamp(mix(vec3(dot(t, vec3(.299, .587, .114))), t, 1.12), 0., 1.);
  c = mix(t, c * vec3(.85, .93, 1.04), agua);
  float sombra = 0.;
  float luz = smoothstep(-.1, .55, dot(N, L));
  vec3 col = c * (.015 + 1.05 * luz) * (1. - sombra * .35 * luz);
  vec3 H = normalize(L + V);
  col += vec3(.8, .9, 1.) * pow(max(dot(N, H), 0.), 220.) * agua * luz * .35;
  // como en una foto real: se oscurece hacia el borde y queda solo una capa fina de atmósfera
  float mu = max(dot(N, V), 0.);
  col *= mix(.55, 1., pow(mu, .6));
  col += vec3(.18, .4, 1.) * pow(1. - mu, 3.5) * (.03 + .4 * luz);
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

const FRAG_NUBES = `
uniform sampler2D nubes; uniform vec3 sol; uniform float desfase;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vec3 N = normalize(vN), L = normalize(sol), V = normalize(vV);
  // nubes nítidas: se quita la neblina fina que dejaba el planeta lechoso
  float a = smoothstep(.24, .85, texture2D(nubes, vUv + vec2(desfase, 0.)).r);
  float luz = smoothstep(-.08, .5, dot(N, L));
  float mu = max(dot(N, V), 0.);
  vec3 col = vec3(.95, .96, .98) * (.03 + .97 * luz) * mix(.6, 1., pow(mu, .5));
  gl_FragColor = vec4(col, a * .9 * (.08 + .92 * luz));
  #include <colorspace_fragment>
}`;

/* Halo de la atmósfera: fino, pegado al borde */
const FRAG_HALO = `
uniform vec3 sol;
varying vec3 vN; varying vec3 vV;
void main(){
  vec3 N = normalize(vN), V = normalize(vV);
  float g = pow(clamp(abs(dot(N, V)) / .24, 0., 1.), 3.);
  float luz = .15 + .85 * smoothstep(-.3, .7, dot(N, normalize(sol)));
  gl_FragColor = vec4(vec3(.25, .5, 1.) * g * .55 * luz, 1.);
}`;

export function crearPlaneta(THREE, renderer) {
  // 4K solo en pantallas muy nítidas de equipos con memoria; en el resto 2K (39 MB menos de memoria gráfica → 11 MB)
  const grande = (window.devicePixelRatio || 1) >= 2 && (navigator.deviceMemory || 4) >= 8 && Math.min(screen.width, screen.height) >= 700;
  const carga = new THREE.TextureLoader();
  const tex = (url, color) => { const t = carga.load(url); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.wrapS = THREE.RepeatWrapping; return t; };
  const sol = new THREE.Vector3(-0.5, 0.38, 0.78).normalize();
  // las nubes ya vienen en la textura del día: no se descarga la capa de nubes aparte (1,5 MB menos)
  const U = { dia: { value: tex(grande ? 'media/flow/tierra-nubes.webp' : 'media/flow/tierra-nubes-2k.webp', true) }, mar: { value: tex('media/flow/agua-1k.webp') },
    nubes: { value: null }, sol: { value: sol }, desfase: { value: 0 },
    texel: { value: new THREE.Vector2(1 / (grande ? 3840 : 2048), 1 / (grande ? 1920 : 1024)) } };
  const inclinacion = new THREE.Group(), giro = new THREE.Group();
  inclinacion.add(giro);
  giro.add(new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG_TIERRA })));
  const nubes = new THREE.Mesh(new THREE.SphereGeometry(1.007, 8, 6), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG_NUBES, transparent: true, depthWrite: false }));
  nubes.visible = false; // se deja el objeto para que globo.js no cambie
  giro.add(nubes);
  const atmosfera = new THREE.Mesh(new THREE.SphereGeometry(1.03, 96, 64), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG_HALO, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide }));
  // globo.js escribe matNubes.uniforms.t: aquí mueve el desfase de las nubes
  const matNubes = { uniforms: { t: { set value(v) { U.desfase.value = v * 0.0009; }, get value() { return 0; } } } };

  const VERDE = new THREE.Color('#9FD38C');
  function crearPin(lat, lon) {
    const g = new THREE.Group();
    const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 20, 20), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
    const aro = new THREE.Mesh(new THREE.RingGeometry(0.019, 0.0235, 40), new THREE.MeshBasicMaterial({ color: VERDE, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
    const onda = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.036, 48), new THREE.MeshBasicMaterial({ color: VERDE, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    const rayo = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.16, 8, 1, true), new THREE.MeshBasicMaterial({ color: VERDE, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    rayo.rotation.x = Math.PI / 2; rayo.position.z = 0.08;
    g.add(aro, nucleo, onda, rayo);
    const pos = aVector(THREE, lat, lon, 1.006);
    g.position.copy(pos); g.lookAt(pos.clone().multiplyScalar(2));
    giro.add(g);
    return { g, nucleo, aro, onda, rayo };
  }
  return { sunDir: sol, inclinacion, giro, tierra: giro.children[0], nubes, atmosfera, matNubes, crearPin };
}
