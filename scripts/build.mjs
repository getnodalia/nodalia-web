import { mkdir, rm, writeFile, copyFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apps, brand, site, repoUrl } from './data.mjs';
import { DEFAULT_LOCALE, locales, localeInfo, localeCodes, localePath, localize, dictionaries, clientKeys } from './i18n.mjs';
import { loadReleases } from './releases.mjs';
import { choose, combine, detail, kind, megabytes, releasesUrl } from '../assets/app-download.js';
import { scrollStory } from './scroll-story.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// One site: the portal at getnodalia.com and every product under getnodalia.com/<id>/.
const sites = ['portal', ...apps.map((app) => app.id), 'aprender', 'sistema', 'oficina', 'creatividad', 'ingenieria', 'empresa', 'dia-a-dia'];
// Tutorial videos (assets/tutorials/<id>.mp4 and .jpg), served at getnodalia.com/tutoriales/.
const tutorials = JSON.parse(await readFile(path.join(root, 'data', 'tutorials.json'), 'utf8'));
const out = path.join(root, 'dist', 'portal');
// Products that used to live on their own subdomain. Their old Pages projects now only redirect here.
const legacySubdomains = ['vortia', 'vinilo', 'lienzo', 'nodalix'];

// Unique CSS URL per release prevents cached styles from breaking newer HTML layouts.
const cssSource = await readFile(path.join(root, 'assets', 'styles.css'));
const cssHash = createHash('sha256').update(cssSource).digest('hex').slice(0, 12);
const cssFileName = `styles.${cssHash}.css`;
// Los SVG de marca y motion.js mantienen su nombre; el parámetro de versión evita que la caché sirva una versión anterior.
const assetVersion = async (name) => createHash('sha256').update(await readFile(path.join(root, 'assets', name))).digest('hex').slice(0, 10);
const wordmarkSrc = `/nodalia-wordmark.svg?v=${await assetVersion('nodalia-wordmark.svg')}`;
const wordmarkLightSrc = `/nodalia-wordmark-black.svg?v=${await assetVersion('nodalia-wordmark-black.svg')}`;
const brandImg = (w, h, lazy = false) => `<img class="logo-on-dark" src="${wordmarkSrc}" alt="Nodalia" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ''}/><img class="logo-on-light" src="${wordmarkLightSrc}" alt="" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ''}/>`;
const faviconSrc = `/favicon.svg?v=${await assetVersion('favicon.svg')}`;
const i18nSrc = `/i18n.js?v=${await assetVersion('i18n.js')}`;
// Idioma de la página que se está generando. La plantilla se escribe en español; localize() traduce el resultado.
let locale = DEFAULT_LOCALE;
// Traducciones que necesitan los scripts del navegador de la página en curso (null en español).
let clientStrings = null;
const missing = {};
const motionSrc = `/motion.js?v=${await assetVersion('motion.js')}`;
const themeSrc = `/theme.js?v=${await assetVersion('theme.js')}`;
const storySrc = `/scroll-story.js?v=${await assetVersion('scroll-story.js')}`;
const vortiaDownloadSrc = `/vortia-download.js?v=${await assetVersion('vortia-download.js')}`;
const appDownloadSrc = `/app-download.js?v=${await assetVersion('app-download.js')}`;
// Las versiones publicadas en GitHub en el momento de generar: la página ya sale con ellas.
const releaseRepos = [...new Set([...site.releases.map(([, repo]) => repo), ...apps.map((app) => app.repoName), ...site.upcoming.apps.map(([, , , repo]) => repo).filter(Boolean)])];
const { releases, live } = await loadReleases(releaseRepos);
console.log(`· versiones: ${releaseRepos.map((repo) => `${repo} ${releases[repo]?.tag_name || '—'}${live.includes(repo) ? '' : ' (guardada)'}`).join(', ')}`);

