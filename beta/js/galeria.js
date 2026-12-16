/* Lost Eagle — Beta 3: galería para ver los videos y las fotos de los lugares.
   Se abre con «Real places · No CGI» ([data-galeria]) o al hacer clic en una tarjeta de la cinta.
   Datos en <script type="application/json" id="galeria-datos">. Esc cierra; flechas cambian. */
const datos = JSON.parse(document.getElementById('galeria-datos')?.textContent || '[]');
if (datos.length) {
  const d = document.createElement('dialog');
  d.className = 'gal'; d.setAttribute('aria-label', 'Real places, captured by Lost Eagle');
  d.innerHTML = `<div class="gal__marco">
    <header class="gal__cab"><p class="gal__titulo">Real places · No CGI</p><p class="gal__cuenta"></p><button class="gal__completa" type="button" aria-label="Full screen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><button class="gal__cerrar" type="button" aria-label="Close">×</button></header>
    <div class="gal__visor"><button class="gal__flecha" type="button" data-p="-1" aria-label="Previous">‹</button><div class="gal__media"></div><button class="gal__flecha" type="button" data-p="1" aria-label="Next">›</button></div>
    <div class="gal__pie"><strong class="gal__nombre"></strong><span class="gal__donde"></span></div>
    <ul class="gal__tiras">${datos.map((x, i) => `<li><button type="button" data-i="${i}" aria-label="${x.name}"><img src="${x.poster}" alt="" loading="lazy">${x.video ? '<i aria-hidden="true">▶</i>' : ''}</button></li>`).join('')}</ul>
  </div>`;
  document.body.appendChild(d);
  const media = d.querySelector('.gal__media'), tiras = [...d.querySelectorAll('.gal__tiras button')];
  let i = 0;
  function mostrar(n) {
    i = (n + datos.length) % datos.length; const x = datos[i];
    media.innerHTML = x.video ? `<video src="${x.video}" poster="${x.poster}" controls autoplay muted loop playsinline></video>` : `<img src="${x.poster}" alt="${x.name}">`;
    d.querySelector('.gal__nombre').textContent = x.name; d.querySelector('.gal__donde').textContent = x.where || '';
    d.querySelector('.gal__cuenta').textContent = `${String(i + 1).padStart(2, '0')} / ${String(datos.length).padStart(2, '0')}`;
    tiras.forEach((b, k) => b.toggleAttribute('aria-current', k === i));
    tiras[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }
  function abrir(n = 0) { mostrar(n); d.showModal(); window.__lenis && window.__lenis.stop(); }
  function cerrar() { media.innerHTML = ''; d.close(); }
  d.addEventListener('close', () => { media.innerHTML = ''; window.__lenis && window.__lenis.start(); });
  d.querySelector('.gal__cerrar').addEventListener('click', cerrar);
  // Pantalla completa real del video o la foto
  d.querySelector('.gal__completa').addEventListener('click', () => { const el = media.firstElementChild; if (!el) return; if (document.fullscreenElement) document.exitFullscreen(); else (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el); });
  media.addEventListener('dblclick', () => d.querySelector('.gal__completa').click());
  d.addEventListener('click', (e) => { if (e.target === d) cerrar(); });
  d.querySelectorAll('.gal__flecha').forEach((b) => b.addEventListener('click', () => mostrar(i + Number(b.dataset.p))));
  tiras.forEach((b) => b.addEventListener('click', () => mostrar(Number(b.dataset.i))));
  d.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') mostrar(i + 1); if (e.key === 'ArrowLeft') mostrar(i - 1); });
  document.querySelectorAll('[data-galeria]').forEach((b) => b.addEventListener('click', () => abrir(0)));
  document.addEventListener('cinta:abrir', (e) => { const k = datos.findIndex((x) => x.id === e.detail.id); abrir(k < 0 ? 0 : k); });
}
