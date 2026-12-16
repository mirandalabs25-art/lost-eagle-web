#!/usr/bin/env node
// Genera las dos betas a partir de la web real (../index.html), cambiando solo cabecera y portada:
//   uno.html → Beta 1: cinta de lugares en WebGL (estructura de la plantilla work-ribbon)
//   dos.html → Beta 2: el planeta gira, se acerca y se abre al video del lugar
// El resto de la página (globo, misión, proceso, historia, preguntas, contacto) es la misma en ambas.
// Uso: node beta/construir.js
const fs = require('fs');
const path = require('path');
const B = __dirname;
const original = fs.readFileSync(path.join(B, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');

const inicioCab = original.indexOf('<!-- Cabecera flotante');
const finHero = original.indexOf('<div class="hero-space"');
if (inicioCab < 0 || finHero < 0) throw new Error('No encontré la cabecera o la portada en ../index.html');

const enlaces = [['#places', 'Places'], ['#mission', 'Mission'], ['#process', 'How we capture'], ['#story', 'Our story']];
const cabecera = `<!-- Cabecera flotante: píldora de vidrio; en celular, botón de menú (beta) -->
<header class="top" id="top-bar">
  <nav class="top__pill" aria-label="Main">
    <a href="#inicio" class="brand"><img src="../assets/img/logo-blanco.png" alt="Lost Eagle" width="103" height="34"></a>
    <span class="top__links">
${enlaces.map(([h, t]) => `      <a href="${h}">${t}</a>`).join('\n')}
    </span>
    <button class="top__menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><span></span><span></span></button>
  </nav>
  <a href="#contact" class="top__cta">Talk to our team</a>
</header>
<nav class="menu" id="menu" aria-label="Menu">
${enlaces.map(([h, t]) => `  <a href="${h}">${t}</a>`).join('\n')}
  <a href="#faq">Questions</a>
  <a href="#contact">Talk to our team</a>
</nav>
<button class="to-top" type="button" aria-label="Back to top"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>
`;

const titular = `<h1><span class="line"><span>Experience the Planet.</span></span><span class="line line--green"><span>Protect What Matters.</span></span></h1>`;
const chip = `<p class="hero__chip"><i aria-hidden="true"></i>Real places · No CGI</p>`;
const desc = `<p class="hero__desc">Lost Eagle is a virtual reality nature studio creating immersive experiences that turn connection with nature into conservation.</p>`;
const acciones = `<div class="hero__actions"><a class="btn" href="#contact">Talk to our team <span aria-hidden="true" class="btn__arrow"></span></a><a class="btn btn--ghost" href="#places">Explore the places</a></div>`;
const marco = `<div class="hero__frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>`;
const pausa = `<button class="hero__pause" type="button" aria-pressed="false" aria-label="Pause the animation"><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>`;
const pie = (conBarra) => `<div class="hero__foot"><p class="hero__lockup">Experience. Connect. Protect.</p><span class="hero__rule" aria-hidden="true">${conBarra ? '<span class="hero__bar"></span>' : ''}</span>${pausa}<a class="hero__scroll" href="#places">Scroll <span class="mouse" aria-hidden="true"></span></a></div>`;

// Lugares de la Beta 2 (mismo orden que js/planeta.js)
const lugares2 = [
  ['Costa Rica', 'media/costa-rica.mp4', 'media/costa-rica.jpg', 'A waterfall in the Costa Rican rainforest'],
  ['Borneo', 'media/borneo.mp4', 'media/borneo.jpg', 'A giant cave opening in Borneo'],
  ['Horseshoe Bend', null, '../assets/img/horseshoe-bend.webp', 'Horseshoe Bend seen from the air'],
  ['Zion', 'media/zion.mp4', 'media/zion.jpg', 'Red canyon walls over a green river in Zion'],
  ['Palcoyo', 'media/palcoyo.mp4', 'media/palcoyo.jpg', 'Rock spires above colored mountains'],
  ['California beach', 'media/california-beach.mp4', 'media/california-beach.jpg', 'Waves breaking on dark rocks on the California coast'],
];

const hero1 = `<!-- Portada Beta 1: cinta de lugares reales en WebGL (estructura de work-ribbon). Fotos y videos de Lost Eagle. -->
<div class="hero hero--cinta" id="inicio" aria-label="Places captured by Lost Eagle">
  <img class="hero__fallback" src="media/costa-rica.jpg" alt="" aria-hidden="true">
  <canvas id="gl" aria-hidden="true"></canvas>
  <div class="hero__veil" aria-hidden="true"></div>
  ${marco}
  <div class="hero__ui">
    <div class="hero__head">${chip}${titular}</div>
    <div class="hero__copy">${desc}${acciones}</div>
    <div class="hud" aria-live="off">
      <p class="hud__now"><span class="hud__count">01 / 08</span><strong class="hud__name">Costa Rica</strong><span class="hud__where">Central America</span></p>
      <div class="hud__arrows"><button class="arrow" type="button" data-dir="-1" aria-label="Previous place"><span></span></button><button class="arrow arrow--next" type="button" data-dir="1" aria-label="Next place"><span></span></button></div>
    </div>
    ${pie(false)}
  </div>
  <ul class="sr-only">${['Costa Rica', 'Borneo', 'Horseshoe Bend', 'Zion', 'Palcoyo', 'New Hampshire', 'Flores', 'California beach'].map((n) => `<li>${n}</li>`).join('')}</ul>
</div>
`;

const hero2 = `<!-- Portada Beta 2: el planeta gira, se acerca a cada lugar y se abre a su video real. -->
<div class="hero hero--planeta" id="inicio" aria-label="Places captured by Lost Eagle">
  <div class="hp__sky" aria-hidden="true"></div>
  <div class="hp__glow" aria-hidden="true"></div>
  <canvas id="gl" class="hp__canvas" aria-hidden="true"></canvas>
  <div class="hp__portal">
${lugares2.map(([n, v, p, alt], i) => `    <figure class="hslide${i ? '' : ' is-on'}">${v ? `<video muted loop playsinline preload="${i < 2 ? 'auto' : 'metadata'}" poster="${p}" src="${v}" aria-label="${alt}"></video>` : `<img src="${p}" alt="${alt}">`}</figure>`).join('\n')}
  </div>
  <div class="hp__ring" aria-hidden="true"></div>
  <div class="hero__veil" aria-hidden="true"></div>
  ${marco}
  <div class="hero__ui">
    <div class="hero__copy">${chip}${titular}${desc}${acciones}</div>
    <div class="hp__lugar" aria-hidden="true"><span>01 / 06</span><strong>Costa Rica</strong><em>Central America</em></div>
    <div class="hud" aria-live="off">
      <p class="hud__now"><span class="hud__count">01 / 06</span><strong class="hud__name">Costa Rica</strong><span class="hud__where">Central America</span></p>
      <div class="hp__dots" role="group" aria-label="Choose a place">${lugares2.map(([n], i) => `<button type="button" aria-label="Go to ${n}"${i ? '' : ' aria-current="true"'}></button>`).join('')}</div>
    </div>
    ${pie(true)}
  </div>
</div>
`;

// Lugares de la cinta (mismo orden e id que js/cinta.js); la Beta 3 los usa para la etiqueta junto al pin
const lugares1 = [['costa-rica', 'Costa Rica', 'Central America'], ['borneo', 'Borneo', 'Southeast Asia'], ['horseshoe', 'Horseshoe Bend', 'Arizona'],
  ['zion', 'Zion', 'Utah'], ['palcoyo', 'Palcoyo', 'Cusco, Peru'], ['new-hampshire', 'New Hampshire', 'United States'], ['flores', 'Flores', ''], ['california', 'California beach', 'California']];

/* Beta 3: primero el planeta (intro del visor, solo la primera vez de la sesión); luego la portada de la Beta 1
   (cinta de videos) pasa por delante del planeta, que gira hasta el lugar de la tarjeta del centro. Sin «entrar» al lugar.
   Imágenes y videos de Google Flow: intro, planeta de respaldo y la escena del visor (referenciales, no son lugares). */
/* Entrada: «video» = video completo del visor al planeta (vigente, Rodrigo 15/12 «vuélvelo»); «iris» = solo el visor y el reflejo
   del lente se convierte en el planeta de la portada (guardada). Cuando llegue el video nuevo de Flow, va en modo «video». */
const MODO_INTRO = 'video';
const intro3 = `<!-- Intro (Google Flow, referencial): la cámara entra en el lente del visor; por el lente aparece el planeta de la portada. Solo la primera vez de la sesión. -->
<div class="intro3" data-modo="${MODO_INTRO}">
  <video muted playsinline preload="auto" aria-hidden="true"></video>
  <button class="intro3__saltar" type="button">Skip intro</button>
</div>
<!-- Presentación (Rodrigo 15/12): logo y la frase de la portada de su presentación. Aparece cuando el lente se abre al planeta,
     en el vacío a la izquierda del planeta, y después da paso a la entrada de la web. Sin contadores ni puntos. -->
<div class="presenta3" aria-hidden="true">
  <img class="presenta3__logo" src="media/marca/logo-blanco-hd.png" alt="" width="900" height="276">
  <p class="presenta3__frase"><span style="--i:0">We</span> <span style="--i:1">create</span> <b><span style="--i:2">the</span> <span style="--i:3">world’s</span> <span style="--i:4">best</span></b><br> <span style="--i:5">nature-based</span> <span style="--i:6">virtual</span> <span style="--i:7">reality</span><br> <span style="--i:8">experiences.</span></p>
</div>
<script>if(!document.documentElement.classList.contains("sin-intro")){var v=document.querySelector(".intro3 video");v.poster="media/flow/lente-16x9.webp";v.src="${MODO_INTRO === 'iris' ? 'media/flow/lente-visor.mp4' : 'media/flow/lente-a-planeta.mp4'}";}</script>
`;
/* Rodrigo 15/12: titular con la frase de la portada de su presentación (LOST EAGLE STUDIOS PRESENTATION.pdf, p. 1):
   «We create the world's best nature-based virtual reality experiences.» («virtual reality» abreviado a «VR» para que entre en la portada).
   El lema «Experience the Planet. Protect What Matters.» (cierre de la presentación, p. 16) pasa a la franja de abajo. */
const desc3 = `<p class="hero__desc">Lost Eagle creates the world’s best nature-based virtual reality experiences, turning connection with nature into conservation.</p>`;
const titular3 = `<h1><span class="line"><span>We create the world’s best</span></span><span class="line line--green"><span>nature-based VR experiences.</span></span></h1>`;

// Rodrigo 15/12: en la portada el sello va sin el botón «Watch» (en la sección de videos sí lo lleva)
const chip3 = `<button type="button" class="hero__chip sello3" data-galeria aria-haspopup="dialog"><i aria-hidden="true"></i><span>Real places</span><b aria-hidden="true"></b><span>No CGI</span><em>Watch <span aria-hidden="true">▶</span></em></button>`;

/* Portada Beta 3 (corrección de Rodrigo, 15/12 noche): solo el planeta de Google Flow, sin cinta ni planeta 3D.
   La intro del lente termina exactamente en esta imagen. Los videos de los lugares y la escena del visor van en secciones propias. */
const pie3 = `<div class="hero__foot"><p class="hero__lockup">Experience. Connect. Protect.</p><span class="hero__rule" aria-hidden="true"></span><a class="hero__scroll" href="#lugares">Scroll <span class="mouse" aria-hidden="true"></span></a></div>`;
const hero3 = `<!-- Portada Beta 3: planeta de Google Flow (referencial, no es un lugar capturado) -->
<div class="hero hero--flow" id="inicio">
  <picture class="hf__planeta"><source media="(max-aspect-ratio: 4/5)" srcset="media/flow/planeta-9x16.webp"><img src="media/flow/planeta-16x9.webp" srcset="media/flow/planeta-16x9.webp 1920w, media/flow/planeta-16x9-2k.webp 2688w" sizes="100vw" alt="Planet Earth seen from orbit" fetchpriority="high"></picture>
  <div class="hero__veil" aria-hidden="true"></div>
  ${marco}
  <div class="hero__ui">
    <div class="hero__copy">${chip3.replace(/<em>[\s\S]*?<\/em>/, '')}${titular}${desc3}<div class="hero__actions"><a class="btn" href="#contact">Talk to our team <span aria-hidden="true" class="btn__arrow"></span></a><a class="btn btn--ghost" href="#lugares">See the places</a></div></div>
    ${pie3}
  </div>
</div>
`;

/* Fondo de la sección de lugares (Rodrigo 15/12: «imagen con el prompt» de Flow; ver creativo-portada-lost-eagle).
   Se activa solo cuando existen sus archivos: media/flow/fondo-lugares-16x9.webp y, opcional, fondo-lugares-9x16.webp. */
const hayFondo = (n) => fs.existsSync(path.join(__dirname, 'media/flow', n));
const fondoLugares = hayFondo('fondo-lugares-16x9.webp')
  ? `<!-- Fondo generado con Google Flow: ambiente abstracto (nube de puntos de un escaneo), no es un lugar capturado -->
  <div class="cinta3__fondo" aria-hidden="true"><picture>${hayFondo('fondo-lugares-9x16.webp') ? '<source media="(max-aspect-ratio: 4/5)" srcset="media/flow/fondo-lugares-9x16.webp">' : ''}<img src="media/flow/fondo-lugares-16x9.webp" srcset="media/flow/fondo-lugares-16x9-1280.webp 1280w, media/flow/fondo-lugares-16x9.webp 2688w" sizes="(max-aspect-ratio: 4/5) 180vh, 100vw" alt="" loading="lazy" decoding="async"></picture></div>
  `
  : '';

/* Sección de lugares en video: la cinta de la Beta 1 (work-ribbon), ya fuera de la portada */
const cinta3 = `<!-- Lugares en video (cinta WebGL de la Beta 1). Videos y fotos reales de Lost Eagle. -->
<section class="cinta3 hero--cinta" id="lugares" data-cinta aria-labelledby="lugares-title">
  ${fondoLugares}<img class="hero__fallback" src="media/cinta/costa-rica.jpg" alt="" aria-hidden="true" loading="lazy">
  <canvas id="gl" aria-hidden="true"></canvas>
  <div class="hero__veil" aria-hidden="true"></div>
  <div class="hero__ui">
    <div class="hero__head">${chip3}<h2 id="lugares-title">Real places, captured by our team.</h2></div>
    <div class="hud" aria-live="off">
      <p class="hud__now"><span class="hud__count">01 / 08</span><strong class="hud__name">Costa Rica</strong><span class="hud__where">Central America</span></p>
      <div class="hud__arrows"><button class="arrow" type="button" data-dir="-1" aria-label="Previous place"><span></span></button><button class="arrow arrow--next" type="button" data-dir="1" aria-label="Next place"><span></span></button></div>
    </div>
  </div>
  <ul class="sr-only">${lugares1.map(([id, n]) => `<li>${n}</li>`).join('')}</ul>
</section>
`;

const galeria = [
  { id: 'costa-rica', name: 'Costa Rica', where: 'Central America', video: 'media/costa-rica.mp4', poster: 'media/costa-rica.jpg' },
  { id: 'borneo', name: 'Borneo', where: 'Southeast Asia', video: 'media/borneo.mp4', poster: 'media/borneo.jpg' },
  { id: 'horseshoe', name: 'Horseshoe Bend', where: 'Arizona, United States', poster: '../assets/img/horseshoe-bend.webp' },
  { id: 'zion', name: 'Zion', where: 'Utah, United States', video: 'media/zion.mp4', poster: 'media/zion.jpg' },
  { id: 'palcoyo', name: 'Palcoyo', where: 'Cusco, Peru · to confirm', video: 'media/palcoyo.mp4', poster: 'media/palcoyo.jpg' },
  { id: 'new-hampshire', name: 'New Hampshire', where: 'United States', poster: '../assets/img/new-hampshire-rio.webp' },
  { id: 'flores', name: 'Flores', where: 'To confirm', video: 'media/flores.mp4', poster: 'media/flores.jpg' },
  { id: 'california', name: 'California beach', where: 'California, United States', video: 'media/california-beach.mp4', poster: 'media/california-beach.jpg' },
  { id: 'claustral', name: 'Claustral Canyon', where: 'Blue Mountains, Australia', poster: '../assets/img/claustral-canyon.webp' },
  { id: 'flume', name: 'Flume Gorge in Winter', where: 'New Hampshire, United States', poster: '../assets/img/flume-gorge.webp' },
  { id: 'machu-picchu', name: 'Machu Picchu', where: 'Cusco, Peru', poster: '../assets/img/machu-picchu-templo-del-sol.webp' },
  { id: 'choquequirao', name: 'Choquequirao', where: 'Cusco, Peru', poster: '../assets/img/choquequirao.webp' },
  { id: 'pisac', name: 'Pisac', where: 'Sacred Valley, Peru', poster: '../assets/img/pisac.webp' },
  { id: 'amazon', name: 'The Amazon', where: 'Peru', poster: '../assets/img/amazonia.webp' },
];

/* Sección del visor: la experiencia Orbis (escena de Google Flow, referencial) */
const visor3 = `<!-- Escena generada con Google Flow: referencial, no es un cliente real -->
<section class="visor3" aria-labelledby="visor-title">
  <div class="wrap visor3__grid">
    <div class="visor3__txt">
      <p class="label">In a VR headset</p>
      <h2 id="visor-title">Put it on. Stand in the place.</h2>
      <p>Fly through real places, modeled in 3D and mapped with photos and video. Everything you see was there.</p>
      <p class="visor3__nota">For one person at a time · Illustrative scene</p>
    </div>
    <figure class="visor3__media"><video muted playsinline preload="metadata" poster="media/flow/visor-antes.webp" data-fin="media/flow/visor-despues.webp" src="media/flow/ponerse-visor.mp4" aria-label="A woman at home puts on a VR headset and smiles"></video></figure>
  </div>
</section>
`;

function pagina(heroHtml, scriptPortada, titulo, extra) {
  let h = original.slice(0, inicioCab) + cabecera + '\n' + heroHtml + '\n' + original.slice(finHero);
  if (extra) h = extra(h);
  h = h.replace(/(src|href|content)="assets\//g, '$1="../assets/');
  h = h.replace('<title>Lost Eagle | Virtual reality nature studio</title>', `<title>${titulo} · Lost Eagle</title>\n<meta name="robots" content="noindex, nofollow">`);
  h = h.replace('<link rel="stylesheet" href="../assets/css/style.css">', '<link rel="stylesheet" href="../assets/css/style.css">\n<link rel="stylesheet" href="css/beta.css">');
  // Atajos a los lugares del globo
  const chips = ['Claustral', 'Horseshoe Bend', 'New Hampshire', 'Flume Gorge', 'Machu Picchu', 'Choquequirao', 'Pisac', 'Amazon'];
  h = h.replace('<p class="globe__sub">Real places, captured by our team on three continents. Nothing is faked and there is no CGI.</p>',
    '<p class="globe__sub">Real places, captured by our team on three continents. Nothing is faked and there is no CGI.</p>\n        <nav class="globe__index" aria-label="Jump to a place">' + chips.map((c, i) => `<a href="#lugar-${i}">${c}</a>`).join('') + '</nav>');
  // Scripts
  h = h.replace(/<script src="\.\.\/assets\/js\/main\.js" defer><\/script>\n<script type="module" src="\.\.\/assets\/js\/globo\.js"><\/script>/,
    `<script src="js/main.js" defer></script>\n<script src="js/ui.js" defer></script>\n<script type="module" src="js/globo.js"></script>\n${[].concat(scriptPortada).map((x) => `<script type="module" src="${x}"></script>`).join('\n')}`);
  if (!h.includes('js/ui.js')) throw new Error('No pude cambiar los scripts');
  return h;
}

fs.writeFileSync(path.join(B, 'uno.html'), pagina(hero1, 'js/cinta.js', 'Beta 1 · Cinta de lugares'));
fs.writeFileSync(path.join(B, 'dos.html'), pagina(hero2, 'js/planeta.js', 'Beta 2 · Planeta'));
let tres = pagina(intro3 + hero3, ['js/portada3.js', 'js/cinta.js', 'js/galeria.js', 'js/visor.js'], 'Beta 3 · Planeta de Flow', (h) => {
  h = h.replace('</title>', '</title>\n<script>try{if(sessionStorage.getItem("le-intro3")||matchMedia("(prefers-reduced-motion: reduce)").matches||/[?&](captura|sinintro)/.test(location.search))document.documentElement.classList.add("sin-intro");else{document.documentElement.classList.add("presentando");setTimeout(function(){var r=document.documentElement;if(r.classList.contains("presentando")){r.classList.remove("presentando");r.classList.add("entrando")}},16000)}}catch(e){}</script>');
  // Rodrigo 15/12: el texto con Trade Gothic Next (la letra real de los párrafos de lost-eagle.com, kit de Adobe cnf2sak);
  // fuera de su dominio el kit no carga, así que va Sofia Sans (Google Fonts, libre), la más parecida en ancho y forma.
  const fuentes = 'family=Figtree:wght@400;500;600';
  if (!h.includes(fuentes) || !h.includes('<html lang="en">')) throw new Error('No encontré las fuentes o <html>');
  h = h.replace('family=Jost:wght@400;500;600;700', 'family=Jost:wght@300;400;500;600;700').replace(fuentes, 'family=Sofia+Sans:wght@400;500;600;700').replace('<html lang="en">', '<html lang="en" class="tipo-marca">');
  h = h.replace(/<!-- Tipografía de la marca:[\s\S]*?-->/, '<!-- Tipografía de la marca (verificada 15/12/2026 en su kit de Adobe cnf2sak y en lost-eagle.com archivada): títulos Futura PT, párrafos Trade Gothic Next.\n     REVISAR: al publicar en su dominio, agregar su kit (<link rel="stylesheet" href="https://use.typekit.net/cnf2sak.css">) y se usan las originales.\n     Mientras tanto: Jost (equivalente libre de Futura) y Sofia Sans (la libre más parecida a Trade Gothic Next). -->');
  const esp = '<div class="hero-space" aria-hidden="true"></div>';
  if (!h.includes(esp)) throw new Error('No encontré hero-space');
  h = h.replace(esp, esp + '\n\n' + cinta3);
  // Rodrigo 15/12: fuera la sección del águila
  const n = h.length; h = h.replace(/\s*<section class="eagle"[\s\S]*?<\/section>/, ''); if (h.length === n) throw new Error('No encontré la sección del águila');
  // «Who we work with»: se deja la foto original del visor (Rodrigo 15/12: la de Flow no)
  // Preguntas: la escena de la señora con el visor (Google Flow, referencial) bajo el título
  const faq = '<h2 id="faq-title">What people ask us.</h2>';
  if (!h.includes(faq)) throw new Error('No encontré el título de preguntas');
  h = h.replace(faq, faq + '\n        <!-- Escena generada con Google Flow: referencial, no es un cliente real -->\n        <figure class="faq__visor"><video muted loop playsinline preload="none" poster="media/flow/visor-antes.webp" data-fin="media/flow/visor-despues.webp" src="media/flow/ponerse-visor.mp4" aria-label="A woman at home puts on a VR headset and smiles"></video><figcaption>Illustrative scene</figcaption></figure>');
  return h.replace('</body>', '<script type="application/json" id="galeria-datos">' + JSON.stringify(galeria) + '</script>\n</body>');
});
// Sin atajos de lugares (Rodrigo 15/12: «elimínalo») y con el globo realista
tres = tres.replace(/\n?\s*<nav class="globe__index"[\s\S]*?<\/nav>/, '').replace('<script type="module" src="js/globo.js"></script>', '<script type="module" src="js/globo3.js"></script>');
if (tres.includes('globe__index') || !tres.includes('globo3.js')) throw new Error('No pude quitar los atajos o cambiar el globo');
// la Beta 3 es la que se muestra al cliente: la pestaña lleva el título original de su web, no el nombre interno
const tituloInterno = '<title>Beta 3 · Planeta de Flow · Lost Eagle</title>';
if (!tres.includes(tituloInterno)) throw new Error('No encontré el título de la Beta 3');
tres = tres.replace(tituloInterno, '<title>Lost Eagle | Virtual reality nature studio</title>');
// la intro no espera a Three.js (que el globo y la cinta necesitan más abajo): su script corre apenas llega
const spPortada = '<script type="module" src="js/portada3.js"></script>';
if (!tres.includes(spPortada)) throw new Error('No encontré el script de la portada');
tres = tres.replace(spPortada, '<script type="module" async src="js/portada3.js"></script>');
fs.writeFileSync(path.join(B, 'tres.html'), tres);
console.log('Listo: beta/uno.html, beta/dos.html y beta/tres.html');
