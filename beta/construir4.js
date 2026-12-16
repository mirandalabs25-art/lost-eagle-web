// Genera la Beta 4 (cuatro.html) y js/cinta4.js a partir de piezas exactas de la Beta 3.
// Uso (desde beta/): node construir4.js — no toca tres.html.
'use strict';
const fs = require('fs');
const path = require('path');
const DIR = __dirname;
const tres = fs.readFileSync(path.join(DIR, 'tres.html'), 'utf8');

function sacar(re, nombre) {
  const m = tres.match(re);
  if (!m) throw new Error('No se encontró en tres.html: ' + nombre);
  return m[0];
}

const H1 = 'We create the world’s best nature-based virtual reality experiences.';
const SUB = 'We capture extraordinary real places and transform them into immersive virtual reality experiences.';

const introCabeza = sacar(/<script>try\{if\(sessionStorage\.getItem\("le-intro3"\)[^\n]*<\/script>/, 'script de intro (head)').replace(/le-intro3/g, 'le-intro4');
const fuentesYCss = sacar(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">[\s\S]*?css\/beta\.css">/, 'fuentes y CSS');
const ld = [...tres.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
const orgM = ld.find((m) => { try { return JSON.parse(m[1])['@type'] === 'Organization'; } catch (e) { return false; } });
if (!orgM) throw new Error('No se encontró el JSON-LD Organization');
const orgObj = JSON.parse(orgM[1]);
orgObj.description = SUB;
const orgTag = '<script type="application/ld+json">' + JSON.stringify(orgObj) + '</script>';
const intro = sacar(/<!-- Intro \(Google Flow[\s\S]*?<\/script>/, 'intro');
const fallback = sacar(/<img class="hero__fallback"[^>]*>/, 'fallback de la cinta');
const hud = sacar(/<div class="hud" aria-live="off">[\s\S]*?<\/div>\s*<\/div>/, 'HUD');
const srList = sacar(/<ul class="sr-only"><li>Costa Rica<\/li>[\s\S]*?<\/ul>/, 'lista sr-only');
const footSocial = sacar(/<div class="foot__social">[\s\S]*?<\/div>/, 'redes del pie');
const galeriaDatos = sacar(/<script type="application\/json" id="galeria-datos">[\s\S]*?<\/script>/, 'datos de galería');

const NAV = [
  ['#lugares', 'Experiences'], ['#why', 'Why Lost Eagle'], ['#use-cases', 'Use Cases'],
  ['#process', 'How We Create'], ['#story', 'Our Story'], ['#contact', 'Work With Us'],
].map(([h, t]) => `<a href="${h}">${t}</a>`).join('\n    ');

const LUGARES = [
  ['claustral', 'claustral-canyon.webp', 2000, 1336, 'Light falling into Claustral Canyon', 'Claustral Canyon', 'Blue Mountains, Australia', 'Our first laser scan, funded on Kickstarter in 2013 and now exhibited at the Govetts Leap Visitor Centre.'],
  ['horseshoe', 'horseshoe-bend.webp', 2000, 1124, 'Horseshoe Bend seen from the air', 'Horseshoe Bend', 'Arizona, United States', 'The Colorado River’s great bend, captured from the air.'],
  ['new-hampshire', 'new-hampshire-rio.webp', 2000, 1126, 'A misty river in a New Hampshire forest', 'Getting Lost in Nature with Luke', 'New Hampshire, United States', 'Shortlisted by AIXR for VR Experience of the Year.'],
  ['flume', 'flume-gorge.webp', 1200, 800, 'Flume Gorge in winter', 'Flume Gorge in Winter', 'New Hampshire, United States', 'A narrow granite gorge in the White Mountains, under snow.'],
  ['machu-picchu', 'machu-picchu-templo-del-sol.webp', 2000, 1334, 'The Temple of the Sun at Machu Picchu', 'Machu Picchu', 'Cusco, Peru', 'Filmed without tourists in 2021, directed remotely from Boston.'],
  ['choquequirao', 'choquequirao.webp', 884, 590, 'Stone walls of Choquequirao', 'Choquequirao', 'Cusco, Peru', 'The hidden Machu Picchu, four days away on foot.'],
  ['pisac', 'pisac.webp', 900, 473, 'Inca terraces of Pisac', 'Pisac', 'Sacred Valley, Peru', 'Inca terraces above the Sacred Valley.'],
  ['amazon', 'amazonia.webp', 1320, 980, 'Flooded forest in the Peruvian Amazon', 'The Amazon', 'Peru', 'Flooded forest, seen from above the canopy.'],
].map(([id, img, w, h, alt, t, donde, txt]) => `<li class="lugar4">
          <img src="../assets/img/${img}" width="${w}" height="${h}" alt="${alt}" loading="lazy">
          <div class="lugar4__txt">
            <p class="lugar4__donde">${donde}</p>
            <h3>${t}</h3>
            <p>${txt}</p>
            <button type="button" class="trail" data-abrir="${id}"><span>View Experience</span></button>
          </div>
        </li>`).join('\n        ');

const USOS = [
  ['Tourism &amp; hospitality', 'Destination previews, guest experiences, lounges and visitor experiences.'],
  ['Events &amp; exhibitions', 'Immersive demos, installations, conferences and exhibitions.'],
  ['Museums &amp; education', 'Bring natural and hard-to-reach environments into museums, classrooms and learning spaces.'],
  ['Conservation &amp; nature', 'Immersive storytelling, education and audience engagement around real places.'],
  ['Brands &amp; organizations', 'Custom experiences built around an audience, campaign, location or business objective.'],
  ['XR &amp; technology partners', 'Content licensing, distribution and platform collaborations.'],
].map(([t, p]) => `<li><h3>${t}</h3><p>${p}</p></li>`).join('\n        ');

const OPCIONES = ['Licensing an experience', 'Custom experience', 'Events', 'Tourism &amp; Hospitality', 'Museums &amp; Education', 'Conservation', 'XR &amp; Technology', 'Other']
  .map((o) => `<option>${o}</option>`).join('');

const html = `<!DOCTYPE html>
<html lang="en" class="tipo-marca">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Lost Eagle | Nature-based virtual reality experiences</title>
<meta name="robots" content="noindex, nofollow">
${introCabeza}
<meta name="description" content="${SUB}">
<!-- REVISAR: canonical y og:url cuando esté el dominio final -->
<meta property="og:type" content="website">
<meta property="og:title" content="${H1}">
<meta property="og:description" content="${SUB}">
<meta property="og:image" content="media/portada/cascada-16x9.webp">
<link rel="icon" href="../assets/img/logo-pie.png">
${fuentesYCss}
<link rel="stylesheet" href="css/cuatro.css">
${orgTag}
</head>
<body>
<a class="skip" href="#contact">Skip to contact form</a>

<header class="top" id="top-bar">
  <a class="brand" href="#inicio"><img src="../assets/img/logo-blanco.png" width="103" height="34" alt="Lost Eagle"></a>
  <nav class="top__links" aria-label="Main">
    ${NAV}
  </nav>
  <a class="btn top__cta" href="#contact" data-cta="talk">Talk to Our Team</a>
  <button class="top__menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><span></span><span></span></button>
</header>
<nav class="menu" id="menu" aria-label="Menu">
  ${NAV}
  <a class="btn" href="#contact" data-cta="talk">Talk to Our Team</a>
</nav>
<button class="to-top" type="button" aria-label="Back to top"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>

${intro}

<!-- Portada: cascada real de Costa Rica (captura de Lost Eagle), vertical en celular -->
<div class="hero hero--flow hero--cascada" id="inicio">
  <div class="hc__media">
    <picture>
      <source media="(max-aspect-ratio: 3/5)" srcset="media/portada/cascada-9x16.webp">
      <img class="hc__poster" src="media/portada/cascada-16x9.webp" width="1600" height="900" alt="A waterfall in Costa Rica" fetchpriority="high">
    </picture>
    <video class="hc__video" muted loop playsinline preload="none" aria-hidden="true" data-src="media/costa-rica.mp4" data-src-movil="media/portada/cascada-9x16.mp4"></video>
  </div>
  <div class="hero__veil" aria-hidden="true"></div>
  <div class="hero__ui">
    <div class="hero__copy">
      <h1><span class="line"><span>We create the world’s best</span></span><span class="line line--green"><span>nature-based virtual reality experiences.</span></span></h1>
      <p class="hero__desc">${SUB}</p>
      <div class="hero__actions">
        <a class="btn" href="#contact" data-cta="talk">Talk to Our Team</a>
        <a class="trail trail--light" href="#lugares"><span>Explore Experiences</span></a>
      </div>
    </div>
    <div class="hero__foot">
      <p class="hero__lugar">Filmed in Costa Rica</p>
      <a class="hero__scroll" href="#what">Scroll</a>
    </div>
  </div>
</div>
<div class="hero-space" aria-hidden="true"></div>

<section class="what" id="what" aria-labelledby="what-title">
  <div class="wrap what__grid">
    <div class="what__text">
      <p class="label">What we create</p>
      <h2 id="what-title">Extraordinary real places. New perspectives.</h2>
      <p>Every Lost Eagle experience begins in a real place. We explore and capture extraordinary natural environments, then combine immersive technology and storytelling to bring them to life.</p>
    </div>
    <figure class="what__foto">
      <img src="../assets/img/perolniyoc.webp" width="900" height="548" alt="Perolniyoc waterfall in the Sacred Valley" loading="lazy">
      <figcaption>Perolniyoc · Sacred Valley, Peru</figcaption>
    </figure>
  </div>
</section>

<!-- Cinta de lugares: misma estructura de la Beta 3, fondo de curvas de nivel en vez del humo -->
<section class="cinta3 cinta4 hero--cinta" id="lugares" data-cinta aria-labelledby="lugares-title">
  ${fallback}
  <canvas id="gl" aria-hidden="true"></canvas>
  <div class="hero__veil" aria-hidden="true"></div>
  <div class="hero__ui">
    <div class="hero__head">
      <button type="button" class="placa" data-galeria aria-haspopup="dialog"><span class="placa__tabla">Real places</span><span class="placa__tabla">No CGI</span><span class="placa__ver">Watch</span></button>
      <h2 id="lugares-title">Experience real places differently.</h2>
      <p class="cinta4__sub">Explore a selection of real environments captured by the Lost Eagle team.</p>
    </div>
    ${hud}
  </div>
  ${srList}
</section>

<main class="content" id="main">
  <section class="lugares4" id="places" aria-labelledby="places-title">
    <div class="lugares4__media" aria-hidden="true">
      <div class="lugares4__pegado">
        <picture>
          <source media="(max-aspect-ratio: 3/5)" srcset="media/portada/cascada-9x16.webp">
          <img src="media/lugares/cascada-4x5.webp" width="720" height="900" alt="" loading="lazy">
        </picture>
        <video muted loop playsinline preload="none" data-src="media/lugares/cascada-4x5.mp4" data-src-movil="media/portada/cascada-9x16.mp4"></video>
      </div>
    </div>
    <div class="lugares4__cuerpo">
      <div class="lugares4__head">
        <p class="label">Experiences</p>
        <h2 id="places-title">Experience the world we thought we’d lost.</h2>
      </div>
      <ol class="lugares4__lista">
        ${LUGARES}
      </ol>
      <div class="lugares4__fin"><a class="btn btn--alt" href="#contact" data-cta="demo">Request a Demo</a></div>
    </div>
  </section>

  <section class="why" id="why" aria-labelledby="why-title">
    <div class="wrap">
      <h2 class="label" id="why-title">Why Lost Eagle</h2>
      <ul class="why__lista">
        <li><img src="../assets/img/canon-musgo.webp" width="1920" height="1080" alt="Moss-covered canyon walls" loading="lazy"><h3>Real places</h3><p>Every experience starts in a real environment captured in the field.</p></li>
        <li><img src="../assets/img/aguila-niebla.webp" width="1920" height="700" alt="An eagle flying over misty cliffs" loading="lazy"><h3>Sense of presence</h3><p>Depth, scale, movement and sound work together to create the feeling of being there.</p></li>
        <li><img src="../assets/img/camara-360.webp" width="1600" height="844" alt="" loading="lazy"><h3>Immersive technology</h3><p>Advanced capture and 3D technology help preserve what makes each place feel alive.</p></li>
      </ul>
    </div>
  </section>

  <section class="usos" id="use-cases" aria-labelledby="usos-title">
    <div class="wrap">
      <p class="label">Use cases</p>
      <h2 id="usos-title">Immersive experiences built for real-world use.</h2>
      <p class="usos__intro">Lost Eagle experiences can be licensed, integrated or custom-built for organizations that want to bring extraordinary real places to their audiences.</p>
      <ul class="usos__lista">
        ${USOS}
      </ul>
      <!-- REVISAR: texto del uso secundario (sin claims clínicos) -->
      <p class="usos__extra">Also: health &amp; wellbeing.</p>
    </div>
    <div class="oferta">
      <div class="wrap oferta__grid">
        <p class="label label--light">Ways to work with us</p>
        <ul class="oferta__lista">
          <li>License an experience</li>
          <li>Create a custom experience</li>
          <li>Partner with Lost Eagle</li>
        </ul>
        <!-- REVISAR: qué se licencia y qué es custom -->
        <a class="btn btn--claro" href="#contact" data-cta="talk">Talk to Our Team</a>
      </div>
    </div>
  </section>

  <section class="process" id="process" aria-labelledby="process-title">
    <div class="process__media" aria-hidden="true">
      <img class="is-on" src="../assets/img/equipo-claustral.webp" width="820" height="500" alt="" loading="lazy">
      <img src="../assets/img/equipo-captura.webp" width="900" height="708" alt="" loading="lazy">
      <img src="../assets/img/visor-mandos.webp" width="460" height="376" alt="" loading="lazy">
    </div>
    <div class="process__body">
      <p class="label">How we create</p>
      <h2 id="process-title">From real places to immersive experiences.</h2>
      <ol class="steps">
        <li class="step is-on" data-step="0"><span class="step__n">1</span><h3>Explore &amp; capture</h3><p>We travel to real locations and capture them in the field.</p></li>
        <li class="step" data-step="1"><span class="step__n">2</span><h3>Build the experience</h3><p>We transform real-world capture into immersive 3D environments.</p></li>
        <li class="step" data-step="2"><span class="step__n">3</span><h3>Deliver</h3><p>Experiences are adapted for the right immersive format and audience.</p></li>
      </ol>
      <div class="formatos">
        <p><strong>VR headset</strong> One person at a time.</p>
        <p><strong>HD screen with a controller</strong> Classrooms, conferences and groups.</p>
        <!-- REVISAR: dispositivos (validación del Word) -->
        <p class="formatos__nota">Platforms: Meta Quest and, where applicable, Apple Vision Pro.</p>
      </div>
      <a class="btn btn--alt" href="#contact" data-cta="demo">Request a Demo</a>
    </div>
  </section>

  <section class="story4" id="story" aria-labelledby="story-title">
    <img class="story4__img" src="../assets/img/machu-picchu-amplia.webp" width="2000" height="1054" alt="Machu Picchu under the clouds, from a Lost Eagle capture" loading="lazy">
    <div class="wrap story4__txt">
      <p class="label label--light">Our story</p>
      <h2 id="story-title">Experience. Care. Protect.</h2>
      <p>We believe experiencing a place can spark curiosity, wonder and a deeper connection with the natural world.</p>
      <p class="story4__lema">Experience the planet. Protect what matters.</p>
    </div>
  </section>

  <section class="prueba" id="proof" aria-labelledby="proof-title">
    <div class="wrap prueba__grid">
      <!-- REVISAR: año de inicio (2013 Kickstarter de Claustral o 2014) -->
      <h2 id="proof-title">More than a decade evolving alongside immersive technology.</h2>
      <figure class="prueba__cita">
        <blockquote><p>“I’m not exaggerating when I say it felt like I was really there.”</p></blockquote>
        <!-- REVISAR: atribución del testimonio -->
        <figcaption data-falta>[Attribution to confirm]</figcaption>
      </figure>
    </div>
    <div class="wrap cierre">
      <h2>Bring an extraordinary place to your audience.</h2>
      <div class="cierre__acciones">
        <a class="btn" href="#contact" data-cta="talk">Talk to Our Team</a>
        <a class="btn btn--alt" href="#contact" data-cta="demo">Request a Demo</a>
      </div>
    </div>
  </section>

  <section class="contact" id="contact" aria-labelledby="contact-title">
    <img class="contact__bg" src="../assets/img/new-hampshire-rio.webp" alt="" loading="lazy">
    <div class="wrap contact__grid">
      <div class="contact__intro">
        <p class="label label--light">Work with us</p>
        <h2 id="contact-title">Let’s create an immersive experience together.</h2>
        <p>Tell us about your organization and what you would like to create.</p>
        <!-- REVISAR: correo comercial -->
        <p class="contact__mail">Prefer email? <a href="mailto:" data-falta>[commercial email]</a></p>
      </div>
      <form class="form" id="form" novalidate>
        <div class="field"><label for="f-name">Name</label><input id="f-name" name="name" type="text" autocomplete="name" required></div>
        <div class="field"><label for="f-org">Company / Organization</label><input id="f-org" name="organization" type="text" autocomplete="organization"></div>
        <div class="field"><label for="f-email">Work email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="f-country">Country</label><input id="f-country" name="country" type="text" autocomplete="country-name"></div>
        <div class="field field--wide"><label for="f-topic">I’m interested in</label><select id="f-topic" name="interest"><option value="">Choose one</option>${OPCIONES}</select></div>
        <div class="field field--wide"><label for="f-msg">Tell us about your project</label><textarea id="f-msg" name="message" rows="5" required></textarea></div>
        <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <input type="hidden" name="cta">
        <div class="form__end">
          <button class="btn" type="submit">Talk to Our Team</button>
          <p class="form__status" role="status" aria-live="polite"></p>
        </div>
      </form>
    </div>
  </section>
</main>

<footer class="foot">
  <div class="wrap foot__row">
    <img class="foot__logo" src="../assets/img/logo-blanco.png" width="205" height="68" alt="Lost Eagle" loading="lazy">
    <p class="foot__desc">${SUB}</p>
    ${footSocial}
    <p class="foot__meta">Lost Eagle Studios LLC<br>Boston, Massachusetts<br><!-- REVISAR: correo y teléfono comerciales --><span data-falta>[commercial email]</span><br><span data-falta>[phone]</span><br><a class="credito" href="https://wa.me/51955772244" rel="noopener" target="_blank">Website by Yachai</a></p>
  </div>
</footer>

<script src="../assets/vendor/lenis.min.js" defer></script>
<script src="js/cuatro.js" defer></script>
<script src="js/ui.js" defer></script>
<script type="module" src="js/portada4.js" async></script>
<script type="module" src="js/cinta4.js"></script>
<script type="module" src="js/galeria.js"></script>
${galeriaDatos}
</body>
</html>
`;
fs.writeFileSync(path.join(DIR, 'cuatro.html'), html);

// cinta4.js = cinta.js + 3 arreglos para celular (alto del lienzo, puntero y flechas fuera de la parte alta)
let cinta = fs.readFileSync(path.join(DIR, 'js', 'cinta.js'), 'utf8');
const cambios = [
  ['vw = hero.clientWidth; vh = innerHeight;', 'vw = hero.clientWidth; vh = LIGERA ? hero.clientHeight : innerHeight;'],
  ['pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);', '{ const r = canvas.getBoundingClientRect(); pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); }'],
  ['if (scrollY > innerHeight * 0.5) return;', '{ const r = hero.getBoundingClientRect(); if (r.bottom < innerHeight * 0.3 || r.top > innerHeight * 0.7) return; }'],
];
for (const [a, b] of cambios) {
  const n = cinta.split(a).length - 1;
  if (n !== 1) throw new Error('cinta.js: se esperaba 1 coincidencia y hay ' + n + ': ' + a);
  cinta = cinta.replace(a, () => b);
}
fs.writeFileSync(path.join(DIR, 'js', 'cinta4.js'), '// GENERADO por construir4.js desde cinta.js: no editar a mano.\n' + cinta);
console.log('OK: cuatro.html (' + html.length + ' car.) y js/cinta4.js');

// ===================== Beta 4.2 (Rodrigo 16/12) =====================
// cuatro2.html = Beta 4 (portada con la cascada) + el planeta que gira de la Beta 3 en #places + cinta con el título más chico.
// No toca cuatro.html (4.1). Genera también js/globo42.js (desde globo3.js) y js/cinta42.js (desde cinta4).
function cambiar(txt, a, b, nombre) {
  const n = txt.split(a).length - 1;
  if (n !== 1) throw new Error('4.2 · ' + nombre + ': se esperaba 1 coincidencia y hay ' + n);
  return txt.replace(a, () => b);
}
function tramo(txt, desde, hasta, b, nombre) {
  const i = txt.indexOf(desde), j = txt.indexOf(hasta, i);
  if (i < 0 || j < 0 || txt.indexOf(desde, i + 1) >= 0) throw new Error('4.2 · no se encontró el tramo: ' + nombre);
  return txt.slice(0, i) + b + txt.slice(j);
}
const IDS = ['claustral', 'horseshoe', 'new-hampshire', 'flume', 'machu-picchu', 'choquequirao', 'pisac', 'amazon'];
let globo = sacar(/<section class="globe" id="places"[\s\S]*?<\/section>/, 'globo de lugares');
let k = 0;
globo = globo.replace(/<\/p><\/div><\/div><\/li>/g, () => `</p><button type="button" class="trail" data-abrir="${IDS[k++]}"><span>View Experience</span></button></div></div></li>`);
if (k !== 8) throw new Error('4.2 · se esperaban 8 lugares en el globo y hay ' + k);
globo = cambiar(globo, '<p class="label label--light">Places</p>', '<p class="label label--light">Experiences</p>', 'rótulo del globo');
globo = cambiar(globo, 'Experience the world we thought we\'d lost.', 'Experience the world we thought we’d lost.', 'título del globo');
globo = cambiar(globo, '</ol>', '</ol>\n      <div class="lugares4__fin"><a class="btn btn--alt" href="#contact" data-cta="demo">Request a Demo</a></div>', 'cierre del globo');

let h2 = html.split('le-intro4').join('le-intro42');
h2 = cambiar(h2, '<link rel="stylesheet" href="css/cuatro.css">', '<link rel="stylesheet" href="css/cuatro.css">\n<link rel="stylesheet" href="css/cuatro2.css">', 'css 4.2');
h2 = tramo(h2, '<section class="lugares4"', '<section class="why"', `<!-- Globo 3D de la Beta 3: gira hasta cada lugar mientras pasan sus tarjetas -->
  ${globo}

  `, 'lugares → globo');
h2 = cambiar(h2, '<script src="../assets/vendor/lenis.min.js" defer></script>', '<script src="../assets/vendor/gsap.min.js" defer></script>\n<script src="../assets/vendor/lenis.min.js" defer></script>', 'gsap');
h2 = cambiar(h2, '<script type="module" src="js/portada4.js" async></script>', '<script type="module" src="js/portada4.js" async></script>\n<script type="module" src="js/globo42.js"></script>', 'globo42');
h2 = cambiar(h2, '<script type="module" src="js/cinta4.js"></script>', '<script type="module" src="js/cinta42.js"></script>', 'cinta42');
fs.writeFileSync(path.join(DIR, 'cuatro2.html'), h2);

// Cinta: las tarjetas bajan un poco para que el título no quede pegado encima.
const c42 = cambiar(cinta, 'cy = vh * (M ? 0.5 : 0.515);', 'cy = vh * (M ? 0.55 : 0.6);', 'altura de la cinta');
fs.writeFileSync(path.join(DIR, 'js', 'cinta42.js'), '// GENERADO por construir4.js (Beta 4.2) desde cinta.js: no editar a mano.\n' + c42);
// Globo: el planeta se prepara mucho antes de llegar, para que ya esté girando al entrar a Experiences.
let g42 = fs.readFileSync(path.join(DIR, 'js', 'globo3.js'), 'utf8');
g42 = cambiar(g42, "{ rootMargin: '250px 0px' }", "{ rootMargin: '200% 0px' }", 'precarga del globo');
g42 = cambiar(g42, "const P = crearPlaneta(", "THREE.DefaultLoadingManager.onLoad = () => seccion.classList.add('globe--cargado');\n  const P = crearPlaneta(", 'aviso de carga');
fs.writeFileSync(path.join(DIR, 'js', 'globo42.js'), '// GENERADO por construir4.js (Beta 4.2) desde globo3.js: no editar a mano.\n' + g42);
console.log('OK: cuatro2.html (' + h2.length + ' car.), js/globo42.js y js/cinta42.js');
