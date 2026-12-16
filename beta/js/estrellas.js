/* Lost Eagle — Beta 3: estrellas que titilan y derivan despacio (portada y sección «Places»).
   Canvas 2D liviano. En la portada no se dibujan estrellas encima del planeta (hueco circular).
   Con movimiento reducido: estrellas quietas. Se pausa fuera de pantalla. */
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function cielo(cont, { densidad = 1, hueco = null, z = 0 } = {}) {
  if (!cont) return;
  const c = document.createElement('canvas');
  c.className = 'estrellas'; c.setAttribute('aria-hidden', 'true'); c.style.zIndex = z;
  cont.appendChild(c);
  const ctx = c.getContext('2d');
  let W = 0, H = 0, dpr = 1, lista = [], visible = true;
  function medir() {
    dpr = Math.min(2, devicePixelRatio || 1); W = cont.clientWidth; H = cont.clientHeight;
    c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((W * H) / 5200 * densidad);
    lista = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: Math.random() < 0.08 ? 1.3 + Math.random() * 0.9 : 0.4 + Math.random() * 0.8,
      b: 0.35 + Math.random() * 0.6, f: Math.random() * 6.28, v: 0.6 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 2.2, vy: (Math.random() - 0.5) * 1.2, tono: Math.random() < 0.15 ? '200,220,255' : Math.random() < 0.08 ? '255,232,200' : '255,255,255',
    }));
  }
  medir(); addEventListener('resize', medir);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cont);
  let t0 = performance.now();
  (function cuadro(now) {
    if (!cont.isConnected) return; // la intro se quitó: no seguir dibujando
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
    if (visible) {
      ctx.clearRect(0, 0, W, H);
      const h = hueco && hueco();
      const t = now / 1000;
      for (const s of lista) {
        if (!REDUCE) { s.x += s.vx * dt; s.y += s.vy * dt; if (s.x < -4) s.x = W + 4; if (s.x > W + 4) s.x = -4; if (s.y < -4) s.y = H + 4; if (s.y > H + 4) s.y = -4; }
        if (h && Math.hypot(s.x - h.x, s.y - h.y) < h.r) continue;
        const a = REDUCE ? s.b : s.b * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.v + s.f)));
        ctx.fillStyle = `rgba(${s.tono},${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
        if (s.r > 1.3) { ctx.fillStyle = `rgba(${s.tono},${(a * 0.18).toFixed(3)})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 3.2, 0, 6.2832); ctx.fill(); }
      }
    }
    requestAnimationFrame(cuadro);
  })(t0);
}

cielo(document.querySelector('.globe__sky'), { densidad: 0.9 });

/* Fondo de la sección de lugares (Rodrigo 15/12): partículas verdes que salen desde el fondo del cañón hacia quien mira
   y ondulan apenas, como en el agua; da la sensación de ir avanzando. Liviano: canvas 2D, se pausa fuera de pantalla. */
export function avance(cont, { cantidad = 150, cx = 0.5, cy = 0.44 } = {}) {
  if (!cont) return;
  const c = document.createElement('canvas');
  c.className = 'particulas'; c.setAttribute('aria-hidden', 'true');
  cont.appendChild(c);
  const ctx = c.getContext('2d');
  let W = 0, H = 0, visible = false;
  const TONOS = ['159,211,140', '201,221,178', '120,190,120', '235,245,230'];
  const nueva = (lejos) => ({ x: (Math.random() - 0.5) * 2.4, y: (Math.random() - 0.5) * 1.6, z: lejos ? 1 : 0.15 + Math.random() * 0.85,
    v: 0.025 + Math.random() * 0.045, f: Math.random() * 6.28, b: 0.35 + Math.random() * 0.65, tono: TONOS[Math.random() < 0.08 ? 3 : Math.floor(Math.random() * 3)] });
  const lista = Array.from({ length: cantidad }, () => nueva(false));
  function medir() { const dpr = Math.min(2, devicePixelRatio || 1); W = cont.clientWidth; H = cont.clientHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  medir(); addEventListener('resize', medir);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cont);
  const escala = () => Math.min(W, H * 1.6) * 0.34;
  let t0 = performance.now();
  (function cuadro(now) {
    if (!cont.isConnected) return;
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
    if (visible && W) {
      ctx.clearRect(0, 0, W, H);
      const t = now / 1000, k = escala(), ox = W * cx, oy = H * cy;
      for (const p of lista) {
        if (!REDUCE) { p.z -= p.v * dt; p.x += Math.sin(t * 0.6 + p.f) * 0.0009; p.y += Math.cos(t * 0.45 + p.f) * 0.0006; }
        const sx = ox + (p.x / p.z) * k, sy = oy + (p.y / p.z) * k;
        if (p.z < 0.06 || sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) { Object.assign(p, nueva(true)); continue; }
        const cerca = 1 - p.z;                                   // 0 lejos, 1 cerca
        const a = p.b * Math.min(1, cerca * 2.2) * (0.55 + 0.45 * Math.sin(t * 1.3 + p.f * 3));
        const r = 0.35 + cerca * cerca * 2.1;
        ctx.fillStyle = `rgba(${p.tono},${(a * 0.85).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.2832); ctx.fill();
        if (r > 1.6) { ctx.fillStyle = `rgba(${p.tono},${(a * 0.12).toFixed(3)})`; ctx.beginPath(); ctx.arc(sx, sy, r * 3, 0, 6.2832); ctx.fill(); }
      }
    }
    requestAnimationFrame(cuadro);
  })(t0);
}

avance(document.querySelector('.cinta3__fondo'));