const builtAt = new Date().toISOString();
const e = (s) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const safeUrl = (s) => {
  const u = new URL(s);
  if (!['https:', 'mailto:'].includes(u.protocol)) throw new Error(`URL no permitida: ${s}`);
  return e(u.href);
};
const svg = (body, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const icon = {
  arrow: svg('<path d="M7 17 17 7M8 7h9v9"/>'),
  play: svg('<path d="M8 5.5v13l10.5-6.5z"/>'),
  down: svg('<path d="M12 4v13M6 12l6 6 6-6M5 21h14"/>'),
  chevron: svg('<path d="m9 6 6 6-6 6"/>'),
  code: svg('<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>'),
  desktop: svg('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
  check: svg('<path d="M12 3 4.5 6v5.5c0 4.5 3.1 8.3 7.5 9.5 4.4-1.2 7.5-5 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.2 10"/>'),
  alert: svg('<path d="M12 4 2.8 19.5h18.4zM12 10v4.5M12 17.2v.1"/>'),
  tick: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  instagram: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".6"/>'),
  x: '<svg class="i i-fill" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>'),
  github: '<svg class="i i-fill" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
};
const A = (url, text, className = '', external = false) => `<a href="${safeUrl(url)}" class="${e(className)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${text}</a>`;
// A tile's icon and the icon of its product page share a view-transition name, so the browser
// can carry one into the other on navigation (cross-document view transitions).
const morphing = new Set(['tile-icon', 'product-icon']);
const iconImg = (app, cls = 'app-icon', size = 80) => `<img class="${e(cls)}" src="${safeUrl(app.icon)}" alt="Icono de ${e(app.name)}" width="${size}" height="${size}" loading="lazy" decoding="async"${morphing.has(cls) ? ` style="view-transition-name:vt-${e(app.id)}"` : ''} />`;
const chips = (app) => `<ul class="chips" aria-label="Tecnología">${app.technology.split(' · ').map((t) => `<li class="chip">${e(t)}</li>`).join('')}</ul>`;
const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;
// Iconos de las apps en camino: se sirven desde la portada porque no todas tienen repositorio.
const upcomingIcons = site.upcoming.apps.map(([, key]) => `${key}.png`);
const fontFiles = ['sora-latin-wght.woff2', 'inter-latin-wght.woff2'];
// Activa las animaciones solo con JavaScript y sin reduced-motion; si motion.js no carga, el contenido vuelve a mostrarse.
const motionBoot = `<script>(function(d){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('js');setTimeout(function(){if(!window.__nodaliaMotion)d.classList.remove('js')},2500)})(document.documentElement)</script>`;
const identitySrc = `/identity.js?v=${await assetVersion('identity.js')}`;
const gallerySrc = `/gallery.js?v=${await assetVersion('gallery.js')}`;
const tutorialSrc = `/tutorial.js?v=${await assetVersion('tutorial.js')}`;
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const tutorialFile = (id, ext) => safeUrl(`${brand.portal}/tutoriales/${id}.${ext}`);
// The video, then its steps: each step jumps the video to the moment it shows (tutorial.js).
const tutorialLayout = (app) => {
  const t = tutorials[app.id];
  return `<div class="tutorial-layout" data-tutorial><figure class="tutorial-player"><video controls preload="none" playsinline poster="${tutorialFile(app.id, 'jpg')}" width="${t.width}" height="${t.height}" aria-label="Tutorial de ${e(app.name)}"><source src="${tutorialFile(app.id, 'mp4')}" type="video/mp4"/></video><figcaption><span>Vídeo en español con subtítulos integrados</span><span class="tutorial-length">${clock(t.seconds)}</span></figcaption></figure>
    <ol class="tutorial-steps" aria-label="Pasos del vídeo">${t.steps.map(([at, text]) => `<li><button type="button" data-seek="${at}"><span class="tutorial-time">${clock(at)}</span><span>${e(text)}</span></button></li>`).join('')}</ol></div>`;
};
// Next to the hero's download stack, GitHub and Aprender stack the same way, so the four buttons read as two columns.
const learnAction = (app, stacked) => {
  const github = A(app.repo, `${icon.github}Código en GitHub`, 'btn btn-secondary', true);
  if (!tutorials[app.id]) return github;
  const learn = `<a href="#aprender" class="btn btn-secondary${stacked ? ' btn-all-versions' : ''}">${icon.play}Aprender</a>`;
  return stacked ? `<div class="download-stack">${github}${learn}</div>` : `${github}${learn}`;
};
const tutorialBlock = (app) => (tutorials[app.id] ? `<section class="section tutorial-section" id="aprender"><div class="container"><div class="section-head"><h2 data-reveal>Aprende a usar ${e(app.name)}.</h2><p data-reveal>Un recorrido por la aplicación real, paso a paso. Pulsa un paso para ir a ese momento del vídeo.</p></div>${tutorialLayout(app)}</div><script type="module" src="${tutorialSrc}"></script></section>` : '');

// Firmas visuales: un elemento propio por producto en la cabecera. Todas son legibles sin JavaScript.
// Vortia: flujo potencial alrededor de un cilindro. Las líneas de corriente se calculan aquí; identity.js añade trazadores y sonda.
const FLOW = { w: 600, h: 420, cx: 270, cy: 210, s: 70 };
function flowStreamlines() {
  const { w, cx, cy, s } = FLOW;
  const levels = [0.22, 0.55, 0.95, 1.4, 1.85, 2.3, 2.75];
  const yFor = (x, psi) => {
    let lo = Math.abs(x) < 1 ? Math.sqrt(1 - x * x) : 0;
    let hi = psi + 2;
    for (let i = 0; i < 40; i += 1) {
      const y = (lo + hi) / 2;
      if (y * (1 - 1 / (x * x + y * y)) < psi) lo = y; else hi = y;
    }
    return (lo + hi) / 2;
  };
  const paths = [];
  for (const psi of levels) for (const sign of [1, -1]) {
    let d = '';
    for (let px = -10; px <= w + 10; px += 10) {
      const y = yFor((px - cx) / s, psi);
      d += `${d ? 'L' : 'M'}${px} ${(cy - sign * y * s).toFixed(1)}`;
    }
    paths.push(`<path d="${d}"/>`);
  }
  paths.push(`<path d="M-10 ${cy}H${cx - s}M${cx + s} ${cy}H${w + 10}"/>`);
  return paths.join('');
}
const signatureFlow = () => `<div class="sig sig-flow" data-identity="flow" data-flow="${e(JSON.stringify(FLOW))}">
  <div class="flow-stage"><svg viewBox="0 0 ${FLOW.w} ${FLOW.h}" role="img" aria-label="Líneas de corriente del flujo potencial alrededor de un cilindro"><g class="flow-lines">${flowStreamlines()}</g><circle class="flow-body" cx="${FLOW.cx}" cy="${FLOW.cy}" r="${FLOW.s}"/><path class="flow-axis" d="M${FLOW.cx - 9} ${FLOW.cy}h18M${FLOW.cx} ${FLOW.cy - 9}v18"/></svg><canvas aria-hidden="true"></canvas><span class="flow-probe" aria-hidden="true"></span></div>
  <div class="flow-hud"><dl class="flow-read"><div><dt>x/D</dt><dd data-probe="x">0,00</dd></div><div><dt>y/D</dt><dd data-probe="y">0,57</dd></div><div><dt>|U|/U∞</dt><dd data-probe="u">1,76</dd></div><div><dt>Cp</dt><dd data-probe="cp">−2,08</dd></div></dl><div class="flow-legend" aria-hidden="true"><span>0</span><i></i><span>2</span><b>|U|/U∞</b></div></div>
  <p class="sig-note">Flujo potencial alrededor de un cilindro, solución analítica. Mueve el cursor para sondear. Es una ilustración, no un resultado de Vortia.</p></div>`;
const signatureBoot = (app) => {
  const lines = [...app.specs.slice(0, 2).map(([k, v]) => [k, v]), ...app.components.map(([name]) => [name, ''])];
  return `<div class="sig sig-boot"><div class="boot-bar" aria-hidden="true"><span>tty1</span><span>nodalix</span></div><ol class="boot-log" aria-label="Componentes de Nodalix OS">${lines.map(([a, b], i) => `<li style="--n:${i}"><span class="boot-ok" aria-hidden="true">[  OK  ]</span><span><strong>${e(a)}</strong>${b ? ` ${e(b)}` : ''}</span></li>`).join('')}</ol><p class="boot-login" style="--n:${lines.length + 1}" aria-hidden="true">nodalix login: <span class="caret"></span></p><p class="sig-note">Ilustración con los componentes reales del sistema. Las capturas reales están en la sección Capturas.</p></div>`;
};
const record = `<div class="record" aria-hidden="true"><div class="record-label"><svg viewBox="0 0 100 100"><defs><path id="record-ring" d="M50 50m-37 0a37 37 0 1 1 74 0a37 37 0 1 1-74 0"/></defs><text><textPath href="#record-ring">VINILO · 33⅓ RPM · LADO A · VINILO · 33⅓ RPM · LADO B ·</textPath></text></svg></div></div>`;
// Brújula: a compass rose behind the screenshot; the needle settles slowly on north.
const compass = `<div class="compass" aria-hidden="true"><span class="compass-n">N</span><i class="compass-needle"></i></div>`;
// Pluma: a Bézier curve with its anchors and handles, as the pen tool leaves it.
const bezier = `<svg class="bezier" viewBox="0 0 240 140" aria-hidden="true"><path class="bezier-handle" d="M20 110L70 18M170 122L220 30"/><path class="bezier-path" d="M20 110C70 18 170 122 220 30"/><circle class="bezier-knob" cx="70" cy="18" r="4"/><circle class="bezier-knob" cx="170" cy="122" r="4"/><rect class="bezier-anchor" x="15" y="105" width="10" height="10"/><rect class="bezier-anchor" x="215" y="25" width="10" height="10"/></svg>`;
// Letra: a line being typed, with the caret blinking after it.
const typed = `<p class="typed" aria-hidden="true"><span class="typed-text">Querida Lucía,</span><i class="typed-caret"></i></p>`;
// Celdas: a selected cell with its fill handle, and the formula it holds.
const cellPick = `<span class="cell-pick" aria-hidden="true"></span><p class="formula-chip" aria-hidden="true"><b>fx</b><span>=SUMA(C5:F5)</span></p>`;
// Lámina: the slide counter and the Present button.
// Pulso: an eased value curve between two keyframes, as the graph editor draws it.
const easeCurve = `<span class="ease" aria-hidden="true"><svg viewBox="0 0 120 60"><path class="ease-path" d="M10 50 C 55 50, 65 10, 110 10"/></svg><i class="ease-key ease-key-a"></i><i class="ease-key ease-key-b"></i></span>`;
// Papel: a signature field with its stroke, and the badge that says it is valid.
const signed = `<p class="signed-chip" aria-hidden="true"><svg class="signed-stroke" viewBox="0 0 120 40"><path d="M4 30c10-22 18-26 20-14s-4 18 2 10 12-22 18-16-2 18 6 12 10-14 16-10 4 10 12 6 14-8 20-6"/></svg><span class="signed-badge"><i></i>Firma válida</span></p>`;
// Hito: a milestone and the progress of the tasks that lead to it, filling up.
const milestone = `<p class="milestone-chip" aria-hidden="true"><i class="milestone-mark"></i><span class="milestone-name">Lanzamiento 1.0</span><span class="milestone-bar"><b></b></span><span class="milestone-pct">75 %</span></p>`;
// Luz: a histogram and the exposure slider of the develop module, settling on its value.
const histogram = `<p class="histo-chip" aria-hidden="true"><svg class="histo" viewBox="0 0 120 48"><path class="histo-fill" d="M2 46C14 46 18 30 28 26S44 14 54 8 70 16 80 24 98 36 118 46Z"/><path class="histo-line" d="M2 46C14 46 18 30 28 26S44 14 54 8 70 16 80 24 98 36 118 46"/></svg><span class="histo-slider"><span>Exposición</span><span class="histo-track"><i></i></span><b>+0,35</b></span></p>`;
// Buzón: the inbox and its unread count, which ticks up as a message arrives.
const inbox = `<p class="inbox-chip" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 13h5l1.5 2.5h5L16 13h5"/><path d="M5.5 5h13L21 13v5.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V13z"/></svg><span>Bandeja de entrada</span><span class="inbox-count"><b>4</b><b>5</b></span></p>`;
const present = `<p class="present-chip" aria-hidden="true"><span class="present-count">1 / 8</span><span class="present-btn"><i></i>Presentar</span></p>`;
// Torno: the X, Y and Z axes of a 3D view, the orientation triad of a CAD viewport.
const triad = `<span class="triad" aria-hidden="true"><i class="triad-axis triad-x"><b>X</b></i><i class="triad-axis triad-y"><b>Y</b></i><i class="triad-axis triad-z"><b>Z</b></i></span>`;
// Toma: a timeline playhead with the timecode it stands on.
const playhead = `<span class="playhead" aria-hidden="true"><span class="playhead-time">00:00:04:06</span></span>`;
// Ánima: a ball drawn over three frames, the earlier ones showing as onion skin.
const onion = `<span class="onion" aria-hidden="true"><i></i><i></i><i></i></span>`;
// Trama: a collaborator's cursor with their name tag.
const peerCursor = `<span class="peer-cursor" aria-hidden="true"><svg viewBox="0 0 22 22"><path d="M3 2l15 8-6.5 1.6L8.8 18z"/></svg><b>Ada</b></span>`;
// Ágora: someone typing, in a speech bubble with the lock of end-to-end encryption.
// Pliego: two text frames threaded together, the out port of one feeding the in port of the next.
const textThread = `<span class="text-thread" aria-hidden="true"><i class="thread-frame thread-a"><b class="thread-port thread-out"></b></i><svg class="thread-line" viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M4 4C40 4 60 56 96 56"/></svg><i class="thread-frame thread-b"><b class="thread-port thread-in"></b></i></span>`;
const typing = `<span class="typing" aria-hidden="true"><svg class="typing-lock" viewBox="0 0 16 16"><path d="M5 7V5a3 3 0 0 1 6 0v2h1v7H4V7zm1.5 0h3V5a1.5 1.5 0 0 0-3 0z"/></svg><i></i><i></i><i></i></span>`;
// Forja: a drafting crosshair with a pickbox, the cursor of a CAD canvas.
const crosshair = `<span class="crosshair" aria-hidden="true"><i class="crosshair-h"></i><i class="crosshair-v"></i><i class="crosshair-box"></i></span>`;
const selection = `<span class="ants" aria-hidden="true"></span>${Array.from({ length: 8 }, (_, i) => `<i class="handle handle-${i}" aria-hidden="true"></i>`).join('')}<span class="sel-size" aria-hidden="true"></span>`;
const faqSchema = (items) => ({'@type':'FAQPage',mainEntity:items.map(([q, a]) => ({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))});
const faqBlock = (items) => `<section class="section faq-section" id="faq"><div class="container faq-layout">
  <div data-reveal="left"><h2>Preguntas frecuentes</h2><p>¿No encuentras tu duda? Escribe a ${A(`mailto:${brand.email}`, e(brand.email), 'text-link')}</p></div>
  <div class="faq">${items.map(([q, a]) => `<details class="faq-item" data-reveal><summary>${e(q)}<span class="faq-mark" aria-hidden="true"></span></summary><p>${e(a)}</p></details>`).join('')}</div>
</div></section>`;
const table = (head, rows) => `<div class="table-wrap" data-reveal><table class="table"><thead><tr>${head.map((h) => `<th scope="col">${e(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell, i) => (i === 0 ? `<th scope="row">${e(cell)}</th>` : `<td>${e(cell)}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const specCard = (app) => `<div class="spec-card" data-reveal="left"><div class="spec-card-head">${iconImg(app, 'spec-icon', 60)}<div><strong>${e(app.name)}</strong><span>${e(app.category)}</span></div></div><dl class="spec-list">${app.specs.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl></div>`;
const order = ['nodalix', 'brujula', 'vinilo', 'vortia', 'lienzo', 'forja', 'torno', 'pluma', 'luz', 'toma', 'anima', 'trama', 'pliego', 'pulso', 'agora', 'letra', 'celdas', 'lamina', 'papel', 'buzon', 'hito', 'codigo', 'orbe', 'circuito', 'abaco'];
const byId = Object.fromEntries(apps.map((app) => [app.id, app]));
const ordered = order.map((id) => byId[id]);
// The tint each product uses on the portal (tabs, stacked cards), the same values as .product-card--<id>.
const cardRgb = { nodalix: '143,184,255', brujula: '95,217,161', vinilo: '185,168,255', vortia: '90,169,255', lienzo: '242,163,184', forja: '232,166,111', pluma: '255,154,87', letra: '108,182,236', celdas: '79,207,125', lamina: '238,125,157', torno: '227,182,90', toma: '234,111,198', anima: '175,173,241', trama: '199,165,242', agora: '92,194,191', pliego: '127,136,242', pulso: '158,219,101', papel: '172,180,193', luz: '255,178,61', buzon: '240,122,110', hito: '108,195,90', codigo: '43,202,169', orbe: '229,170,36', circuito: '222,173,35', abaco: '233,157,192' };

const globe = svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.9 5.8 3.9 9s-1.3 6.2-3.9 9c-2.6-2.8-3.9-5.8-3.9-9S9.4 5.8 12 3z"/>');
const langSelect = (base) => `<details class="lang"><summary aria-label="Idioma">${globe}<span>${localeInfo(locale).short}</span></summary><ul>${locales.map(({ code, name }) => `<li><a href="${safeUrl(base + localePath(code).slice(1))}" hreflang="${localeInfo(code).tag}" lang="${localeInfo(code).tag}" data-lang="${code}"${code === locale ? ' aria-current="true"' : ''}>${name}</a></li>`).join('')}</ul></details>`;
// Antes de pintar: guarda el idioma elegido (?hl=) y, solo en la portada en español y sin elección previa, lleva al idioma del navegador.
const langBoot = () => `<script>(function(){try{var s=${JSON.stringify(localeCodes)},l=location,q=new URLSearchParams(l.search),h=q.get('hl'),k='nodalia-lang';function m(n){n=String(n||'').toLowerCase().replace('_','-');if(s.indexOf(n)!==-1)return n;var b=n.split('-')[0];if(b==='pt')return 'pt-br';if(b==='zh')return /hant|tw|hk|mo/.test(n)?'zh-hant':'zh-hans';if(b==='no'||b==='nn')return 'nb';if(b==='iw')return 'he';if(b==='in')return 'id';return s.indexOf(b)!==-1?b:null}if(h&&m(h)){localStorage.setItem(k,m(h));q.delete('hl');var r=q.toString();history.replaceState(null,'',l.pathname+(r?'?'+r:'')+l.hash)}var p=m(localStorage.getItem(k));if(!p&&!/bot|crawl|spider|slurp|lighthouse|preview/i.test(navigator.userAgent)){(navigator.languages||[navigator.language]).some(function(n){p=m(n);return !!p})}if(${JSON.stringify(locale)}==='es'&&p&&p!=='es'&&l.pathname==='/')l.replace('/'+p+'/'+l.search+l.hash)}catch(e){}})()</script>`;
// Tema: sigue al sistema hasta que se elige uno; la elección se guarda y se aplica antes de pintar.
const themeBoot = `<script>(function(){try{var t=localStorage.getItem('nodalia-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}})()</script>`;
const themeToggle = () => `<button type="button" class="theme-toggle" data-theme-toggle aria-label="Cambiar el tema" title="Cambiar el tema"><svg class="i theme-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/></svg><svg class="i theme-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg></button>`;
// Families of products: each has its own page (getnodalia.com/<id>/) that gathers its apps, what they
// share and the Launcher. Home lists them as islands; the top bar and the menu link to them.
const suiteList = [
  { id: 'sistema', label: 'Sistema', blurb: 'Un sistema operativo y un navegador pensados juntos.', trait: 'Los dos nacen del mismo diseño: se actualizan, se ven y se manejan igual.', ids: ['nodalix', 'brujula'] },
  { id: 'oficina', label: 'Oficina', blurb: 'Escribe, calcula, presenta y firma tus documentos.', trait: 'Mismo inicio, mismas preferencias y mismos atajos en las cuatro, y abren los formatos de siempre.', ids: ['letra', 'celdas', 'lamina', 'papel'] },
  { id: 'creatividad', label: 'Creatividad', blurb: 'Imagen, vector, fotografía, vídeo, animación, interfaces, maquetación, movimiento y juegos.', trait: 'Una barra superior con selector de espacio de trabajo, el mismo inicio y los mismos diálogos: aprender una es aprender todas.', ids: ['lienzo', 'pluma', 'luz', 'toma', 'anima', 'trama', 'pliego', 'pulso', 'orbe'] },
  { id: 'ingenieria', label: 'Ingeniería', blurb: 'Modela piezas, dibuja planos, simula fluidos, diseña circuitos, calcula y programa.', trait: 'Lienzo de trabajo a pantalla completa, menús y paneles compartidos, y motores propios escritos en Rust.', ids: ['torno', 'vortia', 'forja', 'circuito', 'abaco', 'codigo'] },
  { id: 'empresa', label: 'Empresa', blurb: 'Habla con tu equipo y lleva el trabajo hasta el final, en tu propio servidor.', trait: 'Se instalan en tu servidor, cifran los mensajes de extremo a extremo y se conectan entre sí.', ids: ['agora', 'hito'] },
  { id: 'dia-a-dia', label: 'Día a día', blurb: 'Escucha música y lee el correo.', trait: 'Aplicaciones de escritorio nativas para lo que haces cada día, con el mismo diseño que el resto.', ids: ['vinilo', 'buzon'] },
];
const suiteById = Object.fromEntries(suiteList.map((suite) => [suite.id, suite]));
const suiteUrl = (suite) => `${brand.portal}/${suite.id}/`;
const menuLink = (url, label, extra = '') => `<a href="${safeUrl(url)}"${extra}>${e(label)}</a>`;
const nav = (active = '', base = brand.portal + '/') => {
  const suiteLinks = suiteList.filter((suite) => suite.id !== 'sistema' && suite.id !== 'dia-a-dia');
  return `<header class="topbar"><div class="container topbar-inner">
  ${A(brand.portal, brandImg(118, 30), 'brand')}
  <nav class="nav" aria-label="Navegación principal">
    ${A(`${brand.portal}/#aplicaciones`, 'Productos', 'optional')}
    ${suiteLinks.map((suite) => A(suiteUrl(suite), suite.label, active === suite.id ? 'optional is-current' : 'optional')).join('\n    ')}
    ${A(`${brand.portal}/aprender/`, 'Aprender', active === 'aprender' ? '' : 'optional')}
    ${A(brand.github, `${icon.github}GitHub`, 'outline', true)}
  </nav>
  <div class="topbar-tools">${themeToggle()}${langSelect(base)}
    <details class="menu"><summary aria-label="Menú"><svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary>
      <div class="menu-panel" role="navigation" aria-label="Menú">
        <p class="menu-title">Familias</p>
        ${suiteList.map((suite) => `<a class="menu-suite" href="${safeUrl(suiteUrl(suite))}"><span>${e(suite.label)}</span><span class="menu-icons" aria-hidden="true">${suite.ids.slice(0, 4).map((id) => `<img src="${safeUrl(byId[id].icon)}" alt="" width="24" height="24" loading="lazy" decoding="async"/>`).join('')}</span></a>`).join('\n        ')}
        <p class="menu-title">Más</p>
        <div class="menu-links">${[[`${brand.portal}/launcher/`, 'Nodalia Launcher'], [`${brand.portal}/aprender/`, 'Aprender'], [`${brand.portal}/#ecosistema`, 'Home Assistant'], [`${brand.portal}/#studium`, 'Studium'], [`${brand.portal}/#autor`, 'Autor'], [`${brand.portal}/#apoyar`, 'Invitar a un café']].map(([url, label]) => menuLink(url, label)).join('')}</div>
      </div>
    </details>
  </div>
</div></header>`;
};
// The footer lists every product by suite, so a growing catalogue widens the band instead of
// lengthening one column. An app missing from these groups still shows, under "Más".
const footerSuites = [['Sistema', ['nodalix', 'brujula', 'launcher']], ['Oficina', ['letra', 'celdas', 'lamina', 'papel']], ['Creatividad', ['lienzo', 'pluma', 'luz', 'toma', 'anima', 'trama', 'pliego', 'pulso', 'orbe']], ['Ingeniería', ['torno', 'vortia', 'forja', 'circuito', 'abaco', 'codigo']], ['Empresa', ['agora', 'hito']], ['Más', ['vinilo', 'buzon']]];
const suiteByLabel = Object.fromEntries(suiteList.map((suite) => [suite.label, suite]));
const footerGroups = (() => {
  const grouped = new Set(footerSuites.flatMap(([, ids]) => ids));
  const link = (app) => [app.name, app.url];
  return footerSuites.map(([label, ids]) => {
    const links = ids.filter((id) => byId[id]).map((id) => link(byId[id]));
    if (label === 'Más') links.push(...ordered.filter((app) => !grouped.has(app.id)).map(link), ['Studium', `${brand.portal}/#studium`]);
    return [label, links];
  });
})();
const footer = () => `<footer class="footer"><div class="container">
  <div class="footer-content">
    <div class="footer-about"><a class="brand" href="${safeUrl(brand.portal)}">${brandImg(133, 34, true)}</a>
      <p>Software independiente desarrollado en público: un sistema operativo Linux, aplicaciones de escritorio y componentes para Home Assistant.</p>
      <nav class="social" aria-label="Redes sociales">${[['Instagram', brand.instagram, icon.instagram], ['X', brand.x, icon.x], ['GitHub', brand.github, icon.github]].map(([name, url, glyph]) => `<a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer me" aria-label="${name}">${glyph}</a>`).join('')}</nav></div>
    <div class="footer-col"><h2>Home Assistant</h2><nav class="footer-links" aria-label="Home Assistant">
      ${A(repoUrl(site.ecosystem.featured.repo), e(site.ecosystem.featured.name), '', true)}
      ${site.ecosystem.more.slice(0, 2).map(([name, repo]) => A(repoUrl(repo), e(name), '', true)).join('')}
    </nav></div>
    <div class="footer-col"><h2>Proyecto</h2><nav class="footer-links" aria-label="Proyecto">
      ${A(brand.github, 'GitHub', '', true)}
      ${A(`${brand.portal}/#autor`, 'Sobre el autor')}
      ${A(`${brand.portal}/#faq`, 'Preguntas frecuentes')}
      ${A(`mailto:${brand.email}`, 'Contacto')}
      ${brand.coffee ? A(brand.coffee, 'Invitar a un café', '', true) : ''}
    </nav></div>
  </div>
  <nav class="footer-products" aria-label="Productos"><h2>Productos</h2><div class="footer-suites">
    ${footerGroups.map(([label, links]) => `<div class="footer-suite"><h3>${suiteByLabel[label] ? A(suiteUrl(suiteByLabel[label]), label) : label}</h3><div class="footer-links">${links.map(([name, url]) => A(url, e(name))).join('')}</div></div>`).join('')}
  </div></nav>
  <div class="footer-meta"><span>© <span>${new Date().getUTCFullYear()}</span> Nodalia · Creado por ${A(site.author.website, e(site.author.name), '', true)}</span><span>Sin cookies ni analítica propia.</span></div>
</div></footer>`;
const shell = ({title, description, canonical, content, accent = '', preview = '', previewAlt = '', active = '', schema = null, scripts = '', identity = false}) => `<!doctype html>
<html lang="${localeInfo(locale).tag}" data-locale="${locale}"${localeInfo(locale).rtl ? ' dir="rtl"' : ''}><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="nodalia-built-at" content="${builtAt}"/>
<meta name="theme-color" content="#E4E6EB" media="(prefers-color-scheme: light)"/><meta name="theme-color" content="#0B0C10" media="(prefers-color-scheme: dark)"/><meta name="color-scheme" content="light dark"/>
<title>${e(title)}</title><meta name="description" content="${e(description)}"/>
<link rel="canonical" href="${safeUrl(canonical + localePath(locale).slice(1))}"/>
${locales.map(({ code }) => `<link rel="alternate" hreflang="${localeInfo(code).tag}" href="${safeUrl(canonical + localePath(code).slice(1))}"/>`).join('')}<link rel="alternate" hreflang="x-default" href="${safeUrl(canonical)}"/>
<meta property="og:type" content="website"/><meta property="og:site_name" content="Nodalia"/><meta property="og:locale" content="${locales.find(({ code }) => code === locale).og}"/>
<meta property="og:title" content="${e(title)}"/>
<meta property="og:description" content="${e(description)}"/><meta property="og:url" content="${safeUrl(canonical + localePath(locale).slice(1))}"/>
${preview ? `<meta property="og:image" content="${safeUrl(preview)}"/>${previewAlt ? `<meta property="og:image:alt" content="${e(previewAlt)}"/>` : ''}` : ''}
<meta name="twitter:card" content="${preview ? 'summary_large_image' : 'summary'}"/>
<link rel="icon" href="/favicon.ico" sizes="32x32"/>
<link rel="icon" type="image/svg+xml" href="${faviconSrc}"/>
<link rel="apple-touch-icon" href="/apple-touch-icon.png"/>
<link rel="preconnect" href="https://raw.githubusercontent.com" crossorigin/>
<link rel="preload" href="/fonts/sora-latin-wght.woff2" as="font" type="font/woff2" crossorigin/>
<link rel="preload" href="/fonts/inter-latin-wght.woff2" as="font" type="font/woff2" crossorigin/>
<link rel="stylesheet" href="/${cssFileName}"/>
${themeBoot}${langBoot()}${motionBoot}
${clientStrings ? `<script type="application/json" id="i18n">${JSON.stringify(clientStrings).replaceAll('<', '\\u003c')}</script>` : ''}
${schema ? jsonLd({'@context':'https://schema.org','@graph':[].concat(schema)}) : ''}
</head><body class="${e(accent ? `accent-${accent}` : '')}"><a class="visually-hidden" href="#contenido">Saltar al contenido</a>
<div class="scroll-progress" aria-hidden="true"></div>${nav(active, canonical)}<main id="contenido">${content}</main>${footer()}<script type="module" src="${themeSrc}"></script><script type="module" src="${motionSrc}"></script>${content.includes('data-scroll-story') ? `<script type="module" src="${storySrc}"></script>` : ''}${identity ? `<script type="module" src="${identitySrc}"></script>` : ''}${scripts}</body></html>`;

// Donaciones: una isla con el enlace de Buy Me a Coffee. Sin usuario configurado (brand.coffee) no se muestra.
const cup = '<svg class="i i-fill" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 8h13v6.5A5.5 5.5 0 0 1 11.5 20h-2A5.5 5.5 0 0 1 4 14.5zm13 1.5h1.2a2.8 2.8 0 0 1 0 5.6H17v-2h1.2a.8.8 0 0 0 0-1.6H17zM7.2 2.6c.5.6.6 1.2.2 2-.3.6-.3.9 0 1.4l-1.2.9c-.8-1-.8-2 0-3.2.2-.4.2-.6 0-.9zm4 0c.5.6.6 1.2.2 2-.3.6-.3.9 0 1.4l-1.2.9c-.8-1-.8-2 0-3.2.2-.4.2-.6 0-.9z"/></svg>';
const support = () => brand.coffee ? `<section class="section support" id="apoyar"><div class="container"><div class="support-card" data-reveal>
      <div class="support-icon" aria-hidden="true">${cup}</div>
      <div class="support-copy"><h2>Apoya Nodalia.</h2><p>Todo lo que ves aquí es gratuito y de código abierto. Si alguna de estas aplicaciones te resulta útil, puedes invitarme a un café: ayuda a dedicarle más horas.</p></div>
      ${A(brand.coffee, `${cup}Invitar a un café`, 'btn btn-coffee', true)}
    </div></div></section>` : '';
const previewUrl = (app, i = 0) => safeUrl(app.previews[i][0]);
const headlines = {nodalix:'Tu ordenador. Con otra perspectiva.',brujula:'Tu rumbo en la web.',vortia:'Ingeniería de fluidos sin cajas negras.',vinilo:'Escucha como tú quieras.',lienzo:'Un espacio para crear.',forja:'Del primer trazo al plano.',pluma:'Cada curva, en su sitio.',letra:'Escribe sin distracciones.',celdas:'Tus números, en orden.',lamina:'Cuenta tu historia.',torno:'Cada pieza, paso a paso.',toma:'Cada corte, en su fotograma.',anima:'Cada dibujo, en movimiento.',trama:'Cada pantalla, bien tejida.',agora:'Tu equipo, en tu servidor.',pliego:'Cada página, en su retícula.',pulso:'Cada fotograma, con ritmo.',luz:'Cada foto, con su luz.',papel:'Cada página, en su sitio.',buzon:'Tu correo, en orden.',hito:'Cada tarea, hacia su hito.',codigo:'Escribe código sin esperas.',orbe:'Construye tu juego, nodo a nodo.',circuito:'Cada circuito, a la vista.',abaco:'Los números de tu proyecto, en orden.'};
// Family pages: one large row per app, screenshot and text alternating sides.
const featureRow = (app) => {
  const release = releases[app.repoName];
  const shot = app.previews.length
    ? `<img src="${previewUrl(app)}" alt="${e(app.previews[0][1])}" loading="lazy" decoding="async"/>`
    : `<img class="feature-shot-icon" src="${safeUrl(app.icon)}" alt="" width="160" height="160" loading="lazy" decoding="async"/>`;
  return `<article class="feature-row accent-${e(app.accent)}" id="${e(app.id)}" data-reveal style="--card-rgb:${e(cardRgb[app.id])}">
    <a class="feature-shot${app.previews.length ? '' : ' feature-shot--icon'}" href="${safeUrl(app.url)}" tabindex="-1" aria-hidden="true">${shot}</a>
    <div class="feature-copy">
      <div class="tile-id">${iconImg(app, 'tile-icon', 52)}<div><strong translate="no">${e(app.name)}</strong><span>${e(app.category)}</span></div>${release ? `<b class="app-row-version" data-release="${e(app.repoName)}">${e(release.tag_name)}</b>` : ''}</div>
      <h3>${e(headlines[app.id])}</h3>
      <p>${e(app.description)}</p>
      <p class="feature-platforms">${e(app.platforms)}</p>
      <div class="actions">${A(app.url, `Conocer ${e(app.name)}`, 'btn btn-primary')}</div>
    </div>
  </article>`;
};
// Home: one compact row per app (icon, one line about it, version). The big tiles are for the suite pages.
const appRow = (app) => {
  const release = releases[app.repoName];
  return `<li class="app-row accent-${e(app.accent)}"><a href="${safeUrl(app.url)}"><img src="${safeUrl(app.icon)}" alt="" width="52" height="52" loading="lazy" decoding="async"/>
    <span class="app-row-text"><strong translate="no">${e(app.name)}</strong><span>${e(headlines[app.id])}</span></span>
    <span class="app-row-meta">${release ? `<b class="app-row-version" data-release="${e(app.repoName)}">${e(release.tag_name)}</b>` : ''}</span>${icon.arrow}</a></li>`;
};
// Home: one island per family, its apps as pills and the flagship's screenshot. The full rows live on the family pages.
const suiteCard = (suite) => {
  const members = suite.ids.map((id) => byId[id]);
  const shown = members.find((app) => app.previews.length);
  return `<article class="suite-card suite-island" id="${e(suite.id)}" data-reveal style="--card-rgb:${e(cardRgb[(shown || members[0]).id])}">
    <header class="suite-card-head"><h3>${A(suiteUrl(suite), e(suite.label), 'suite-card-title')}</h3><p>${e(suite.blurb)}</p></header>
    <ul class="suite-card-apps">${members.map((app) => `<li><a class="app-pill accent-${e(app.accent)}" href="${safeUrl(app.url)}"><img src="${safeUrl(app.icon)}" alt="" width="28" height="28" loading="lazy" decoding="async"/><span translate="no">${e(app.name)}</span>${releases[app.repoName] ? `<b class="app-pill-version" data-release="${e(app.repoName)}">${e(releases[app.repoName].tag_name)}</b>` : ''}</a></li>`).join('')}</ul>
    ${shown ? `<div class="suite-card-shot" aria-hidden="true"><img src="${previewUrl(shown)}" alt="" loading="lazy" decoding="async"/></div>` : ''}
  </article>`;
};
const suiteRow = (suite) => `<a class="suite-row" href="${safeUrl(suiteUrl(suite))}"><span class="suite-row-name">${e(suite.label)}</span><span class="suite-row-icons" aria-hidden="true">${suite.ids.slice(0, 5).map((id) => `<img src="${safeUrl(byId[id].icon)}" alt="" width="36" height="36" loading="lazy" decoding="async"/>`).join('')}</span>${icon.arrow}</a>`;
const suiteIndex = `<nav class="suite-index" aria-label="Familias de aplicaciones">${suiteList.map(suiteRow).join('')}</nav>`;

async function home() {
  const vinilo = byId.vinilo, lienzo = byId.lienzo, nodalix = byId.nodalix;
  const specs = [['Base', 'Arch Linux'], ['Escritorio', 'GNOME · Wayland'], ['Arquitectura', 'x86_64 · BIOS / UEFI'], ['Teléfono', 'Phone Link para iPhone'], ['Instalación', 'ISO verificada con SHA-256']];
  const eco = site.ecosystem, author = site.author;
  const studium = site.studium;
  const cardNames = ['Luz', 'Clima', 'Persiana', 'Cerradura', 'Alarma', 'Multimedia', 'Aspirador', 'Gráfica', 'Flujo de energía', 'Tiempo', 'Calendario', 'Cámara', 'Notificaciones', 'Navegación', 'Resumen de sala', 'Escenas'];
  const values = [
    [icon.code, 'Código abierto.', 'El desarrollo, las incidencias y las versiones se pueden seguir directamente en GitHub.'],
    [icon.desktop, 'Diseñado para escritorio.', 'Herramientas pensadas para el ordenador, no simples envoltorios web.'],
    [icon.check, 'Sin promesas vacías.', 'El estado de cada proyecto y sus limitaciones se explican antes de descargarlo.'],
  ];
  const portraitApps = suiteList.flatMap((suite) => suite.ids.map((id) => byId[id]));
  // Only apps with a published screenshot rotate in the hero; the rest still get their tile and page.
  const showcased = ordered.filter((app) => app.previews.length);
  const modeApps = ['lienzo', 'toma', 'torno'].map((id) => byId[id]);
  const facts = [[suiteList.reduce((n, suite) => n + suite.ids.length, 0), 'productos'], [locales.length, 'idiomas'], [0, 'cookies ni rastreadores']];
  return shell({
    title: 'Nodalia — Nodalix OS, aplicaciones de escritorio y Home Assistant',
    description: 'Nodalia crea Nodalix OS, Brújula, Vinilo, Vortia, Lienzo, Forja, Torno, Pluma, Luz, Toma, Ánima, Trama, Pliego, Pulso, Ágora, Letra, Celdas, Lámina, Papel, Buzón, Hito y Nodalia Cards: software independiente para Linux, el escritorio y Home Assistant, desarrollado en público por Daniel Miguel Tejedor.',
    canonical: brand.portal + '/',
    preview: vinilo.previews[0][0],
    previewAlt: vinilo.previews[0][1],
    active: 'portal',
    scripts: `<script type="module" src="/releases.js?v=${await assetVersion('releases.js')}"></script>`,
    schema: [{'@type':'Organization',name:brand.name,url:brand.portal,logo:`${brand.portal}/logo.svg`,email:brand.email,sameAs:[brand.github, brand.instagram, brand.x],founder:{'@type':'Person',name:site.author.name,url:site.author.website,sameAs:[brand.github]}}, faqSchema(site.faq)],
    content: `<section class="home-hero home-v4"><div class="container hero-center">
        <h1 class="hero-title" data-reveal>Software que se siente propio.</h1>
        <p class="hero-lead" data-reveal>Nodalia crea un sistema operativo Linux y aplicaciones de escritorio para escuchar, crear y simular. Software nativo, hecho con cuidado y desarrollado en público.</p>
        <div class="actions" data-reveal>${A(`${brand.portal}/#aplicaciones`, 'Explorar productos', 'btn btn-primary')}${A(nodalix.url, `Descubrir Nodalix OS ${icon.arrow}`, 'btn btn-secondary')}</div>
        ${suiteIndex}
    </div>
    <div class="container"><div class="hero-stage showcase" data-showcase aria-label="Capturas de las aplicaciones de Nodalia">
      <div class="showcase-tabs" role="tablist" aria-label="Productos de Nodalia">${showcased.map((app, i) => `<button type="button" role="tab" class="showcase-tab" aria-selected="${i === 0}" data-slide="${i}" style="--tab-rgb:${e(cardRgb[app.id])}"><img src="${safeUrl(app.icon)}" alt="" width="24" height="24" decoding="async"/><span>${e(app.name)}</span><i class="showcase-progress" aria-hidden="true"></i></button>`).join('')}</div>
      <div class="showcase-frame">${showcased.map((app, i) => `<figure class="shot${i === 0 ? ' shot-main is-active' : i === 1 ? ' shot-secondary' : ''}" data-slide="${i}"${i ? ' aria-hidden="true"' : ''}><img src="${previewUrl(app)}" alt="${e(app.previews[0][1])}" decoding="async" loading="${i ? 'lazy' : 'eager'}"${i ? '' : ' fetchpriority="high"'}/><figcaption><span>${e(app.name)}</span>${e(app.previews[0][1])}<a class="showcase-link" href="${safeUrl(app.url)}">Conocer ${e(app.name)} ${icon.arrow}</a></figcaption></figure>`).join('')}</div>
    </div></div></section>
    <div class="portraits" aria-hidden="true"><div class="portraits-track">${[0, 1].map((copy) => `<ul${copy ? ' class="dup"' : ''}>${portraitApps.map((app) => `<li><img src="${safeUrl(app.icon)}" alt="" width="104" height="104" loading="lazy" decoding="async"/></li>`).join('')}</ul>`).join('')}</div></div>
    <p class="portraits-note container">Cada icono es un personaje histórico ligado a lo que hace la aplicación.</p>
    <section class="catalogue" id="aplicaciones"><div class="container">
      <div class="section-head"><div data-reveal><h2 data-reveal>Veinticinco ideas.<br/>Una forma de hacerlas.</h2></div><p data-reveal>Un sistema operativo y veinticuatro aplicaciones, ordenadas por familias. Cada familia comparte diseño, atajos y piezas, y cada aplicación indica su estado real antes de que descargues nada.</p></div>
      <div class="suite-bento">${suiteList.map(suiteCard).join('')}</div>
    </div></section>
    <section class="section launcher-band" id="launcher"><div class="container">${launcherOffer()}</div></section>
    <section class="modes" id="modos"><div class="container">
      <div class="section-head"><div data-reveal><h2>Claro u oscuro.<br/>Tú eliges.</h2></div><p data-reveal>Capturas reales de Lienzo, Toma y Torno en sus dos temas. Esta web hace lo mismo: sigue a tu sistema y puedes cambiarla con el botón de la cabecera.</p></div>
      ${modeApps.map((app, i) => `<input class="modes-radio" type="radio" name="mode-app" id="mode-${e(app.id)}"${i === 0 ? ' checked' : ''}/>`).join('')}
      <div class="modes-tabs" role="group" aria-label="Aplicación de ejemplo">${modeApps.map((app) => `<label for="mode-${e(app.id)}" class="accent-${e(app.accent)}">${iconImg(app, 'modes-icon', 28)}<span translate="no">${e(app.name)}</span></label>`).join('')}</div>
      <div class="modes-frames">${modeApps.map((app) => `<figure class="wipe accent-${e(app.accent)}" data-app="${e(app.id)}"><img class="wipe-light" src="${previewUrl(app, 1)}" alt="${e(app.previews[1][1])}" loading="lazy" decoding="async"/><img class="wipe-dark" src="${previewUrl(app, 0)}" alt="${e(app.previews[0][1])}" loading="lazy" decoding="async"/><i class="wipe-line" aria-hidden="true"></i><span class="wipe-label wipe-label--light">Claro</span><span class="wipe-label wipe-label--dark">Oscuro</span></figure>`).join('')}</div>
    </div></section>
    <section class="facts" aria-label="Nodalia en cifras"><div class="container"><dl class="facts-grid">
      ${facts.map(([n, label]) => `<div><dt>${e(label)}</dt><dd class="count" style="--n:${n}"><span></span></dd></div>`).join('')}
    </dl></div></section>
    <section class="spotlight"><div class="container spotlight-content">
      <div data-reveal="left"><h2 data-reveal>El sistema operativo también cuenta.</h2><p>Un escritorio GNOME sobre Arch Linux desarrollado como un solo sistema: instalador y actualizador propios, paquetes ajustados a tu procesador e integración con iPhone desde el primer arranque.</p><div class="actions">${A(nodalix.url, `Conocer Nodalix OS ${icon.arrow}`, 'btn btn-primary')}${A(`${nodalix.domain}/#descargas`, 'Descargas e instalación', 'btn btn-secondary')}</div></div>
      <div class="spec-card" data-reveal="right"><div class="spec-card-head"><img src="${safeUrl(nodalix.icon)}" alt="Logo de Nodalix OS" width="60" height="60" loading="lazy" decoding="async"/><div><strong>${e(nodalix.name)}</strong><span>${e(nodalix.tagline)}</span></div></div>
        <dl class="spec-list">${specs.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl></div>
    </div></section>
    <section class="section eco" id="ecosistema"><div class="container">
      <div class="section-head"><div data-reveal><h2>Nodalia en Home Assistant.</h2></div><p data-reveal>Además del escritorio, Nodalia publica componentes para paneles domóticos. Es su proyecto con más recorrido en la comunidad.</p></div>
      <div class="eco-card" data-reveal>
        <div class="eco-copy"><span class="kicker">${e(eco.featured.kicker)}</span><h3>${e(eco.featured.name)}</h3><p class="eco-headline">${e(eco.featured.headline)}</p><p>${e(eco.featured.description)}</p>
          <ul class="check-list">${eco.featured.points.map((point) => `<li>${icon.tick}${e(point)}</li>`).join('')}</ul>
          <div class="actions">${A(repoUrl(eco.featured.repo), `${icon.github}Ver Nodalia Cards`, 'btn btn-primary', true)}${A(`${repoUrl(eco.featured.repo)}#installation`, 'Instalación', 'btn btn-secondary', true)}</div></div>
        <div class="eco-art" aria-hidden="true"><b data-count="25">25</b><span>tarjetas</span><ul class="chips">${cardNames.map((name) => `<li class="chip">${e(name)}</li>`).join('')}</ul></div>
      </div>
      <div class="more-grid">${eco.more.map(([name, repo, text]) => `<a class="more-card more-card--text" data-reveal href="${safeUrl(repoUrl(repo))}" target="_blank" rel="noopener noreferrer"><div><strong>${e(name)}</strong><span>${e(text)}</span></div>${icon.arrow}</a>`).join('')}</div>
    </div></section>
    ${site.upcoming.apps.length ? `<section class="section soon" id="en-camino"><div class="container">
      <div class="section-head"><div data-reveal><h2>Más en camino.</h2></div><p data-reveal>${e(site.upcoming.intro)}</p></div>
      <ul class="soon-grid">${site.upcoming.apps.map(([name, key, what, repo]) => {
        // Con una versión publicada, la tarjeta lleva a la descarga y muestra la versión.
        const release = repo ? releases[repo] : null;
        const inner = `<img src="/app-icons/${e(key)}.png" alt="" width="64" height="64" loading="lazy" decoding="async"/><div><strong translate="no">${e(name)}</strong><span>${e(what)}</span>${release ? `<b class="soon-version">${e(release.tag_name)}</b>` : ''}</div>`;
        const href = release ? `${repoUrl(repo)}/releases/latest` : repo ? repoUrl(repo) : '';
        return `<li data-reveal>${repo ? `<a class="soon-card${release ? ' soon-card--released' : ''}" href="${safeUrl(href)}" target="_blank" rel="noopener noreferrer">${inner}${release ? icon.down : icon.arrow}</a>` : `<div class="soon-card soon-card--plain">${inner}<em>Sin repositorio aún</em></div>`}</li>`;
      }).join('')}</ul>
      <p class="small-label" data-reveal>Cada icono es un personaje histórico ligado a lo que hace la aplicación.</p>
    </div></section>` : ''}
    <section class="section studium" id="studium"><div class="container">
      <div class="section-head"><div data-reveal><h2>Studium.</h2></div><p data-reveal>${e(studium.intro)}</p></div>
      <div class="eco-card" data-reveal>
        <div class="eco-copy"><span class="kicker">${e(studium.kicker)}</span><h3>${e(studium.name)}</h3><p class="eco-headline">${e(studium.headline)}</p><p>${e(studium.description)}</p>
          <ul class="check-list">${studium.points.map((point) => `<li>${icon.tick}${e(point)}</li>`).join('')}</ul>
          <div class="actions">${A(`${repoUrl(studium.repo)}/archive/refs/tags/${studium.version}.zip`, `Descargar Studium ${icon.down}`, 'btn btn-primary')}${A(repoUrl(studium.repo), `${icon.github}Código en GitHub`, 'btn btn-secondary', true)}</div>
          <p class="small-label">${e(studium.version)} · código fuente en .zip · Python 3.11 o superior</p></div>
        <div class="studium-steps"><h4>Instalación y conexión con tu IA</h4>
          <pre class="code" tabindex="0"><code>${studium.commands.map((line) => e(line)).join('\n')}</code></pre>
          <p>El último comando arranca el servicio MCP. Configura tu cliente de IA para lanzarlo como servidor MCP local.</p>
          <p>Necesitas Git y, para generar el PDF, un compilador de LaTeX (pdflatex o tectonic).</p>
          <p class="studium-links">${A(`${repoUrl(studium.repo)}/tree/main/integrations`, `Guías para cada cliente ${icon.arrow}`, 'text-link', true)}${A(studium.preview, `Ver la interfaz provisional ${icon.arrow}`, 'text-link', true)}</p>
          <p class="small-label">La interfaz web es provisional y todavía está en desarrollo.</p></div>
      </div>
    </div></section>
    <section class="values" id="principios"><div class="container">
      <div class="section-head"><div data-reveal><h2 data-reveal>Cómo hacemos software.</h2></div><p data-reveal>Tres compromisos que se aplican a todos los proyectos de Nodalia, desde el sistema operativo hasta la aplicación más pequeña.</p></div>
      <ul class="principles principles--cards">${values.map(([mark, h, d]) => `<li data-reveal><span class="principle-mark" aria-hidden="true">${mark}</span><h3>${e(h)}</h3><p>${e(d)}</p></li>`).join('')}</ul>
    </div></section>
    <section class="section author" id="autor"><div class="container author-layout">
      <div class="author-card" data-reveal="left"><img src="${safeUrl(author.avatar)}" alt="Retrato de ${e(author.name)}" width="120" height="120" loading="lazy" decoding="async"/><strong>${e(author.name)}</strong><span>${e(author.role)}</span>
        <ul class="chips">${author.topics.map((topic) => `<li class="chip">${e(topic)}</li>`).join('')}</ul></div>
      <div data-reveal="right"><h2>Quién hace Nodalia</h2>${author.bio.map((text) => `<p>${e(text)}</p>`).join('')}
        <div class="actions">${A(author.website, `danielmigueltejedor.com ${icon.arrow}`, 'btn btn-primary', true)}${A(brand.github, `${icon.github}Perfil en GitHub`, 'btn btn-secondary', true)}</div></div>
    </div></section>
    ${support()}
    ${faqBlock(site.faq)}
    <section class="contact"><div class="container">
      <p class="contact-lead" data-reveal>¿Una duda, una idea o un fallo que contar?</p>
      <a class="contact-mail" data-reveal href="${safeUrl(`mailto:${brand.email}`)}">${e(brand.email)}<span class="caret" aria-hidden="true"></span></a>
      <p class="contact-links" data-reveal>${A(brand.github, `GitHub ${icon.arrow}`, 'text-link', true)}${A(brand.instagram, `Instagram ${icon.arrow}`, 'text-link', true)}${A(brand.x, `X ${icon.arrow}`, 'text-link', true)}${A(author.website, `danielmigueltejedor.com ${icon.arrow}`, 'text-link', true)}</p>
    </div></section>`
  });
}
// A family's page: what its apps share, one tile per app and the Launcher.
async function suitePage(suite) {
  const apps_ = suite.ids.map((id) => byId[id]);
  const others = suiteList.filter((item) => item.id !== suite.id);
  const first = apps_[0];
  const shown = apps_.find((app) => app.previews.length);
  const stageShot = shown && shown.previews.length > 1 ? 1 : 0; // the first is already in the app's row
  return shell({
    title: `${suite.label} — Nodalia`,
    description: `${suite.blurb} Aplicaciones de escritorio de Nodalia, de código abierto y con el mismo diseño.`,
    canonical: suiteUrl(suite),
    preview: first.previews[0]?.[0] || '',
    previewAlt: first.previews[0]?.[1] || '',
    accent: first.accent,
    active: suite.id,
    scripts: `<script type="module" src="/releases.js?v=${await assetVersion('releases.js')}"></script>`,
    schema: [{'@type':'CollectionPage',name:`${suite.label} — Nodalia`,url:suiteUrl(suite),isPartOf:{'@type':'WebSite',name:brand.name,url:brand.portal},mainEntity:{'@type':'ItemList',itemListElement:apps_.map((app, i) => ({'@type':'ListItem',position:i + 1,url:app.url,name:app.name}))}}],
    content: `<section class="suite-hero suite-hero--stage"><div class="container">
      <div class="suite-hero-top">
        <div class="suite-hero-head">
          <p class="kicker" data-reveal>${A(`${brand.portal}/#aplicaciones`, 'Productos', 'crumb')} <span aria-hidden="true">/</span> ${e(suite.label)}</p>
          <h1 class="suite-title" data-reveal>${e(suite.label)}</h1>
        </div>
        <div class="suite-hero-copy">
          <p class="hero-lead" data-reveal>${e(suite.blurb)}</p>
          <div class="actions" data-reveal>${A(`${suiteUrl(suite)}#aplicaciones`, 'Ver las aplicaciones', 'btn btn-primary')}${A(`${suiteUrl(suite)}#instalar-con-launcher`, 'Instalar con Nodalia Launcher', 'btn btn-secondary')}</div>
        </div>
      </div>
      ${shown ? `<div class="suite-stage" data-reveal style="--card-rgb:${e(cardRgb[shown.id])}"><img src="${previewUrl(shown, stageShot)}" alt="${e(shown.previews[stageShot][1])}" decoding="async" fetchpriority="high"/></div>` : ''}
      <nav class="suite-dock" aria-label="${e(suite.label)}">${apps_.map((app) => `<a href="#${e(app.id)}">${iconImg(app, 'dock-icon', 64)}</a>`).join('')}</nav>
    </div></section>
    <section class="suite-trait"><div class="container"><div class="trait-island" data-reveal>
      <span class="kicker">Lo que comparten</span><p>${e(suite.trait)}</p>
    </div></div></section>
    <section class="catalogue suite-catalogue" id="aplicaciones"><div class="container">
      <div class="feature-rows">${apps_.map(featureRow).join('')}</div>
    </div></section>
    <section class="section launcher-band" id="launcher"><div class="container">${launcherOffer()}</div></section>
    <section class="section suite-others"><div class="container">
      <div class="section-head"><div data-reveal><h2>Otras familias.</h2></div><p data-reveal>Todas comparten el mismo lenguaje de diseño y se instalan con un solo programa.</p></div>
      <nav class="suite-index suite-index--grid" aria-label="Otras familias de aplicaciones">${others.map(suiteRow).join('')}</nav>
    </div></section>`
  });
}

// Botón de descarga de las apps con instaladores (Vinilo, Lienzo): la página sale con la versión
// actual para Linux; app-download.js elige el paquete de tu sistema y comprueba si hay otra más nueva.
const appDownloadConfig = (app) => {
  const latest = releases[app.repoName] || null;
  const config = { repo: app.repoName, patterns: app.downloads };
  // Each system's installer comes from the newest release that carries it (see `combine`).
  return { ...config, release: latest ? combine([latest, ...(latest.previous || [])], config) : null };
};
function appDownloadButton(app) {
  const config = appDownloadConfig(app);
  const choice = choose(config.release, config, 'linux', 'x86');
  return `<a id="app-primary-download" class="btn btn-primary" href="${safeUrl(choice.href)}" rel="noopener noreferrer"><img id="app-primary-icon" class="vortia-platform-icon" src="${choice.icon || '/platform-linux.svg'}" alt="" width="20" height="20"${choice.icon ? '' : ' hidden'}/><span id="app-primary-title">${e(choice.title)}</span></a>`;
}
function appDownloadHint(app) {
  const config = appDownloadConfig(app);
  const choice = choose(config.release, config, 'linux', 'x86');
  return `<p class="vortia-primary-detail app-download-detail"><span id="app-primary-detail" translate="no">${e(detail(choice, 'es'))}</span></p><script type="application/json" id="app-download-config">${JSON.stringify(config).replaceAll('<', '\\u003c')}</script><script type="module" src="${appDownloadSrc}"></script>`;
}
// Sección de descargas de Vinilo y Lienzo: el instalador de cada sistema de la última versión publicada.
// El botón principal de arriba descarga directamente; "Ver todas las versiones" baja hasta aquí.
function appDownloadsSection(app) {
  const config = appDownloadConfig(app);
  const choice = choose(config.release, config, 'linux', 'x86');
  const systems = { linux: ['Linux', '/platform-linux.svg'], mac: ['macOS', '/platform-apple.svg'], macAlt: ['macOS', '/platform-apple.svg'], windows: ['Windows', '/platform-windows.svg'] };
  const cards = Object.keys(systems).filter((os) => app.downloads[os]).map((os) => {
    const asset = choice.found[os];
    const [defaultName, logo] = systems[os];
    const name = app.downloadNames?.[os] || defaultName;
    const description = app.downloadDescriptions?.[os];
    return `<article class="vortia-package" data-reveal data-platform="${os === 'macAlt' ? 'mac' : os}">
          <div class="vortia-package-head">${logo ? `<img src="${logo}" alt="" width="38" height="38"/>` : ''}<div><h3>${e(name)}</h3></div></div>
          ${description ? `<p class="vortia-package-desc">${e(description)}</p>` : ''}
          <p class="vortia-package-size" id="app-card-${os}-size" translate="no">${e(asset ? megabytes(asset.size, 'es') : '')}</p>
          <a class="btn btn-primary" id="app-card-${os}" href="${safeUrl(asset ? asset.url : choice.page)}" rel="noopener noreferrer">${asset ? `Descargar <span translate="no">${e(kind(os, asset))}</span>` : 'Consultar en GitHub ↗'}</a>
        </article>`;
  }).join('\n        ');
  return `<section class="section vortia-download-section" id="descargas">
    <div class="container">
      <div class="vortia-download-head">
        <div><h2>Descarga ${e(app.name)}.</h2>
          <p>El botón superior ofrece el instalador de tu sistema. Aquí tienes los de todos los sistemas de la última versión estable publicada en GitHub.</p>
        </div>
        <div class="vortia-version-info" data-reveal="right">
          <span class="kicker">Última publicación estable</span>
          <strong id="app-release-version">${e(choice.version)}</strong>
        </div>
      </div>
      <div class="vortia-download-grid app-download-grid">
        ${cards}
      </div>
      <div class="vortia-download-footer">
        <p>Los instaladores se descargan directamente de GitHub Releases.</p>
        ${A(releasesUrl(app.repoName), 'Ver todas las versiones ↗', 'text-link', true)}
      </div>
      ${offersLauncher(app) ? launcherOffer(app) : ''}
    </div>
  </section>`;
}


// Nodalia Launcher, offered on every product page (and the home page) next to the app's own download:
// it installs and updates every Nodalia app, so each page can send visitors to it for that app.
// The block has its own OS-aware button, filled by app-download.js from the Launcher's latest release.
const launcher = byId.launcher;
const offersLauncher = (app) => Boolean(launcher) && app.id !== 'launcher' && app.id !== 'nodalix';
const launcherOffer = (app = null) => {
  const config = appDownloadConfig(launcher);
  const choice = choose(config.release, config, 'linux', 'x86');
  return `<aside class="launcher-offer" id="instalar-con-launcher" data-reveal aria-labelledby="launcher-offer-title">
      ${iconImg(launcher, 'launcher-offer-icon', 64)}
      <div class="launcher-offer-copy">
        <span class="kicker">Otra forma de instalar</span>
        <h3 id="launcher-offer-title">${app ? 'También con Nodalia Launcher' : 'Instala todas las apps con Nodalia Launcher'}</h3>
        <p>Nodalia Launcher instala, actualiza y abre todas las aplicaciones de Nodalia desde una sola ventana. Elige el instalador de tu sistema y de tu procesador y comprueba su suma SHA-256.${app ? '' : ' Un solo instalador para toda la familia.'}</p>
        ${app ? `<p class="launcher-offer-find">Después, busca <b translate="no">${e(app.name)}</b> en su lista.</p>` : ''}
      </div>
      <div class="launcher-offer-actions">
        <a id="launcher-primary-download" class="btn btn-primary" href="${safeUrl(choice.href)}" rel="noopener noreferrer"><img id="launcher-primary-icon" class="vortia-platform-icon" src="${choice.icon || '/platform-linux.svg'}" alt="" width="20" height="20"${choice.icon ? '' : ' hidden'}/><span id="launcher-primary-title">${e(choice.title)}</span></a>
        <p class="vortia-primary-detail app-download-detail"><span id="launcher-primary-detail" translate="no">${e(detail(choice, 'es'))}</span></p>
        ${A(launcher.url, 'Conocer Nodalia Launcher ↗', 'text-link')}
      </div>
      <script type="application/json" id="launcher-download-config">${JSON.stringify(config).replaceAll('<', '\\u003c')}</script><script type="module" src="${appDownloadSrc}"></script>
    </aside>`;
};
// The line under the hero's download button that leads to the offer further down the page.
const launcherHint = (app) => offersLauncher(app) ? `<p class="launcher-hint">¿Prefieres instalar y actualizar todas las apps desde un solo sitio? <a class="text-link" href="#instalar-con-launcher">Usa Nodalia Launcher</a></p>` : '';

function product(app) {
  const title = ({brujula:'Navega rápido, seguro y a tu manera.',vortia:'La simulación de fluidos, a tu alcance.',vinilo:'Disfruta de toda tu música.',lienzo:'Un lugar para crear sin límites.',nodalix:'Tu ordenador. Tu sistema.',forja:'Dibuja planos con precisión.',pluma:'Ilustra con precisión vectorial.',letra:'Tus documentos, en tu equipo.',celdas:'Calcula, analiza y presenta.',lamina:'Presenta tus ideas con claridad.',torno:'Modela piezas en 3D, paso a paso.',toma:'Monta tus vídeos con precisión.',anima:'Da vida a tus dibujos.',trama:'Diseña y prototipa interfaces.',agora:'Habla con tu equipo, en privado.',pliego:'Maqueta revistas y libros con precisión.',pulso:'Da movimiento a tus ideas.',papel:'Lee, firma y organiza tus PDF.',luz:'Revela tus fotos sin tocar el original.',buzon:'Todo tu correo, en una sola app.',hito:'Lleva el trabajo de tu equipo hasta el final.',codigo:'Edita código con rapidez y sin ruido.',orbe:'Crea juegos 2D y 3D con tu propio motor.',circuito:'Diseña y simula circuitos electrónicos.',abaco:'Calcula los números de tu ingeniería.'})[app.id] || app.headline;
  const hasDownloads = app.id === 'vortia' || app.id === 'nodalix' || Boolean(app.downloads);
  const figure = app.previews.length
    ? `<figure><img src="${safeUrl(app.previews[0][0])}" alt="${e(app.previews[0][1])}" loading="eager" fetchpriority="high" decoding="async"/><figcaption>${e(app.previews[0][1])} · Captura publicada por el proyecto</figcaption></figure>`
    : `<figure class="figure-icon">${iconImg(app, 'figure-icon-img', 168)}<figcaption>${e(app.name)} aún no tiene capturas: se publicarán con su primera versión.</figcaption></figure>`;
  const stage = ({
    vortia: () => `<div class="product-preview product-preview--sig" data-reveal="right">${signatureFlow()}</div>`,
    nodalix: () => `<div class="product-preview product-preview--sig" data-reveal="right">${signatureBoot(app)}</div>`,
    brujula: () => `<div class="sig-compass" data-reveal="right">${compass}<div class="product-preview">${figure}</div></div>`,
    vinilo: () => `<div class="sig-vinyl" data-reveal="right">${record}<div class="product-preview">${figure}</div></div>`,
    lienzo: () => `<div class="sig-select" data-identity="select" data-reveal="right"><div class="product-preview">${figure}</div>${selection}</div>`,
    forja: () => `<div class="sig-crosshair" data-reveal="right"><div class="product-preview">${figure}</div>${crosshair}</div>`,
    pluma: () => `<div class="sig-bezier" data-reveal="right"><div class="product-preview">${figure}</div>${bezier}</div>`,
    letra: () => `<div class="sig-caret" data-reveal="right"><div class="product-preview">${figure}</div>${typed}</div>`,
    celdas: () => `<div class="sig-cell" data-reveal="right"><div class="product-preview">${figure}</div>${cellPick}</div>`,
    toma: () => `<div class="sig-playhead" data-reveal="right"><div class="product-preview">${figure}</div>${playhead}</div>`,
    anima: () => `<div class="sig-onion" data-reveal="right"><div class="product-preview">${figure}</div>${onion}</div>`,
    trama: () => `<div class="sig-cursor" data-reveal="right"><div class="product-preview">${figure}</div>${peerCursor}</div>`,
    pliego: () => `<div class="sig-thread" data-reveal="right"><div class="product-preview">${figure}</div>${textThread}</div>`,
    agora: () => `<div class="sig-typing" data-reveal="right"><div class="product-preview">${figure}</div>${typing}</div>`,
    torno: () => `<div class="sig-triad" data-reveal="right"><div class="product-preview">${figure}</div>${triad}</div>`,
    buzon: () => `<div class="sig-inbox" data-reveal="right"><div class="product-preview">${figure}</div>${inbox}</div>`,
    lamina: () => `<div class="sig-present" data-reveal="right"><div class="product-preview">${figure}</div>${present}</div>`,
    pulso: () => `<div class="sig-ease" data-reveal="right"><div class="product-preview">${figure}</div>${easeCurve}</div>`,
    launcher: () => `<div class="sig-launcher" data-reveal="right"><div class="product-preview"><ul class="launcher-grid" aria-label="Las aplicaciones que gestiona Nodalia Launcher">${apps.filter((item) => item.id !== 'launcher' && item.id !== 'nodalix').map((item) => `<li><img src="${safeUrl(item.icon)}" alt="" width="64" height="64" loading="eager" decoding="async"/><span translate="no">${e(item.name)}</span></li>`).join('')}</ul></div></div>`,
    hito: () => `<div class="sig-milestone" data-reveal="right"><div class="product-preview">${figure}</div>${milestone}</div>`,
    luz: () => `<div class="sig-histo" data-reveal="right"><div class="product-preview">${figure}</div>${histogram}</div>`,
    papel: () => `<div class="sig-signed" data-reveal="right"><div class="product-preview">${figure}</div>${signed}</div>`,
  })[app.id]?.() ?? `<div class="product-preview" data-reveal="right">${figure}</div>`;
  const primaryDownload = app.id === 'vortia'
    ? '<a id="vortia-primary-download" class="btn btn-primary" href="https://github.com/getnodalia/vortia/releases/latest" rel="noopener noreferrer"><img id="vortia-primary-icon" class="vortia-platform-icon" src="/platform-linux.svg" alt="" width="20" height="20" hidden/><span id="vortia-primary-title">Ver versiones y descargas</span></a>'
    : app.downloads
      ? appDownloadButton(app)
    : app.id === 'nodalix'
      ? `<a href="#descargas" class="btn btn-primary">Descargar Nodalix OS ${icon.down}</a>`
      : app.primaryCta
        ? A(app.repo + app.primaryCta[1], `${e(app.primaryCta[0])} ${icon.arrow}`, 'btn btn-primary', true)
        : A(app.repo + '/releases', `Ver versiones y descargas ${icon.arrow}`, 'btn btn-primary', true);
  const primaryHint = app.id === 'vortia'
    ? '<p class="vortia-primary-detail" id="vortia-primary-detail" role="status" aria-live="polite">Se elegirá el instalador compatible con tu sistema operativo.</p>'
    : app.downloads
      ? appDownloadHint(app)
      : '';
  const sections = [['demostracion', 'Demostración'], ...(tutorials[app.id] ? [['aprender', 'Aprender']] : []), ['funciones', 'Funciones'], ['ficha', 'Ficha técnica'], ...(hasDownloads ? [['descargas', 'Descargas']] : []), ...(app.id === 'nodalix' || app.install ? [['instalacion', 'Instalación']] : []), ...(app.previews.length ? [['capturas', 'Capturas']] : []), ['faq', 'Preguntas'], ['codigo', 'Código']];
  const detail = app.sources
    ? `<div><h3 class="detail-title" data-reveal>Fuentes de música</h3>${table(['Fuente', 'Canal', 'Qué necesitas'], app.sources)}</div>`
    : app.parts
      ? `<div><h3 class="detail-title" data-reveal>Qué hay dentro</h3>${table(['Pieza', 'Función'], app.parts)}</div>`
      : app.components
      ? `<div><h3 class="detail-title" data-reveal>Componentes del sistema</h3>${table(['Componente', 'Función'], app.components)}</div>`
      : app.formats
        ? `<div data-reveal="right"><h3 class="detail-title">Formatos compatibles</h3><ul class="chips chips--lg">${app.formats.map((f) => `<li class="chip">${e(f)}</li>`).join('')}</ul>${app.credit ? `<p class="credit">${e(app.credit)}</p>` : ''}</div>`
        : `<div><h3 class="detail-title" data-reveal>Del caso al resultado</h3><ol class="flow">${app.flow.map(([name, text], i) => `<li data-reveal><span class="flow-num">${i + 1}</span><div><strong>${e(name)}</strong><span>${e(text)}</span></div></li>`).join('')}</ol></div>`;
  const installBlock = app.install
    ? `<section class="section install-section" id="instalacion"><div class="container"><h2 data-reveal>${e(app.install.title)}</h2><p class="iso-intro" data-reveal>${e(app.install.intro)}</p><pre class="code" data-reveal tabindex="0"><code>${app.install.commands.map((line) => e(line)).join('\n')}</code></pre><p class="small-label">Guía completa, actualización y otras distribuciones en ${A(app.repo + '#installation', 'el repositorio', 'text-link', true)}.</p></div></section>`
    : '';
  const others = [...ordered, ...(launcher ? [launcher] : [])].filter((item) => item.id !== app.id);
  const home = suiteList.find((suite) => suite.ids.includes(app.id));
  return shell({
    title: `${app.name} — ${app.eyebrow} | Nodalia`,
    description: app.description,
    canonical: app.url,
    preview: app.previews[0]?.[0] || app.icon,
    previewAlt: app.previews[0]?.[1] || `Icono de ${app.name}`,
    accent: app.accent,
    identity: true,
    schema: [{'@type':'SoftwareApplication',name:app.name,description:app.description,url:app.url,image:app.icon,applicationCategory:app.category,operatingSystem:app.platforms,offers:{'@type':'Offer',price:'0',priceCurrency:'EUR'},author:{'@type':'Person',name:site.author.name,url:site.author.website},publisher:{'@type':'Organization',name:brand.name,url:brand.portal}}, faqSchema(app.faq)],
    content: `<div class="subnav"><div class="container subnav-inner"><a class="subnav-id" href="#contenido">${iconImg(app, 'subnav-icon', 26)}<span>${e(app.name)}</span></a><nav aria-label="Secciones de ${e(app.name)}">${sections.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}</nav></div></div>
      <section class="product-hero"><div class="container product-hero-inner"><div data-reveal="left">
      <nav class="crumbs" aria-label="Ruta de navegación">${A(brand.portal, 'Nodalia')}${icon.chevron}<span aria-current="page">${e(app.name)}</span></nav>
      <div class="product-heading">${iconImg(app, 'product-icon', 60)}<div><strong>${e(app.name)}</strong><span class="status-text">${e(app.status)}</span></div></div>
      <span class="eyebrow">${e(app.eyebrow)}</span><h1>${e(title)}</h1><p class="lede">${e(app.description)}</p>
      <div class="actions">${hasDownloads && app.id !== 'nodalix' ? `<div class="download-stack">${primaryDownload}<a href="#descargas" class="btn btn-secondary btn-all-versions">Ver todas las versiones <span class="btn-icon" aria-hidden="true">↓</span></a></div>` : primaryDownload}${learnAction(app, hasDownloads && app.id !== 'nodalix')}</div>
      ${primaryHint}${launcherHint(app)}<div class="product-meta"><span class="pill">${e(app.platforms)}</span><span class="pill">${e(app.technology)}</span></div></div>
      <div class="product-hero-stage" data-parallax style="--depth:-46px">${stage}</div></div></section>
      ${scrollStory(app.id, apps, { e, safeUrl })}
      ${tutorialBlock(app)}
      <section class="section features" id="funciones"><div class="container"><h2 data-reveal>Qué hace ${e(app.name)}.</h2><div class="feature-grid">${app.features.map(([h,d],i)=>`<article class="feature" data-reveal><h3>${e(h)}</h3><p>${e(d)}</p></article>`).join('')}</div><div class="notice" data-reveal>${icon.alert}<p><strong>Estado y requisitos:</strong> ${e(app.limitation)}</p></div></div></section>
      <section class="section" id="ficha"><div class="container"><h2 data-reveal>Ficha técnica</h2><div class="detail-grid">${specCard(app)}${detail}</div></div></section>
      ${app.id==='vortia' ? vortiaDownloads() : app.downloads ? appDownloadsSection(app) : ''}
      ${installBlock}
      ${app.id==='nodalix' ? nodalixDownloads(app) : ''}
      ${app.previews.length ? `<section class="section" id="capturas"><div class="container"><h2 data-reveal>Capturas</h2><div class="gallery">${app.previews.map(([url,alt])=>`<figure data-reveal="scale"><a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer" aria-label="${e(alt)} (abrir imagen completa)"><img src="${safeUrl(url)}" alt="${e(alt)}" loading="lazy" decoding="async"/></a><figcaption>${e(alt)}</figcaption></figure>`).join('')}</div></div><script type="module" src="${gallerySrc}"></script></section>` : ''}
      ${faqBlock(app.faq)}
      <section class="section product-outro" id="codigo"><div class="container"><h2 data-reveal>Forma parte del desarrollo.</h2><p>Consulta el código, los cambios y las publicaciones reales en GitHub. La disponibilidad de paquetes instalables depende del estado de cada aplicación.</p><div class="actions">${A(app.repo,`Explorar repositorio ${icon.arrow}`,'btn btn-primary',true)}${A(`${app.repo}/releases`,'Versiones publicadas','btn btn-secondary',true)}</div></div></section>
      <section class="section"><div class="container"><h2 data-reveal>Más de Nodalia</h2>${home ? `<div class="more-family">${suiteCard(home)}<nav class="suite-index suite-index--stack" aria-label="Otras familias de aplicaciones">${suiteList.filter((item) => item.id !== home.id).map(suiteRow).join('')}</nav></div>` : `<div class="more-grid">${others.map((item) => `<a class="more-card" data-reveal href="${safeUrl(item.url)}">${iconImg(item, 'more-icon', 48)}<div><strong>${e(item.name)}</strong><span>${e(item.category)}</span></div>${icon.arrow}</a>`).join('')}</div>`}</div></section>`
  });
}
// getnodalia.com/aprender/: every tutorial on one page.
function learn() {
  const items = ordered.filter((app) => tutorials[app.id]);
  return shell({
    title: 'Aprender: vídeos de primeros pasos | Nodalia',
    description: 'Vídeos cortos con las aplicaciones reales de Nodalia, paso a paso: primeros pasos con Nodalix OS, Vortia, Lienzo y Forja.',
    canonical: `${brand.portal}/aprender/`,
    active: 'aprender',
    content: `<section class="hero learn-hero"><div class="container"><span class="eyebrow" data-reveal>Aprender</span><h1>Primeros pasos, en vídeo.</h1><p>Cada vídeo recorre la aplicación real en alrededor de un minuto. Pulsa un paso para ir a ese momento.</p><nav class="learn-index" aria-label="Vídeos">${items.map((app) => `<a href="#${app.id}">${iconImg(app, 'learn-index-icon', 28)}<span>${e(app.name)}</span></a>`).join('')}</nav></div></section>
      ${items.map((app) => `<section class="section learn-item accent-${e(app.accent)}" id="${app.id}"><div class="container"><div class="learn-item-head">${iconImg(app, 'learn-item-icon', 52)}<div><h2>${e(app.name)}</h2><p>${e(app.eyebrow)}</p></div>${A(app.url, `Conocer ${e(app.name)} ${icon.arrow}`, 'btn btn-secondary')}</div>${tutorialLayout(app)}</div></section>`).join('')}
      <script type="module" src="${tutorialSrc}"></script>`,
  });
}
function vortiaDownloads() {
  // La versión de Vortia publicada al generar; vortia-download.js la sustituye si GitHub tiene otra más nueva.
  const release = releases.vortia;
  const assets = release?.assets || [];
  const find = (re) => assets.find((asset) => re.test(asset.name)) || null;
  const linux = find(/^Vortia-.+-linux-(x86_64|amd64)\.AppImage$/i);
  const macAssets = assets.filter((asset) => /^Vortia-(?!.*-native-).+-macos-(arm64|aarch64|universal)\.dmg$/i.test(asset.name));
  const mac = macAssets.find((asset) => /universal/i.test(asset.name)) || macAssets[0] || null;
  const sha = (asset) => (asset ? assets.find((item) => item.name === `${asset.name}.sha256`) || null : null);
  const page = release?.html_url || 'https://github.com/getnodalia/vortia/releases';
  const size = (asset) => (asset?.size ? `${(asset.size / 1e6).toLocaleString('es', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB` : '');
  const option = (id, asset, type) => `<p class="vortia-package-size" id="vortia-${id}-size" translate="no">${e(size(asset))}</p>
          <a class="btn btn-primary" id="vortia-${id}-link" href="${safeUrl(asset ? asset.browser_download_url : page)}">${asset ? `Descargar <span translate="no">${e(type)}</span>` : 'Consultar en GitHub ↗'}</a>
          <a class="vortia-checksum" id="vortia-${id}-sha" href="${safeUrl(sha(asset)?.browser_download_url || page)}"${sha(asset) ? '' : ' hidden'}>SHA-256 ↗</a>`;
  return `<section class="section vortia-download-section" id="descargas">
    <div class="container">
      <div class="vortia-download-head">
        <div><h2>Descarga Vortia.</h2>
          <p>El botón superior selecciona automáticamente Linux o macOS. También puedes elegir un paquete manualmente y comprobar su integridad con SHA-256.</p>
        </div>
        <div class="vortia-version-info" data-reveal="right">
          <span class="kicker">Última publicación estable</span>
          <strong id="vortia-release-version">${e(release?.tag_name || '')}</strong>
          <span id="vortia-release-source">Consultando GitHub Releases…</span>
        </div>
      </div>
      <div id="vortia-downloads" class="vortia-download-grid">
        <article class="vortia-package" data-reveal data-platform="linux">
          <div class="vortia-package-head"><img src="/platform-linux.svg" alt="" width="38" height="38"/>
            <div><h3>Linux</h3><p>AppImage · x86_64</p></div>
          </div>
          <p class="vortia-package-desc">Para distribuciones Linux de 64 bits (x86_64) con glibc 2.35 o posterior. No hay que instalar nada más.</p>
          ${option('linux', linux, 'AppImage')}
        </article>
        <article class="vortia-package" data-reveal data-platform="mac">
          <div class="vortia-package-head"><img src="/platform-apple.svg" alt="" width="38" height="38"/>
            <div><h3>macOS</h3><p>DMG · Apple Silicon (arm64)</p></div>
          </div>
          <p class="vortia-package-desc">Para Macs con Apple Silicon. No es compatible con Macs Intel.</p>
          ${option('mac', mac, 'DMG')}
        </article>
      </div>
      <div class="vortia-download-footer">
        <p>Los instaladores se descargan directamente de GitHub Releases. En macOS el navegador no siempre permite identificar si el procesador es Intel o Apple Silicon.</p>
        <a class="text-link" href="https://github.com/getnodalia/vortia/releases" target="_blank" rel="noopener noreferrer">Ver todas las versiones ↗</a>
      </div>
      ${launcherOffer(byId.vortia)}
    </div>
  </section>
  ${release ? `<script type="application/json" id="vortia-release-config">${JSON.stringify(release).replaceAll('<', '\\u003c')}</script>` : ''}
  <script type="module" src="${vortiaDownloadSrc}"></script>`;
}

function nodalixDownloads(app) {
  return `<section class="section iso-section" id="descargas"><div class="container">
    <h2>Descarga la imagen de instalación</h2>
    <p class="iso-intro">Consigue la ISO oficial, comprueba su integridad y grábala en una memoria USB. Las versiones se consultan directamente en la publicación oficial de Nodalix OS.</p>
    <div class="download-panel" data-reveal aria-live="polite">
      <div><span class="tag active">Canal estable</span><h3 id="release-name">Buscando ISO publicada…</h3><p id="release-subtitle">Consultando las versiones oficiales.</p></div>
      <div id="release-actions" class="actions"></div>
      <dl class="release-spec"><div><dt>Arquitectura</dt><dd>x86_64</dd></div><div><dt>Tamaño</dt><dd id="release-size">—</dd></div><div><dt>Versión</dt><dd id="release-version">—</dd></div></dl>
      <div id="checksum-block" class="checksum" hidden><strong>SHA-256 de la ISO</strong><code id="release-sha"></code><p>Comprueba que este hash coincide con el archivo descargado antes de instalar.</p></div>
      <p id="release-disclaimer" class="small-label">Nunca se mostrará un botón de ISO directa para un archivo que no exista en la publicación.</p>
    </div>
    <div class="download-links"><p>¿Buscas otra versión o un canal de pruebas?</p>
      ${A(`${app.repo}/releases`, 'Ver todas las versiones y betas ↗', 'text-link', true)}
      ${A(`${app.repo}/blob/main/docs/iso.md`, 'Documentación oficial de las ISO ↗', 'text-link', true)}</div>
  </div></section>
  <section class="section install-section" id="instalacion"><div class="container"><h2 data-reveal>De la descarga al primer arranque</h2>
    <div class="feature-grid">
      <article class="feature" data-reveal><span class="num">01 · Descargar</span><h3>Obtén la ISO completa</h3><p>Descarga la imagen verificada. Si GitHub la distribuye en partes, utiliza el descargador oficial para reconstruirla.</p></article>
      <article class="feature" data-reveal><span class="num">02 · Grabar USB</span><h3>Crea tu USB de arranque</h3><p>Usa una herramienta de grabación de imágenes, como Balena Etcher o Rufus. Al grabar se borrará el contenido de la unidad USB.</p></article>
      <article class="feature" data-reveal><span class="num">03 · Instalar</span><h3>Inicia Nodalix OS</h3><p>Arranca el PC desde el USB, entra al entorno live y sigue el instalador. Revisa el disco de destino antes de confirmar.</p></article>
    </div>
    <div class="notice" data-reveal>${icon.alert}<p><strong>Antes de instalar:</strong> realiza una copia de seguridad. Nodalix necesita Internet durante la instalación y su ISO actual no permite arrancar con Secure Boot activado. Una instalación sobre el disco equivocado puede borrar datos.</p></div>
    <p class="small-label">Verificación en Linux: <code>sha256sum archivo.iso</code> · macOS: <code>shasum -a 256 archivo.iso</code> · Windows PowerShell: <code>Get-FileHash archivo.iso -Algorithm SHA256</code></p>
  </div></section>
  <script type="module" src="/nodalix-releases.js"></script>`;
}

const copyAsset = (name, to = name) => copyFile(path.join(root, 'assets', name), path.join(out, to));
// Every page of every product, in every language, in one sitemap.
const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sites.flatMap((site) => {
  const base = site === 'portal' ? `${brand.portal}/` : site === 'aprender' ? `${brand.portal}/aprender/` : suiteById[site] ? suiteUrl(suiteById[site]) : apps.find((app) => app.id === site).url;
  return localeCodes.map((code) => `<url><loc>${e(base)}${localePath(code).slice(1)}</loc></url>`);
}).join('')}</urlset>\n`;

// Writes one product (or the portal) in every language into its folder of the site.
async function build(site) {
  const app = apps.find((item) => item.id === site);
  const dir = site === 'portal' ? out : path.join(out, site);
  const clientScripts = [...({ vortia: ['vortia-download.js'], nodalix: ['nodalix-releases.js'] }[site] || []), ...(app?.downloads || site === 'vortia' || site === 'portal' || suiteById[site] ? ['app-download.js'] : []), ...(app?.previews.length ? ['gallery.js'] : [])];
  const keys = (await Promise.all(clientScripts.map((file) => readFile(path.join(root, 'assets', file), 'utf8')))).flatMap(clientKeys);
  const pages = [];
  for (const code of localeCodes) {
    locale = code;
    clientStrings = code === DEFAULT_LOCALE || !keys.length ? null : Object.fromEntries(keys.filter((key) => dictionaries[code][key] !== undefined).map((key) => [key, dictionaries[code][key]]));
    const page = localize(site === 'portal' ? await home() : site === 'aprender' ? learn() : suiteById[site] ? await suitePage(suiteById[site]) : product(app), code);
    const absent = [...page.missing, ...(code === DEFAULT_LOCALE ? [] : keys.filter((key) => dictionaries[code][key] === undefined))];
    if (absent.length) missing[code] = [...new Set([...(missing[code] || []), ...absent])];
    pages.push([code, page.html]);
  }
  locale = DEFAULT_LOCALE;
  clientStrings = null;
  await Promise.all(localeCodes.map((code) => mkdir(path.join(dir, localePath(code).slice(1)), { recursive: true })));
  // /pt/ was European Portuguese before the site had Brazilian Portuguese: old links land on /pt-br/.
  const oldPortuguese = `${site === 'portal' ? brand.portal : `${brand.portal}/${site}`}/pt-br/`;
  await mkdir(path.join(dir, 'pt'), { recursive: true });
  await writeFile(path.join(dir, 'pt', 'index.html'), `<!doctype html><html lang="pt"><head><meta charset="UTF-8"/><meta http-equiv="refresh" content="0; url=${e(oldPortuguese)}"/><link rel="canonical" href="${e(oldPortuguese)}"/><meta name="robots" content="noindex"/><title>Nodalia</title></head><body><a href="${e(oldPortuguese)}">${e(oldPortuguese)}</a></body></html>\n`, 'utf8');
  if (app?.localScreens.length) await mkdir(path.join(dir, 'screens', app.id), { recursive: true });
  await Promise.all([
    ...pages.map(([code, html]) => writeFile(path.join(dir, localePath(code).slice(1), 'index.html'), html, 'utf8')),
    ...(app?.localScreens || []).map((file) => copyFile(path.join(root, 'assets', file.slice(1)), path.join(dir, file.slice(1)))),
    ...(site === 'nodalix' ? [copyFile(path.join(root, 'data', 'nodalix-iso-releases.json'), path.join(dir, 'releases.json'))] : []),
  ]);
  console.log(`✓ ${site}: ${path.relative(root, dir)}`);
}

// Files every page shares, served once from the root of the site.
async function shared() {
  await Promise.all(['fonts', 'icons', 'app-icons', 'tutoriales'].map((name) => mkdir(path.join(out, name), { recursive: true })));
  const scripts = ['i18n.js', 'theme.js', 'motion.js', 'scroll-story.js', 'identity.js', 'gallery.js', 'releases.js', 'vortia-download.js', 'app-download.js', 'nodalix-releases.js', 'platform.js', 'built.js', 'tutorial.js'];
  const images = ['logo.svg', 'nodalia-wordmark.svg', 'nodalia-wordmark-black.svg', 'nodalia-mark.svg', 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'platform-apple.svg', 'platform-linux.svg', 'platform-windows.svg'];
  await Promise.all([
    ...[...scripts, ...images, 'styles.css', '_headers'].map((name) => copyAsset(name)),
    ...fontFiles.map((file) => copyAsset(path.join('fonts', file))),
    ...upcomingIcons.map((file) => copyAsset(path.join('app-icons', file))),
    ...apps.map((app) => copyAsset(path.join('icons', `${app.id}.webp`))),
    ...Object.keys(tutorials).flatMap((id) => ['mp4', 'jpg'].map((ext) => copyAsset(path.join('tutorials', `${id}.${ext}`), path.join('tutoriales', `${id}.${ext}`)))),
    writeFile(path.join(out, cssFileName), cssSource),
    writeFile(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${brand.portal}/sitemap.xml\n`, 'utf8'),
    writeFile(path.join(out, 'sitemap.xml'), sitemap(), 'utf8'),
    writeFile(path.join(out, '404.html'), shell({title:'Página no encontrada | Nodalia',description:'No hemos encontrado esa página.',canonical:brand.portal+'/',content:`<section class="hero"><div class="container"><span class="eyebrow" data-reveal>Error 404</span><h1>Esta página no existe.</h1><p>Prueba a volver al catálogo de aplicaciones.</p><div class="actions">${A(brand.portal, 'Volver al inicio','btn btn-primary')}</div></div></section>`}), 'utf8'),
  ]);
}

// The old subdomains (vinilo.getnodalia.com…) keep their Pages projects, which now only send every
// path to the same path under getnodalia.com/<id>/, so links in READMEs and old releases keep working.
async function legacy(id) {
  const dir = path.join(root, 'dist', 'legacy', id);
  const target = apps.find((app) => app.id === id).url;
  await mkdir(dir, { recursive: true });
  await Promise.all([
    writeFile(path.join(dir, '_redirects'), `/* ${target}:splat 301\n`, 'utf8'),
    writeFile(path.join(dir, 'index.html'), `<!doctype html><html lang="es"><head><meta charset="UTF-8"/><meta http-equiv="refresh" content="0; url=${e(target)}"/><link rel="canonical" href="${e(target)}"/><title>Nodalia</title></head><body><a href="${e(target)}">${e(target)}</a></body></html>\n`, 'utf8'),
  ]);
}

await rm(path.join(root, 'dist'), { recursive: true, force: true });
await mkdir(out, { recursive: true });
await shared();
for (const site of sites) await build(site);
for (const id of legacySubdomains) await legacy(id);
// Textos sin traducir: las pruebas fallan si este archivo no está vacío.
await writeFile(path.join(root, 'dist', 'i18n-missing.json'), JSON.stringify(missing, null, 1), 'utf8');
const pending = Object.values(missing).reduce((total, list) => total + list.length, 0);
if (pending) console.warn(`! ${pending} textos sin traducir (dist/i18n-missing.json)`);
