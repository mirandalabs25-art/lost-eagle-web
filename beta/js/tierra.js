/* Lost Eagle — planeta 3D compartido (beta 1 y beta 2).
   Textura: NASA Blue Marble (dominio público). Shaders propios: océano con brillo del sol, nitidez, relieve de luz,
   terminador suave, nubes procedurales que derivan y atmósfera iluminada, en los colores de la marca. */

const RUIDO = `
float hash(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x), f.y),
              mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x), f.y), f.z);
}
float fbm(vec3 p){ float a = .5, s = 0.; for (int k = 0; k < 5; k++){ s += a*noise(p); p *= 2.03; a *= .5; } return s; }
`;

const VERT = `
varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vPos;
void main(){
  vUv = uv; vPos = position;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG_TIERRA = `
uniform sampler2D map; uniform vec3 sunDir; uniform vec2 texel;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vec3 N = normalize(vN), V = normalize(vV), L = normalize(sunDir);
  vec3 c = texture2D(map, vUv).rgb;
  vec3 b = (texture2D(map, vUv + vec2(texel.x,0.)).rgb + texture2D(map, vUv - vec2(texel.x,0.)).rgb
          + texture2D(map, vUv + vec2(0.,texel.y)).rgb + texture2D(map, vUv - vec2(0.,texel.y)).rgb) * .25;
  c = clamp(c + (c - b) * .75, 0., 1.);
  float lum = dot(c, vec3(.299,.587,.114));
  float agua = smoothstep(.05, .15, c.b - c.g) * (1. - smoothstep(.5, .8, lum));
  vec3 oceano = mix(c, vec3(.035,.15,.31) * (.75 + lum * 2.2), .42);
  vec3 tierra = mix(vec3(lum), c, 1.12);
  tierra = (tierra - .5) * 1.1 + .5;
  vec3 base = mix(tierra, oceano, agua);
  float nl = dot(N, L);
  float dia = smoothstep(-.08, .55, nl);
  vec3 col = base * (.05 + dia * 1.18);
  col += vec3(.012,.03,.07) * (1. - dia);
  vec3 H = normalize(L + V);
  col += pow(max(dot(N, H), 0.), 140.) * agua * dia * vec3(.95,.97,1.) * .45;
  col += vec3(.95,.5,.25) * smoothstep(0., .22, nl) * (1. - smoothstep(.22, .55, nl)) * .07;
  float fr = pow(1. - max(dot(N, V), 0.), 3.);
  col += vec3(.28,.6,1.) * fr * .42 * (.35 + .65 * dia);
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

const FRAG_NUBES = `
${RUIDO}
uniform vec3 sunDir; uniform float t; uniform float velo;
varying vec3 vN; varying vec3 vPos;
void main(){
  vec3 N = normalize(vN), L = normalize(sunDir);
  vec3 p = normalize(vPos);
  float d = fbm(p * 3.4 + vec3(t * .012, t * .004, 0.));
  float masa = smoothstep(.5, .8, d);
  float fino = smoothstep(.38, .7, fbm(p * 9. - vec3(0., t * .02, 0.)));
  float a = clamp(masa * .85 + fino * .1 * masa, 0., .8) * velo;
  float dia = smoothstep(-.12, .55, dot(N, L));
  vec3 col = vec3(.96,.98,1.) * (.1 + .98 * dia);
  col = mix(col, vec3(1., .78, .6) * dia, .1 * (1. - dia));
  gl_FragColor = vec4(col, a * (.22 + .78 * dia));
  #include <colorspace_fragment>
}`;

const FRAG_ATMOSFERA = `
uniform vec3 sunDir;
varying vec3 vN;
void main(){
  float rim = pow(clamp(.72 - dot(normalize(vN), vec3(0.,0.,1.)), 0., 1.), 3.2);
  float lit = .35 + .65 * smoothstep(-.45, .55, dot(normalize(vN), normalize(sunDir)));
  vec3 c = mix(vec3(.22,.55,1.), vec3(.5,.92,.78), .22);
  gl_FragColor = vec4(c, 1.) * rim * 1.25 * lit;
}`;

export function soportaWebGL2() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; }
}

/* lat/lon → punto sobre la esfera (convención de la textura equirectangular) */
export function aVector(THREE, lat, lon, r = 1) {
  const phi = THREE.MathUtils.degToRad(90 - lat), theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

/* Ángulos para dejar un lugar al frente de la cámara */
export function angulos(THREE, lat, lon) {
  const v = aVector(THREE, lat, lon);
  return { ry: Math.atan2(-v.x, v.z), rx: Math.atan2(v.y, Math.hypot(v.x, v.z)) * 0.85 };
}

/* Crea la Tierra, las nubes y la atmósfera. `giro` es el grupo que rota con el planeta (aquí van también los pines). */
export function crearPlaneta(THREE, renderer, urlTextura) {
  const sunDir = new THREE.Vector3(-0.78, 0.46, 0.7).normalize();
  const textura = new THREE.TextureLoader().load(urlTextura);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = renderer.capabilities.getMaxAnisotropy();
  textura.minFilter = THREE.LinearMipmapLinearFilter;

  const inclinacion = new THREE.Group();
  const giro = new THREE.Group();
  inclinacion.add(giro);

  const matTierra = new THREE.ShaderMaterial({
    uniforms: { map: { value: textura }, sunDir: { value: sunDir }, texel: { value: new THREE.Vector2(1 / 2048, 1 / 1024) } },
    vertexShader: VERT, fragmentShader: FRAG_TIERRA
  });
  const tierra = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 128), matTierra);
  giro.add(tierra);

  const matNubes = new THREE.ShaderMaterial({
    uniforms: { sunDir: { value: sunDir }, t: { value: 0 }, velo: { value: 1 } },
    vertexShader: VERT, fragmentShader: FRAG_NUBES, transparent: true, depthWrite: false
  });
  const nubes = new THREE.Mesh(new THREE.SphereGeometry(1.013, 96, 96), matNubes);
  giro.add(nubes);

  const atmosfera = new THREE.Mesh(
    new THREE.SphereGeometry(1.11, 96, 96),
    new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
      uniforms: { sunDir: { value: sunDir } }, vertexShader: VERT, fragmentShader: FRAG_ATMOSFERA
    })
  );

  /* Pin: núcleo blanco, anillo verde, onda y rayo de luz (el rayo y la onda solo se ven en el activo) */
  const VERDE = new THREE.Color('#8FCB7E');
  function crearPin(lat, lon) {
    const g = new THREE.Group();
    const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 20, 20), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
    const aro = new THREE.Mesh(new THREE.RingGeometry(0.019, 0.0235, 40), new THREE.MeshBasicMaterial({ color: VERDE, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
    const onda = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.036, 48), new THREE.MeshBasicMaterial({ color: VERDE, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    const rayo = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.16, 8, 1, true), new THREE.MeshBasicMaterial({ color: VERDE, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    rayo.rotation.x = Math.PI / 2; rayo.position.z = 0.08;
    g.add(aro, nucleo, onda, rayo);
    const pos = aVector(THREE, lat, lon, 1.006);
    g.position.copy(pos);
    g.lookAt(pos.clone().multiplyScalar(2));
    giro.add(g);
    return { g, nucleo, aro, onda, rayo };
  }

  return { sunDir, inclinacion, giro, tierra, nubes, atmosfera, matNubes, crearPin };
}
