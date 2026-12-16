/* Lost Eagle — Beta 4: fondo de curvas de nivel (mapa topográfico) para la sección de experiencias.
   Reemplaza el fondo de humo de la Beta 3 (Mayumi 16/12: «muy genérico, nada tan tecnológico»).
   Relieve inventado con ruido determinista (semilla fija): el SVG sale igual cada vez.
   Uso: node herramientas/topo.js  →  beta/media/topo.svg */
const fs = require('fs');
const path = require('path');

const W = 1600, H = 1000, CELDA = 10, NIVELES = 22, INDICE = 5, SEMILLA = 7.31;
const COLOR = '#8FCB7E';

/* ruido de valor suave + fbm + deformación del dominio (formas orgánicas) */
const fract = (x) => x - Math.floor(x);
const hash = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7 + SEMILLA * 74.7) * 43758.5453);
const suave = (t) => t * t * t * (t * (t * 6 - 15) + 10);
function ruido(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  const ux = suave(fx), uy = suave(fy);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x, y) {
  let v = 0, amp = 0.5, f = 1;
  for (let o = 0; o < 4; o++) { v += amp * ruido(x * f, y * f); f *= 2.03; amp *= 0.5; }
  return v;
}
function altura(px, py) {
  const s = 1 / 540;
  const wx = px + 140 * (fbm(px * s * 0.8 + 3.1, py * s * 0.8 + 7.7) - 0.5);
  const wy = py + 140 * (fbm(px * s * 0.8 + 11.4, py * s * 0.8 + 2.9) - 0.5);
  return fbm(wx * s, wy * s);
}

/* grilla */
const gx = Math.floor(W / CELDA) + 1, gy = Math.floor(H / CELDA) + 1;
const v = new Float64Array(gx * gy);
let min = Infinity, max = -Infinity;
for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
  const h = altura(i * CELDA, j * CELDA); v[j * gx + i] = h; if (h < min) min = h; if (h > max) max = h;
}
const val = (i, j) => v[j * gx + i];

/* marching squares con unión de segmentos en cadenas */
function curvas(L) {
  const pts = new Map(), adj = new Map();
  const punto = (k) => {
    if (pts.has(k)) return;
    const tipo = k[0], i = Number(k.slice(1).split(',')[0]), j = Number(k.split(',')[1]);
    let x, y;
    if (tipo === 'h') { const va = val(i, j), vb = val(i + 1, j); const f = (L - va) / (vb - va); x = (i + f) * CELDA; y = j * CELDA; }
    else { const va = val(i, j), vb = val(i, j + 1); const f = (L - va) / (vb - va); x = i * CELDA; y = (j + f) * CELDA; }
    pts.set(k, [x, y]);
  };
  const unir = (a, b) => { punto(a); punto(b); (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
  for (let j = 0; j < gy - 1; j++) for (let i = 0; i < gx - 1; i++) {
    const tl = val(i, j), tr = val(i + 1, j), br = val(i + 1, j + 1), bl = val(i, j + 1);
    const c = (tl > L ? 8 : 0) | (tr > L ? 4 : 0) | (br > L ? 2 : 0) | (bl > L ? 1 : 0);
    if (c === 0 || c === 15) continue;
    const T = `h${i},${j}`, B = `h${i},${j + 1}`, Lf = `v${i},${j}`, R = `v${i + 1},${j}`;
    const centro = (tl + tr + br + bl) / 4 > L;
    switch (c) {
      case 1: case 14: unir(Lf, B); break;
      case 2: case 13: unir(B, R); break;
      case 3: case 12: unir(Lf, R); break;
      case 4: case 11: unir(T, R); break;
      case 6: case 9: unir(T, B); break;
      case 7: case 8: unir(Lf, T); break;
      case 5: if (centro) { unir(Lf, T); unir(B, R); } else { unir(T, R); unir(Lf, B); } break;
      case 10: if (centro) { unir(T, R); unir(Lf, B); } else { unir(Lf, T); unir(B, R); } break;
    }
  }
  const usado = new Set(), cadenas = [];
  const clave = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  function caminar(ini) {
    const camino = [ini]; let prev = null, cur = ini;
    for (;;) {
      const sig = (adj.get(cur) || []).find((n) => n !== prev && !usado.has(clave(cur, n)));
      if (!sig) break;
      usado.add(clave(cur, sig)); camino.push(sig); prev = cur; cur = sig;
      if (cur === ini) break;
    }
    return camino;
  }
  for (const [k, ns] of adj) if (ns.length === 1 && !usado.has(clave(k, ns[0]))) cadenas.push(caminar(k));
  for (const [k, ns] of adj) for (const n of ns) if (!usado.has(clave(k, n))) cadenas.push(caminar(k));
  return cadenas.map((c) => c.map((k) => pts.get(k)));
}

/* trazo suave (curvas cuadráticas por los puntos medios), puntos reducidos a la mitad */
const n1 = (x) => (Math.round(x * 10) / 10).toString();
function trazo(p) {
  if (p.length < 16) return ''; // sin islotes chicos
  const cerrado = p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1];
  const q = p.filter((_, k) => k % 2 === 0 || k === p.length - 1);
  let d = `M${n1(q[0][0])},${n1(q[0][1])}`;
  for (let k = 1; k < q.length - 1; k++) {
    const mx = (q[k][0] + q[k + 1][0]) / 2, my = (q[k][1] + q[k + 1][1]) / 2;
    d += `Q${n1(q[k][0])},${n1(q[k][1])} ${n1(mx)},${n1(my)}`;
  }
  d += `L${n1(q[q.length - 1][0])},${n1(q[q.length - 1][1])}`;
  return cerrado ? d + 'Z' : d;
}

let finas = '', gruesas = '';
for (let n = 1; n < NIVELES; n++) {
  const L = min + ((max - min) * n) / NIVELES;
  const d = curvas(L).map(trazo).join('');
  if (n % INDICE === 0) gruesas += d; else finas += d;
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
  `<g fill="none" stroke="${COLOR}" stroke-linecap="round" stroke-linejoin="round">` +
  `<path stroke-opacity=".13" stroke-width="1" d="${finas}"/>` +
  `<path stroke-opacity=".24" stroke-width="1.7" d="${gruesas}"/></g></svg>`;
const salida = path.join(__dirname, '..', 'beta', 'media', 'topo.svg');
fs.writeFileSync(salida, svg);
console.log('topo.svg', (svg.length / 1024).toFixed(1) + ' KB', 'rango', min.toFixed(3), max.toFixed(3));
