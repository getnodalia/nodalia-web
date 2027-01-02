import { mkdir, rm, writeFile, copyFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apps, brand, funding, site, repoUrl } from './data.mjs';
import { DEFAULT_LOCALE, locales, localeInfo, localeCodes, localePath, localize, dictionaries, clientKeys } from './i18n.mjs';
import { loadReleases } from './releases.mjs';
import { choose, combine, detail, kind, megabytes, releasesUrl } from '../assets/app-download.js';
import { families, familyById, intents, needs, statusWords, platformsOf } from './site-data.mjs';
import { cast, rows } from './cast.mjs';
import { DEFAULT_HUE, palette } from './palette.mjs';
import { fit } from './type-metrics.mjs';
import { readdir } from 'node:fs/promises';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// One site: the portal at getnodalia.com and every product under getnodalia.com/<id>/.
const sites = ['portal', ...apps.map((app) => app.id), 'aplicaciones', 'estado', 'sponsor', 'oficina', 'creatividad', 'ingenieria', 'empresa', 'desarrollo', 'sistema', 'domotica', 'aprender'];
// Tutorial videos (assets/tutorials/<id>.mp4 and .jpg), served at getnodalia.com/tutoriales/.
const tutorials = JSON.parse(await readFile(path.join(root, 'data', 'tutorials.json'), 'utf8'));
const out = path.join(root, 'dist', 'portal');
// Products that used to live on their own subdomain. Their old Pages projects now only redirect here.
const legacySubdomains = ['vortia', 'vinilo', 'lienzo', 'nodalix'];

// Unique CSS URL per release prevents cached styles from breaking newer HTML layouts.
const cssDir = path.join(root, 'assets', 'css');
const cssSource = Buffer.from((await Promise.all((await readdir(cssDir)).filter((name) => name.endsWith('.css')).sort().map((name) => readFile(path.join(cssDir, name), 'utf8')))).join('\n'));
const cssHash = createHash('sha256').update(cssSource).digest('hex').slice(0, 12);
const cssFileName = `styles.${cssHash}.css`;
// Los SVG de marca y motion.js mantienen su nombre; el parámetro de versión evita que la caché sirva una versión anterior.
const assetVersion = async (name) => createHash('sha256').update(await readFile(path.join(root, 'assets', name))).digest('hex').slice(0, 10);
const wordmarkSrc = `/nodalia-wordmark.svg?v=${await assetVersion('nodalia-wordmark.svg')}`;
const wordmarkLightSrc = `/nodalia-wordmark-black.svg?v=${await assetVersion('nodalia-wordmark-black.svg')}`;
const brandImg = (w, h, lazy = false) => `<img class="logo-on-dark" src="${wordmarkSrc}" alt="Nodalia" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ''}/><img class="logo-on-light" src="${wordmarkLightSrc}" alt="Nodalia" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ''}/>`;
const faviconSrc = `/favicon.svg?v=${await assetVersion('favicon.svg')}`;
const faviconIcoSrc = `/favicon.ico?v=${await assetVersion('favicon.ico')}`;
const touchIconSrc = `/apple-touch-icon.png?v=${await assetVersion('apple-touch-icon.png')}`;
const compactMarkSrc = `/nodalia-mark.svg?v=${await assetVersion('nodalia-mark.svg')}`;
const figureVersions = Object.fromEntries(await Promise.all(Object.keys(cast).map(async (id) => [id, await assetVersion(`figures/${id}-760.webp`)])));
const i18nSrc = `/i18n.js?v=${await assetVersion('i18n.js')}`;
// Idioma de la página que se está generando. La plantilla se escribe en español; localize() traduce el resultado.
let locale = DEFAULT_LOCALE;
// Traducciones que necesitan los scripts del navegador de la página en curso (null en español).
let clientStrings = null;
const missing = {};
const atlasSrc = `/atlas.js?v=${await assetVersion('atlas.js')}`;
const themeSrc = `/theme.js?v=${await assetVersion('theme.js')}`;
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
const fontFiles = ["NodaliaArco-Regular-1250.woff2", "NodaliaArco-Medium-1250.woff2", "NodaliaArco-SemiBold-1250.woff2", "NodaliaArco-Bold-1250.woff2", "NodaliaArco-ExtraBold-1250.woff2", "NodaliaArcoMono-Medium-1250.woff2", "NodaliaArco-OFL.txt"];
// Activa las animaciones solo con JavaScript y sin reduced-motion; si motion.js no carga, el contenido vuelve a mostrarse.
const motionBoot = `<script>(function(d){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('js');setTimeout(function(){if(!window.__nodaliaMotion)d.classList.remove('js')},2500)})(document.documentElement)</script>`;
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
const tutorialBlock = (app) => (tutorials[app.id] ? `<section class="section tutorial-section" id="aprender"><div class="container"><div class="section-head"><h2>Aprende a usar ${e(app.name)}.</h2><p>Un recorrido por la aplicación real, paso a paso. Pulsa un paso para ir a ese momento del vídeo.</p></div>${tutorialLayout(app)}</div><script type="module" src="${tutorialSrc}"></script></section>` : '');
const faqSchema = (items) => ({'@type':'FAQPage',mainEntity:items.map(([q, a]) => ({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))});
const contactLink = (address) => A(`mailto:${address}`, `<bdi translate="no" dir="ltr">${e(address)}</bdi>`, 'text-link');
// Un correo por asunto, debajo del general.
const contactDirectory = () => `<dl class="contact-directory">${brand.contacts.map(([label, address]) => `<div><dt>${e(label)}</dt><dd>${contactLink(address)}</dd></div>`).join('')}</dl>`;
const faqBlock = (items) => `<section class="section faq-section" id="faq"><div class="container faq-layout">
  <div><h2>Preguntas frecuentes</h2><p>¿No encuentras tu duda? Escribe a ${contactLink(brand.support)}</p></div>
  <div class="faq">${items.map(([q, a]) => `<details class="faq-item"><summary>${e(q)}<span class="faq-mark" aria-hidden="true"></span></summary><p>${e(a)}</p></details>`).join('')}</div>
</div></section>`;
const table = (head, rows) => `<div class="table-wrap"><table class="table"><thead><tr>${head.map((h) => `<th scope="col">${e(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell, i) => (i === 0 ? `<th scope="row">${e(cell)}</th>` : `<td>${e(cell)}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const specCard = (app) => `<div class="spec-card"><div class="spec-card-head">${iconImg(app, 'spec-icon', 60)}<div><strong>${e(app.name)}</strong><span>${e(app.category)}</span></div></div><dl class="spec-list">${app.specs.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl></div>`;
const order = ['nodalix', 'brujula', 'vinilo', 'vortia', 'lienzo', 'forja', 'torno', 'pluma', 'luz', 'toma', 'anima', 'trama', 'pliego', 'pulso', 'agora', 'letra', 'celdas', 'lamina', 'papel', 'buzon', 'hito', 'codigo', 'orbe', 'relieve', 'onda', 'circuito', 'abaco'];
const byId = Object.fromEntries(apps.map((app) => [app.id, app]));
const ordered = order.map((id) => byId[id]);
// The tint each product uses on the portal (tabs, stacked cards), the same values as .product-card--<id>.
const cardRgb = { nodalix: '143,184,255', brujula: '95,217,161', vinilo: '185,168,255', vortia: '90,169,255', lienzo: '242,163,184', forja: '232,166,111', pluma: '255,154,87', letra: '108,182,236', celdas: '79,207,125', lamina: '238,125,157', torno: '227,182,90', toma: '234,111,198', anima: '175,173,241', trama: '199,165,242', agora: '92,194,191', pliego: '127,136,242', pulso: '158,219,101', papel: '172,180,193', luz: '255,178,61', buzon: '240,122,110', hito: '108,195,90', codigo: '43,202,169', orbe: '229,170,36', circuito: '222,173,35', abaco: '233,157,192', relieve: '214,154,95', onda: '80,206,214' };

const globe = svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.9 5.8 3.9 9s-1.3 6.2-3.9 9c-2.6-2.8-3.9-5.8-3.9-9S9.4 5.8 12 3z"/>');
const langSelect = (base) => `<details class="lang"><summary aria-label="Idioma">${globe}<span>${localeInfo(locale).short}</span></summary><ul>${locales.map(({ code, name }) => `<li><a href="${safeUrl(base + localePath(code).slice(1))}" hreflang="${localeInfo(code).tag}" lang="${localeInfo(code).tag}" data-lang="${code}"${code === locale ? ' aria-current="true"' : ''}>${name}</a></li>`).join('')}</ul></details>`;
// Antes de pintar: guarda el idioma elegido (?hl=) y, solo en la portada en español y sin elección previa, lleva al idioma del navegador.
const langBoot = () => `<script>(function(){try{var s=${JSON.stringify(localeCodes)},l=location,q=new URLSearchParams(l.search),h=q.get('hl'),k='nodalia-lang';function m(n){n=String(n||'').toLowerCase().replace('_','-');if(s.indexOf(n)!==-1)return n;var b=n.split('-')[0];if(b==='pt')return 'pt-br';if(b==='zh')return /hant|tw|hk|mo/.test(n)?'zh-hant':'zh-hans';if(b==='no'||b==='nn')return 'nb';if(b==='iw')return 'he';if(b==='in')return 'id';return s.indexOf(b)!==-1?b:null}if(h&&m(h)){localStorage.setItem(k,m(h));q.delete('hl');var r=q.toString();history.replaceState(null,'',l.pathname+(r?'?'+r:'')+l.hash)}var p=m(localStorage.getItem(k));if(!p&&!/bot|crawl|spider|slurp|lighthouse|preview/i.test(navigator.userAgent)){(navigator.languages||[navigator.language]).some(function(n){p=m(n);return !!p})}if(${JSON.stringify(locale)}==='es'&&p&&p!=='es'&&l.pathname==='/')l.replace('/'+p+'/'+l.search+l.hash)}catch(e){}})()</script>`;
// Tema: sigue al sistema hasta que se elige uno; la elección se guarda y se aplica antes de pintar.
const themeBoot = `<script>(function(){try{var t=localStorage.getItem('nodalia-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}})()</script>`;
const themeToggle = () => `<button type="button" class="theme-toggle" data-theme-toggle aria-label="Cambiar el tema" title="Cambiar el tema"><svg class="i theme-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/></svg><svg class="i theme-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg></button>`;

// ---------- Families, navigation, footer and the page shell ----------
const suiteList = families;
const suiteById = familyById;
const suiteUrl = (suite) => `${brand.portal}/${suite.id}/`;
const sponsorUrl = `${brand.portal}/sponsor/`;
const familyOf = (app) => families.find((family) => family.ids.includes(app.id));
const stageOf = (app) => statusWords[app.statusKind] || statusWords.early;

const chevronDown = svg('<path d="m6 9 6 6 6-6"/>');
const searchIcon = svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>');
const supportIcon = svg('<path d="M12 20.5 4.1 12.6a5.1 5.1 0 0 1 7.2-7.2l.7.7.7-.7a5.1 5.1 0 0 1 7.2 7.2Z"/>');
const burgerIcon = svg('<path d="M4 8h16M4 16h16"/>');
const closeIcon = svg('<path d="m6 6 12 12M18 6 6 18"/>');
const arrowRight = svg('<path d="M4 12h15M13 6l6 6-6 6"/>');

const megaColumn = (family) => `<div class="mega-col"><a class="mega-fam" href="${safeUrl(suiteUrl(family))}"><span>${e(family.label)}</span></a>
      <ul>${family.ids.map((id) => byId[id]).filter(Boolean).map((app) => `<li><a href="${safeUrl(app.url)}"><img src="${safeUrl(app.icon)}" alt="" width="22" height="22" loading="lazy" decoding="async"/><span translate="no">${e(app.name)}</span></a></li>`).join('')}${family.ids.length ? '' : `<li class="mega-note">${e(family.id === 'domotica' ? 'Nodalia Cards y más' : 'Vídeos y Studium')}</li>`}</ul></div>`;
const nav = (active = '', base = brand.portal + '/') => `<header class="topbar" data-topbar><div class="container bar">
  ${A(brand.portal, `${brandImg(118, 30)}<img class="brand-compact" src="${compactMarkSrc}" alt="Nodalia" width="30" height="30"/>`, 'brand')}
  <nav class="primary" aria-label="Navegación principal">
    <a class="navlink${active === 'catalogo' ? ' is-current' : ''}" href="${safeUrl(`${brand.portal}/aplicaciones/`)}" data-mega-trigger aria-controls="mega" aria-expanded="false">Aplicaciones${chevronDown}</a>
    ${A(byId.nodalix.url, 'Nodalix OS', `navlink${active === 'nodalix' ? ' is-current' : ''}`)}
    ${A(byId.launcher.url, 'Nodalia Launcher', `navlink${active === 'launcher' ? ' is-current' : ''}`)}
    ${A(`${brand.portal}/aprender/`, 'Aprender', `navlink${active === 'aprender' ? ' is-current' : ''}`)}
    ${A(`${brand.portal}/#comunidad`, 'Comunidad', 'navlink')}
  </nav>
  <div class="tools">
    <a class="support-link" href="${safeUrl(sponsorUrl)}" aria-label="Apoyar a Nodalia"${base === sponsorUrl ? ' aria-current="page"' : ''}>${supportIcon}<span>Apoyar a Nodalia</span></a>
    <a class="searchbtn" href="${safeUrl(`${brand.portal}/aplicaciones/`)}" data-search-open aria-label="Buscar" aria-keyshortcuts="Control+K Meta+K">${searchIcon}<span class="searchbtn-text">Buscar</span><kbd aria-hidden="true">⌘K</kbd></a>
    ${themeToggle()}${langSelect(base)}
    <a class="burger" href="${safeUrl(`${brand.portal}/aplicaciones/`)}" data-menu-open aria-label="Abrir el menú">${burgerIcon}</a>
  </div>
</div>
<div class="mega" id="mega" hidden><div class="container mega-inner">
  <div class="mega-grid">${families.map(megaColumn).join('')}</div>
  <div class="mega-foot">${A(`${brand.portal}/aplicaciones/`, `Catálogo completo`, 'text-link')}${A(`${brand.portal}/estado/`, 'Novedades y estado', 'text-link')}${A(byId.launcher.url, 'Descargar Nodalia Launcher', 'text-link')}${A(brand.github, `${icon.github}GitHub`, 'text-link', true)}</div>
</div></div></header>`;

// Full-screen menu for small screens: families fold open, the rest are large links.
const drawer = () => `<dialog class="drawer" id="drawer" aria-label="Menú"><div class="drawer-bar">${A(brand.portal, brandImg(118, 30), 'brand')}<button type="button" class="burger" data-menu-close aria-label="Cerrar el menú">${closeIcon}</button></div>
  <nav class="drawer-nav" aria-label="Menú">
    ${A(`${brand.portal}/aplicaciones/`, `Todas las aplicaciones`, 'drawer-main')}
    ${A(sponsorUrl, `Apoyar a Nodalia ${supportIcon}`, 'drawer-main drawer-support')}
    ${families.map((family) => `<details class="drawer-fam"><summary>${e(family.label)}${chevronDown}</summary><ul>${family.ids.map((id) => byId[id]).filter(Boolean).map((app) => `<li><a href="${safeUrl(app.url)}"><img src="${safeUrl(app.icon)}" alt="" width="28" height="28" loading="lazy" decoding="async"/><span translate="no">${e(app.name)}</span></a></li>`).join('')}<li><a class="drawer-all" href="${safeUrl(suiteUrl(family))}">Ver la familia</a></li></ul></details>`).join('')}
    <div class="drawer-more">${A(byId.nodalix.url, 'Nodalix OS')}${A(byId.launcher.url, 'Nodalia Launcher')}${A(`${brand.portal}/aprender/`, 'Aprender')}${A(`${brand.portal}/estado/`, 'Novedades y estado')}${A(`${brand.portal}/#comunidad`, 'Comunidad')}${A(brand.github, 'GitHub', '', true)}</div>
  </nav></dialog>`;

// The search palette reads its entries from this list, which the page translates like any other text.
const searchSource = () => `<ul class="search-source" hidden>${[
  ...apps.map((app) => {
    const family = familyOf(app);
    const words = (intents.find((item) => item.app === app.id)?.words || '');
    return `<li data-w="${e(`${app.name} ${app.category} ${words}`.toLowerCase())}" data-k="app"><a href="${safeUrl(app.url)}"><img src="${safeUrl(app.icon)}" alt="" width="32" height="32" loading="lazy" decoding="async"/><b translate="no">${e(app.name)}</b><span>${e(headlines[app.id] || app.tagline || '')}</span><i>${e(family ? family.label : app.category)}</i></a></li>`;
  }),
  ...families.map((family) => `<li data-w="${e(`${family.label} familia ${family.blurb}`.toLowerCase())}" data-k="family"><a href="${safeUrl(suiteUrl(family))}"><b>${e(family.label)}</b><span>${e(family.blurb)}</span><i>Familia</i></a></li>`),
  `<li data-w="descargas descargar instalar launcher download" data-k="page"><a href="${safeUrl(byId.launcher.url)}"><b>Descargas</b><span>Instala todo con Nodalia Launcher</span><i>Página</i></a></li>`,
  `<li data-w="novedades estado versiones news status releases" data-k="page"><a href="${safeUrl(`${brand.portal}/estado/`)}"><b>Novedades y estado</b><span>Versión y estado real de cada producto</span><i>Página</i></a></li>`,
  `<li data-w="home assistant domótica nodalia cards hacs" data-k="page"><a href="${safeUrl(`${brand.portal}/domotica/`)}"><b>Home Assistant</b><span>Nodalia Cards y componentes para paneles</span><i>Página</i></a></li>`,
  `<li data-w="github código fuente comunidad contribuir issues" data-k="page"><a href="${safeUrl(brand.github)}" target="_blank" rel="noopener noreferrer"><b>GitHub</b><span>Código fuente y seguimiento del desarrollo</span><i>Página</i></a></li>`,
].join('')}</ul>`;
const searchDialog = () => `<dialog class="search" id="search" aria-label="Buscar en Nodalia"><div class="search-box">${searchIcon}<label class="visually-hidden" for="search-q">Buscar en Nodalia</label><input id="search-q" type="search" placeholder="Una aplicación, o lo que quieres hacer" autocomplete="off" spellcheck="false" enterkeyhint="go"/><button type="button" class="search-close" data-search-close aria-label="Cerrar la búsqueda">Esc</button></div>
  <ul class="search-hits" role="listbox" aria-label="Resultados"></ul><p class="search-empty" hidden>Nada coincide. Prueba con otra palabra.</p>
  <p class="search-hint">Busca por nombre, por familia o por lo que quieres hacer</p>${searchSource()}</dialog>`;

// Nine of the cast look over the footer, a different group on each page.
const footerCast = (base) => {
  const everyone = rows.flat();
  const start = [...base].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);
  const group = Array.from({ length: 9 }, (_, i) => everyone[(start + i * 7) % everyone.length]);
  return `<div class="footer-cast" aria-hidden="true"><ul>${group.map((id) => `<li>${figure(id, '(max-width: 760px) 27vw, 14vw')}</li>`).join('')}</ul></div>`;
};
const footer = (base) => `${footerCast(base)}<footer class="footer"><div class="container">
  <div class="footer-top">
    <div class="footer-about"><a class="brand" href="${safeUrl(brand.portal)}">${brandImg(133, 34, true)}</a>
      <p>Software independiente desarrollado en público: un sistema operativo Linux, aplicaciones de escritorio y componentes para Home Assistant.</p>
      <nav class="social" aria-label="Redes sociales">${[['Instagram', brand.instagram, icon.instagram], ['X', brand.x, icon.x], ['GitHub', brand.github, icon.github]].map(([name, url, glyph]) => `<a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer" aria-label="${e(name)}">${glyph}</a>`).join('')}</nav></div>
    <div class="footer-col"><h2>Recursos</h2><nav class="footer-links" aria-label="Recursos">
      ${A(`${brand.portal}/aplicaciones/`, 'Catálogo de aplicaciones')}
      ${A(byId.launcher.url, 'Descargas')}
      ${A(`${brand.portal}/aprender/`, 'Aprender')}
      ${A(`${brand.portal}/estado/`, 'Novedades y estado')}
      ${A(`${brand.portal}/#faq`, 'Preguntas frecuentes')}
    </nav></div>
    <div class="footer-col"><h2>Comunidad</h2><nav class="footer-links" aria-label="Comunidad">
      ${A(brand.github, 'GitHub', '', true)}
      ${A(`${brand.portal}/#autor`, 'Sobre el autor')}
      ${A(`mailto:${brand.email}`, 'Contacto')}
      ${A(sponsorUrl, 'Apoyar a Nodalia')}
    </nav></div>
    <div class="footer-col"><h2>Home Assistant</h2><nav class="footer-links" aria-label="Home Assistant">
      ${A(repoUrl(site.ecosystem.featured.repo), e(site.ecosystem.featured.name), '', true)}
      ${site.ecosystem.more.slice(0, 2).map(([name, repo]) => A(repoUrl(repo), e(name), '', true)).join('')}
    </nav></div>
  </div>
  <nav class="footer-products" aria-label="Productos"><h2>Productos</h2><div class="footer-suites">
    ${families.map((family) => `<div class="footer-suite"><h3>${A(suiteUrl(family), e(family.label))}</h3><div class="footer-links">${family.ids.map((id) => byId[id]).filter(Boolean).map((app) => A(app.url, e(app.name))).join('')}</div></div>`).join('')}
  </div></nav>
  <div class="footer-meta"><span>© <span>${new Date().getUTCFullYear()}</span> Nodalia. Creado por ${A(site.author.website, e(site.author.name), '', true)}</span><span>Sin cookies ni analítica propia.</span></div>
</div></footer>`;

const shell = ({title, description, canonical, content, accent = '', preview = '', previewAlt = '', active = '', schema = null, scripts = '', page = ''}) => `<!doctype html>
<html lang="${localeInfo(locale).tag}" data-locale="${locale}"${localeInfo(locale).rtl ? ' dir="rtl"' : ''}><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="nodalia-built-at" content="${builtAt}"/>
<meta name="theme-color" content="${palette(accent || DEFAULT_HUE).light.bg}" media="(prefers-color-scheme: light)"/><meta name="theme-color" content="${palette(accent || DEFAULT_HUE).dark.bg}" media="(prefers-color-scheme: dark)"/><meta name="color-scheme" content="light dark"/>
<title>${e(title)}</title><meta name="description" content="${e(description)}"/>
<link rel="canonical" href="${safeUrl(canonical + localePath(locale).slice(1))}"/>
${locales.map(({ code }) => `<link rel="alternate" hreflang="${localeInfo(code).tag}" href="${safeUrl(canonical + localePath(code).slice(1))}"/>`).join('')}<link rel="alternate" hreflang="x-default" href="${safeUrl(canonical)}"/>
<meta property="og:type" content="website"/><meta property="og:site_name" content="Nodalia"/><meta property="og:locale" content="${locales.find(({ code }) => code === locale).og}"/>
<meta property="og:title" content="${e(title)}"/>
<meta property="og:description" content="${e(description)}"/><meta property="og:url" content="${safeUrl(canonical + localePath(locale).slice(1))}"/>
${preview ? `<meta property="og:image" content="${safeUrl(preview)}"/>${previewAlt ? `<meta property="og:image:alt" content="${e(previewAlt)}"/>` : ''}` : ''}
<meta name="twitter:card" content="${preview ? 'summary_large_image' : 'summary'}"/>
<link rel="icon" href="${faviconIcoSrc}" sizes="16x16 32x32 48x48 64x64 128x128 256x256"/>
<link rel="icon" type="image/svg+xml" href="${faviconSrc}" sizes="any"/>
<link rel="apple-touch-icon" href="${touchIconSrc}" sizes="180x180"/>
<link rel="preconnect" href="https://raw.githubusercontent.com" crossorigin/>
<link rel="preload" href="/fonts/NodaliaArco-ExtraBold-1250.woff2" as="font" type="font/woff2" crossorigin/>
<link rel="preload" href="/fonts/NodaliaArco-Regular-1250.woff2" as="font" type="font/woff2" crossorigin/>
<link rel="stylesheet" href="/${cssFileName}"/>
${themeBoot}${langBoot()}${motionBoot}
${clientStrings ? `<script type="application/json" id="i18n">${JSON.stringify(clientStrings).replaceAll('<', '\\u003c')}</script>` : ''}
${schema ? jsonLd({'@context':'https://schema.org','@graph':[].concat(schema)}) : ''}
</head><body class="${e([`accent-${accent || DEFAULT_HUE}`, page ? `page-${page}` : ''].filter(Boolean).join(' '))}"><a class="visually-hidden" href="#contenido">Saltar al contenido</a>
${nav(active, canonical)}<main id="contenido">${content}</main>${footer(canonical)}${drawer()}${searchDialog()}<script type="module" src="${themeSrc}"></script><script type="module" src="${atlasSrc}"></script>${scripts}</body></html>`;

const headlines = {nodalix:'Tu ordenador. Con otra perspectiva.',brujula:'Tu rumbo en la web.',vortia:'Ingeniería de fluidos sin cajas negras.',vinilo:'Escucha como tú quieras.',lienzo:'Un espacio para crear.',forja:'Del primer trazo al plano.',pluma:'Cada curva, en su sitio.',letra:'Escribe sin distracciones.',celdas:'Tus números, en orden.',lamina:'Cuenta tu historia.',torno:'Cada pieza, paso a paso.',toma:'Cada corte, en su fotograma.',anima:'Cada dibujo, en movimiento.',trama:'Cada pantalla, bien tejida.',agora:'Tu equipo, en tu servidor.',pliego:'Cada página, en su retícula.',pulso:'Cada fotograma, con ritmo.',luz:'Cada foto, con su luz.',papel:'Cada página, en su sitio.',buzon:'Tu correo, en orden.',hito:'Cada tarea, hacia su hito.',codigo:'Escribe código sin esperas.',orbe:'Construye tu juego, nodo a nodo.',relieve:'Dale forma en tres dimensiones.',onda:'Tu sonido, pista a pista.',circuito:'Cada circuito, a la vista.',abaco:'Los números de tu proyecto, en orden.'};
headlines.lumbre = 'Modelos de IA, en tu propio equipo.';
headlines.launcher = 'Todas las apps, desde un solo sitio.';

// ---------- Shared pieces of the pages ----------
const previewUrl = (app, i = 0) => safeUrl(app.previews[i][0]);
const statusMark = (app) => `<span class="status" data-kind="${e(app.statusKind)}">${e(stageOf(app)[0])}</span>`;
const versionTag = (app) => { const release = releases[app.repoName]; return release ? `<b class="ver" data-release="${e(app.repoName)}">${e(release.tag_name)}</b>` : ''; };
const osOf = (app) => platformsOf(app).map((os) => ({ linux: 'Linux', mac: 'macOS', windows: 'Windows' })[os]);
const secHead = (title, text = '') => `<header class="sec-head"><h2>${title}</h2>${text ? `<p class="sec-lede">${e(text)}</p>` : ''}</header>`;
// Text as the current language shows it, for the few places that measure it.
const inLocale = (text) => dictionaries[locale]?.[text] ?? text;
// Display type set to fill the width of its .fit-box, whatever the word and the language.
const fitted = (tag, text, { cls = '', tall, tallPhone, attrs = '' } = {}) => `<div class="fit-box"><${tag} class="fit ${cls}" style="${fit(inLocale(text), tall, tallPhone)}"${attrs}>${e(text)}</${tag}></div>`;

// ---------- The cast ----------
const figureSrc = (id, width) => safeUrl(`${brand.portal}/figures/${id}-${width}.webp?v=${figureVersions[id]}`);
const figure = (id, sizes, { eager = false, cls = '' } = {}) => `<img class="figure ${cls}" src="${figureSrc(id, 320)}" srcset="${figureSrc(id, 320)} 320w, ${figureSrc(id, 760)} 760w" sizes="${sizes}" alt="" width="760" height="${cast[id].height}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"/>`;
const sitter = (id) => (cast[id].name ? `<span class="sitter" translate="no"><span>${e(cast[id].name)}</span>${cast[id].years ? ` <span>${e(cast[id].years)}</span>` : ''}</span>` : '');

// Everyone together, standing behind the counter of the home page. Each one is the link to their app.
const crowd = () => {
  const everyone = rows.flat();
  const place = rows.flatMap((ids, row) => ids.map((id, i) => ({ x: 50 + (i - (ids.length - 1) / 2) * 11.2 * Math.min(1, 9 / ids.length), y: (rows.length - 1 - row) * 7.5, w: [14.6, 15.4, 16.4][row] * cast[id].scale, z: row + 1 })));
  return `<ul class="crowd" aria-label="Aplicaciones">${everyone.map((id, i) => {
    const app = byId[id];
    const { x, y, w, z } = place[i];
    // Five rows on a phone; the extra ones go to the rows at the back.
    let row = 0, col = i;
    const count = (r) => Math.floor(everyone.length / 5) + (r < everyone.length % 5 ? 1 : 0);
    while (col >= count(row)) col -= count(row++);
    const phone = `--mx:${((col + 0.5) / count(row)) * 86 + 7 + (row % 2 ? 4.3 : -4.3)};--my:${(4 - row) * 14.5};--mw:${(27 * cast[id].scale).toFixed(1)};--mz:${row + 1}`;
    return `<li style="--x:${x.toFixed(2)};--y:${y.toFixed(2)};--w:${w.toFixed(2)};--z:${z};${phone};--i:${i}" data-f="${e(familyOf(app)?.id || '')}"><a href="${safeUrl(app.url)}">${figure(id, '(max-width: 760px) 30vw, 17vw', { eager: true })}<span class="crowd-tag"><b translate="no">${e(app.name)}</b>${sitter(id)}</span></a></li>`;
  }).join('')}</ul>`;
};

// A family standing in a row, each with the name of their app at their feet.
const trouper = (app) => `<li class="trouper"><a href="${safeUrl(app.url)}"><span class="trouper-stage">${figure(app.id, '(max-width: 760px) 46vw, 280px', { cls: cast[app.id].name ? '' : 'figure--mark' })}</span><b class="trouper-name" translate="no">${e(app.name)}</b><span class="trouper-line">${e(headlines[app.id] || '')}</span><span class="trouper-meta">${statusMark(app)}${versionTag(app)}</span></a></li>`;
const troupe = (members) => `<ul class="troupe" data-n="${members.length}">${members.map(trouper).join('')}</ul>`;

function chapterBody(family) {
  const members = family.ids.map((id) => byId[id]).filter(Boolean);
  if (members.length) return troupe(members);
  if (family.id === 'domotica') {
    const eco = site.ecosystem;
    return `<ul class="big-list">${[eco.featured, ...eco.more.map(([name, repo, text]) => ({ name, repo, headline: text }))].map(({ name, repo, headline }) => `<li><a href="${safeUrl(repoUrl(repo))}" target="_blank" rel="noopener noreferrer"><b translate="no">${e(name)}</b><span>${e(headline)}</span>${icon.arrow}</a></li>`).join('')}</ul>`;
  }
  return `<ul class="reels">${learnList().map((app) => `<li><a href="${safeUrl(`${brand.portal}/aprender/#${app.id}-video`)}"><img src="${tutorialFile(app.id, 'jpg')}" alt="" width="640" height="400" loading="lazy" decoding="async"/><b translate="no">${e(app.name)}</b><span class="reel-time">${icon.play}${clock(tutorials[app.id].seconds)}</span></a></li>`).join('')}</ul>`;
}
// Each family has its own colour, and the page takes it while that family is on screen (atlas.js).
const chapter = (family) => `<article class="chapter accent-${e(family.hue)}" id="${e(family.id)}" data-hue="${e(family.hue)}" aria-labelledby="h-${e(family.id)}"><div class="container">
  ${fitted('h2', family.label, { cls: 'ch-title', tall: 20, attrs: ` id="h-${e(family.id)}"` })}
  <div class="ch-copy"><p class="ch-lead">${e(family.title)}</p><div><p>${e(family.trait)}</p>${A(suiteUrl(family), `Ver ${e(family.label)}`, 'text-link')}</div></div>
  ${chapterBody(family)}
</div></article>`;

const compareSection = () => {
  const pair = ['lienzo', 'toma', 'torno'].map((id) => byId[id]);
  return `<section class="compare-sec accent-indigo" id="temas" data-hue="indigo"><div class="container">
  ${secHead('Claro u oscuro, la misma aplicación.', 'Arrastra el control para pasar de un tema a otro. Son capturas de las aplicaciones en marcha, no maquetas. Esta web hace lo mismo y sigue a tu sistema.')}
  <div class="compare" data-compare>
    <div class="compare-tabs" role="tablist" aria-label="Aplicación de ejemplo">${pair.map((app, i) => `<button type="button" role="tab" class="compare-tab" aria-selected="${i === 0}" data-app="${e(app.id)}"><span translate="no">${e(app.name)}</span></button>`).join('')}</div>
    ${pair.map((app, i) => `<figure class="compare-frame" data-app="${e(app.id)}"${i ? ' hidden' : ''} style="--pos:50%"><div class="compare-stage"><img class="cmp-dark" src="${previewUrl(app, 0)}" alt="${e(app.previews[0][1])}" loading="lazy" decoding="async"/><img class="cmp-light" src="${previewUrl(app, 1)}" alt="${e(app.previews[1][1])}" loading="lazy" decoding="async"/><span class="cmp-rule" aria-hidden="true"></span><input class="cmp-range" type="range" min="0" max="100" value="50" aria-label="Comparar el tema claro y el oscuro de ${e(app.name)}"/></div><figcaption><span>Oscuro · Claro</span>${A(app.url, `Conocer ${e(app.name)}`, 'text-link')}</figcaption></figure>`).join('')}
  </div>
</div></section>`;
};

const needsSection = () => `<section class="needs accent-gold" id="necesidades" data-hue="gold"><div class="container needs-grid">
  <div class="needs-main">${secHead('¿Qué necesitas hacer?', 'Elige lo que quieres conseguir y te llevamos a la aplicación que lo hace hoy.')}
  <ul class="need-list">${needs.map(({ label, app: id }, i) => { const app = byId[id]; return `<li><a href="${safeUrl(app.url)}" data-need="${i}"><span class="need-q">${e(label)}</span><span class="need-to" translate="no">${e(app.name)}</span></a></li>`; }).join('')}</ul></div>
  <div class="need-stage" aria-hidden="true">${needs.map(({ app: id }, i) => `<figure data-need="${i}"${i ? '' : ' class="is-on"'}>${figure(id, '40vw')}<figcaption>${sitter(id)}</figcaption></figure>`).join('')}</div>
</div></section>`;

const ecosystemSection = () => `<section class="eco accent-aqua" id="ecosistema" data-hue="aqua"><div class="container">
  ${secHead('Piezas que se reconocen entre sí.', 'Separamos lo que ya funciona de lo que todavía es un plan. Los avances de integración se miden con pruebas que recorren las dos aplicaciones.')}
  <div class="eco-grid">
    <div class="eco-cols">
      <div class="eco-col"><h3><span class="status" data-kind="active">Hoy</span></h3><ul>
        <li>Nodalia Launcher instala, actualiza y abre todas las aplicaciones.</li>
        <li>Dentro de cada familia, mismo inicio, mismas preferencias y mismos atajos.</li>
        <li>Hito envía avisos firmados de tareas a los canales de Ágora.</li>
        <li>Ágora muestra tus proyectos y tareas de Hito, solo en lectura.</li>
        <li>Nodalia Cards lleva el mismo diseño a tus paneles de Home Assistant.</li></ul></div>
      <div class="eco-col"><h3><span class="status" data-kind="soon">En el plan</span></h3><ul>
        <li>Crear una tarea de Hito desde un mensaje de Ágora.</li>
        <li>Una sola cuenta y una sola verificación en dos pasos para Ágora y Hito.</li>
        <li>Un registro de actividad común.</li>
        <li>Un estado de «no molestar» compartido entre aplicaciones.</li></ul></div>
    </div>
  </div>
</div></section>`;

const osSection = () => {
  const nodalix = byId.nodalix;
  const specs = [['Base', 'Arch Linux'], ['Escritorio', 'GNOME · Wayland'], ['Arquitectura', 'x86_64 · BIOS / UEFI'], ['Teléfono', 'Phone Link para iPhone'], ['Instalación', 'ISO verificada con SHA-256']];
  return `<section class="os accent-blue" id="nodalix" data-hue="blue"><div class="container os-grid">
  <div class="os-copy">${iconImg(nodalix, 'os-icon', 80)}
    <h2>El sistema operativo también cuenta.</h2>
    <p class="lede">Un escritorio GNOME sobre Arch Linux desarrollado como un solo sistema: instalador y actualizador propios, paquetes ajustados a tu procesador e integración con iPhone desde el primer arranque.</p>
    <dl class="os-specs">${specs.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
    <p class="os-note">${icon.alert}<span>La ISO actual no arranca con Secure Boot activado y necesita Internet durante la instalación. Haz una copia de seguridad antes de instalar.</span></p>
    <div class="actions">${A(nodalix.url, `Conocer Nodalix OS`, 'btn btn-primary')}${A(`${nodalix.url}#descargas`, 'Descargar la ISO', 'btn btn-secondary')}</div></div>
  <figure class="os-shot">${nodalix.previews.length ? `<img src="${previewUrl(nodalix)}" alt="${e(nodalix.previews[0][1])}" loading="lazy" decoding="async"/>` : ''}<figcaption>Captura publicada por el proyecto</figcaption></figure>
</div></section>`;
};

const principles = [
  ['Código abierto.', 'El desarrollo, las incidencias y las versiones se pueden seguir directamente en GitHub.'],
  ['Diseñado para escritorio.', 'Herramientas pensadas para el ordenador, no simples envoltorios web.'],
  ['Sin promesas vacías.', 'El estado de cada proyecto y sus limitaciones se explican antes de descargarlo.'],
  ['Sin rastreadores.', 'Esta web no usa cookies ni analítica. Tu tema y tu idioma se guardan solo en tu navegador.'],
];
const philosophySection = () => `<section class="philosophy accent-lime" id="principios" data-hue="lime"><div class="container">
  ${secHead('Cómo hacemos software.')}
  <ol class="principles">${principles.map(([h, d]) => `<li><h3>${e(h)}</h3><p>${e(d)}</p></li>`).join('')}</ol>
</div></section>`;

const licenseCounts = () => {
  const counts = new Map();
  for (const app of apps) if (app.license) counts.set(app.license, (counts.get(app.license) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
};
const communitySection = () => {
  const author = site.author;
  return `<section class="community accent-lime" id="comunidad" data-hue="lime"><div class="container">
  ${secHead('Se hace en público.', 'Cada aplicación tiene su repositorio abierto, con su código, sus versiones y sus incidencias. Esto es lo que hay, sin adornos.')}
  <div class="community-grid">
    <div class="licences"><h3>Licencias de las aplicaciones</h3><ul>${licenseCounts().map(([name, n]) => `<li><span class="lic-n">${n}</span><span translate="no">${e(name)}</span></li>`).join('')}</ul></div>
    <div class="community-links">
      ${A(brand.github, `${icon.github}Organización en GitHub`, 'btn btn-primary', true)}
      ${A(`${brand.github}/foundation`, 'Estándares de ingeniería', 'btn btn-secondary', true)}
      ${A(`mailto:${brand.email}`, 'Escribir al equipo', 'btn btn-secondary')}
      ${A(sponsorUrl, 'Apoyar a Nodalia', 'btn btn-secondary')}
    </div>
    <div class="author" id="autor"><span class="author-av"><span aria-hidden="true" translate="no">${e(author.name.split(" ").filter((w, i, all) => i === 0 || i === all.length - 1).map((w) => w[0]).join(""))}</span><img src="${safeUrl(author.avatar)}" alt="Retrato de ${e(author.name)}" width="96" height="96" loading="lazy" decoding="async"/></span>
      <div><strong>${e(author.name)}</strong><span>${e(author.role)}</span><p>${e(author.bio[0])}</p>${A(author.website, `danielmigueltejedor.com`, 'text-link', true)}<br/>${contactLink(brand.founder)}</div></div>
  </div>
</div></section>`;
};

// ---------- Home ----------
async function home() {
  return shell({
    title: 'Nodalia — Tecnología con oficio.',
    description: 'En Nodalia desarrollamos software libre y herramientas de ingeniería. Queremos llevar ese trabajo al hardware y a la aeronáutica.',
    canonical: brand.portal + '/',
    preview: byId.vinilo.previews[0][0],
    previewAlt: byId.vinilo.previews[0][1],
    active: 'portal',
    page: 'home',
    scripts: `<script type="module" src="/releases.js?v=${await assetVersion('releases.js')}"></script>`,
    schema: [{'@type':'Organization',name:brand.name,url:brand.portal,logo:`${brand.portal}/logo.svg`,email:brand.email,sameAs:[brand.github, brand.instagram, brand.x],founder:{'@type':'Person',name:site.author.name,url:site.author.website,sameAs:[brand.github]}}, faqSchema(site.faq)],
    content: `<section class="hero" id="inicio" data-hue="${DEFAULT_HUE}">
      <div class="container">${fitted('h1', 'Tecnología con oficio.', { cls: 'hero-title', tall: 24 })}</div>
      <div class="hero-crowd">${crowd()}</div>
      <div class="counter"><div class="container">
        <nav class="disciplines" aria-label="Nodalia">
          <a href="${brand.portal}/aplicaciones/">Software</a>
          <a href="${brand.portal}/ingenieria/">Ingeniería</a>
          <a href="mailto:research@getnodalia.com">Hardware</a>
          <a href="mailto:aerospace@getnodalia.com">Aeronáutica</a>
        </nav>
        <div class="counter-row"><p class="lede">En Nodalia desarrollamos software libre y herramientas de ingeniería. Queremos llevar ese trabajo al hardware y a la aeronáutica.</p>
        <div class="counter-actions"><div class="actions hero-actions">${A(`${brand.portal}/aplicaciones/`, `Explorar aplicaciones`, 'btn btn-primary')}${launcherHeroButton()}</div>${launcherHeroDetail()}</div></div>
        <nav class="hero-families" aria-label="Familias">${families.map((family) => `<a href="${safeUrl(suiteUrl(family))}" data-family="${e(family.id)}" data-family-hue="${e(family.hue)}">${e(family.label)}</a>`).join('')}</nav>
      </div></div></section>
    <section class="manifesto" id="familias" data-hue="${DEFAULT_HUE}"><div class="container"><h2>Cada aplicación lleva la cara de alguien que abrió camino en su oficio.</h2><p class="sec-lede">Cada familia comparte diseño, atajos y piezas. Cada aplicación dice su estado real antes de que descargues nada.</p></div></section>
    ${families.map(chapter).join('')}
    ${compareSection()}
    ${needsSection()}
    ${ecosystemSection()}
    ${osSection()}
    ${philosophySection()}
    ${communitySection()}
    <div class="accent-aqua" data-hue="aqua">${faqBlock(site.faq)}</div>
    <section class="contact" data-hue="${DEFAULT_HUE}"><div class="container"><p class="contact-lead">¿Una duda, una idea o un fallo que contar?</p><div class="fit-box"><a class="contact-mail fit" style="${fit(brand.email, 13, 13)}" href="${safeUrl(`mailto:${brand.email}`)}" translate="no">${e(brand.email)}</a></div>${contactDirectory()}</div></section>`,
  });
}


// ---------- Catalogue, family pages and status ----------
const catCard = (app) => {
  const family = familyOf(app);
  return `<li class="cat-card" data-f="${e(family ? family.id : '')}" data-s="${e(app.statusKind)}" data-os="${e(platformsOf(app).join(' '))}" data-w="${e(`${app.name} ${app.category} ${intents.find((item) => item.app === app.id)?.words || ''}`.toLowerCase())}"><a href="${safeUrl(app.url)}">
    <span class="trouper-stage">${figure(app.id, '(max-width: 760px) 46vw, 260px', { cls: cast[app.id].name ? '' : 'figure--mark' })}</span>
    <span class="cat-name" translate="no">${e(app.name)}</span>
    <span class="cat-line">${e(headlines[app.id] || '')}</span>
    <span class="cat-meta">${statusMark(app)}${versionTag(app)}</span>
    <span class="cat-os">${osOf(app).map((name) => `<i>${e(name)}</i>`).join('')}</span></a></li>`;
};
async function catalogue() {
  return shell({
    title: 'Aplicaciones — Nodalia',
    description: 'Todas las aplicaciones de Nodalia en un solo catálogo: busca por nombre o por lo que quieres hacer y filtra por familia, sistema operativo y estado.',
    canonical: `${brand.portal}/aplicaciones/`,
    active: 'catalogo',
    page: 'catalogue',
    scripts: `<script type="module" src="/releases.js?v=${await assetVersion('releases.js')}"></script>`,
    schema: [{'@type':'CollectionPage',name:'Aplicaciones — Nodalia',url:`${brand.portal}/aplicaciones/`,mainEntity:{'@type':'ItemList',itemListElement:apps.map((app, i) => ({'@type':'ListItem',position:i + 1,url:app.url,name:app.name}))}}],
    content: `<section class="page-head"><div class="container"><nav class="crumbs" aria-label="Ruta de navegación">${A(brand.portal, 'Nodalia')}<span aria-hidden="true">/</span><span aria-current="page">Aplicaciones</span></nav>
      ${fitted('h1', 'Todas las aplicaciones.', { cls: 'page-title', tall: 15 })}<p class="lede">Busca por nombre o por lo que quieres hacer. Cada ficha dice su estado real: ninguna promete más de lo que hoy hace.</p></div></section>
    <section class="cat" id="catalogo"><div class="container">
      <form class="filters" data-filters role="search" aria-label="Filtrar aplicaciones" onsubmit="return false">
        <label class="f-search"><span class="visually-hidden">Buscar</span>${searchIcon}<input type="search" id="cat-q" name="q" placeholder="Foto, plano, presentación…" autocomplete="off" spellcheck="false"/></label>
        <label class="f-sel"><span>Familia</span><select name="f"><option value="">Todas</option>${families.filter((family) => family.ids.length).map((family) => `<option value="${e(family.id)}">${e(family.label)}</option>`).join('')}</select></label>
        <label class="f-sel"><span>Sistema</span><select name="os"><option value="">Todos</option><option value="linux">Linux</option><option value="mac">macOS</option><option value="windows">Windows</option></select></label>
        <label class="f-sel"><span>Estado</span><select name="s"><option value="">Todos</option>${Object.entries(statusWords).map(([kind, [word]]) => `<option value="${e(kind)}">${e(word)}</option>`).join('')}</select></label>
        <button type="reset" class="btn btn-sm btn-secondary">Quitar filtros</button>
      </form>
      <p class="cat-count" role="status" aria-live="polite"><span data-count>${apps.length}</span> <span>aplicaciones</span></p>
      <ul class="cat-grid">${[...families.flatMap((family) => family.ids.map((id) => byId[id]).filter(Boolean)), ...apps.filter((app) => !familyOf(app))].map(catCard).join('')}</ul>
      <p class="cat-none" hidden>Ninguna aplicación coincide con esos filtros.</p>
    </div></section>`,
  });
}

async function statusPage() {
  const rows = [...apps].sort((a, b) => String(releases[b.repoName]?.published_at || '').localeCompare(String(releases[a.repoName]?.published_at || '')));
  return shell({
    title: 'Novedades y estado — Nodalia',
    description: 'La última versión publicada y el estado real de cada producto de Nodalia, leídos de GitHub Releases.',
    canonical: `${brand.portal}/estado/`,
    active: 'estado',
    page: 'status',
    scripts: `<script type="module" src="/releases.js?v=${await assetVersion('releases.js')}"></script>`,
    content: `<section class="page-head"><div class="container"><nav class="crumbs" aria-label="Ruta de navegación">${A(brand.portal, 'Nodalia')}<span aria-hidden="true">/</span><span aria-current="page">Novedades y estado</span></nav>
      ${fitted('h1', 'Novedades y estado.', { cls: 'page-title', tall: 15 })}<p class="lede">Las versiones más recientes, ordenadas por fecha de publicación, y qué significa el estado de cada producto. Los datos salen de GitHub Releases al generar la web y se actualizan en tu navegador.</p></div></section>
    <section class="section"><div class="container">
      <dl class="legend">${Object.values(statusWords).map(([word, text]) => `<div><dt><span class="status" data-kind="${e(Object.keys(statusWords).find((key) => statusWords[key][0] === word))}">${e(word)}</span></dt><dd>${e(text)}</dd></div>`).join('')}</dl>
      <div class="table-wrap"><table class="table table-status"><thead><tr><th scope="col">Producto</th><th scope="col">Estado</th><th scope="col">Última versión</th><th scope="col">Publicada</th></tr></thead><tbody>
      ${rows.map((app) => { const release = releases[app.repoName]; return `<tr><th scope="row"><a class="inline-app" href="${safeUrl(app.url)}"><img src="${safeUrl(app.icon)}" alt="" width="28" height="28" loading="lazy" decoding="async"/><span translate="no">${e(app.name)}</span></a></th><td>${e(app.status)}</td><td>${release ? `<a href="${safeUrl(release.html_url)}" target="_blank" rel="noopener noreferrer" data-release="${e(app.repoName)}" translate="no">${e(release.tag_name)}</a>` : '—'}</td><td translate="no">${e(release?.published_at?.slice(0, 10) || '—')}</td></tr>`; }).join('')}
      </tbody></table></div>
    </div></section>`,
  });
}

// A family page: its plate, what its apps share, one row per app, then whatever has no app of its own.
const featureRow = (app) => `<article class="feature-row" id="${e(app.id)}"><a class="fr-shot" href="${safeUrl(app.url)}" tabindex="-1" aria-hidden="true"><img src="${previewUrl(app)}" alt="${e(app.previews[0][1])}" loading="lazy" decoding="async"/></a>
    <div class="fr-copy"><h3 translate="no">${e(app.name)}</h3><p class="fr-line">${e(headlines[app.id] || '')}</p><p>${e(app.description)}</p>
      <p class="fr-meta">${statusMark(app)}${versionTag(app)}<span>${e(app.platforms)}</span></p>
      <div class="actions">${A(app.url, `Conocer ${e(app.name)}`, 'btn btn-primary')}</div></div></article>`;
const learnList = () => ordered.filter((app) => tutorials[app.id]);
function familyExtras(family) {
  if (family.id === 'domotica') {
    const eco = site.ecosystem;
    return `<section class="section" id="componentes"><div class="container"><div class="eco-card">
      <div class="eco-copy"><h2 translate="no">${e(eco.featured.name)}</h2><p class="eco-headline">${e(eco.featured.headline)}</p><p>${e(eco.featured.description)}</p>
        <ul class="check-list">${eco.featured.points.map((point) => `<li>${icon.tick}${e(point)}</li>`).join('')}</ul>
        <div class="actions">${A(repoUrl(eco.featured.repo), `${icon.github}Ver Nodalia Cards`, 'btn btn-primary', true)}${A(`${repoUrl(eco.featured.repo)}#installation`, 'Instalación', 'btn btn-secondary', true)}</div></div></div>
      <ul class="more-list">${eco.more.map(([name, repo, text]) => `<li><a href="${safeUrl(repoUrl(repo))}" target="_blank" rel="noopener noreferrer"><strong translate="no">${e(name)}</strong><span>${e(text)}</span>${icon.arrow}</a></li>`).join('')}</ul>
    </div></section>`;
  }
  if (family.id === 'aprender') {
    const studium = site.studium;
    return `<section class="section" id="videos"><div class="container">${secHead('Primeros pasos, en vídeo.', 'Cada vídeo recorre la aplicación real en alrededor de un minuto. Pulsa un paso para ir a ese momento.')}
      <nav class="learn-index" aria-label="Vídeos">${learnList().map((app) => `<a href="#${e(app.id)}-video">${iconImg(app, 'learn-index-icon', 28)}<span translate="no">${e(app.name)}</span></a>`).join('')}</nav></div></section>
      ${learnList().map((app) => `<section class="section learn-item" id="${e(app.id)}-video"><div class="container"><div class="learn-item-head">${iconImg(app, 'learn-item-icon', 52)}<div><h2 translate="no">${e(app.name)}</h2><p>${e(app.eyebrow)}</p></div>${A(app.url, `Conocer ${e(app.name)}`, 'btn btn-secondary')}</div>${tutorialLayout(app)}</div></section>`).join('')}
      <script type="module" src="${tutorialSrc}"></script>
      <section class="section studium" id="studium"><div class="container">${secHead('Estudiar con tu propia IA.', studium.intro)}
        <div class="eco-card"><div class="eco-copy"><h3 translate="no">${e(studium.name)}</h3><p class="eco-headline">${e(studium.headline)}</p><p>${e(studium.description)}</p>
          <ul class="check-list">${studium.points.map((point) => `<li>${icon.tick}${e(point)}</li>`).join('')}</ul>
          <div class="actions">${A(`${repoUrl(studium.repo)}/archive/refs/tags/${studium.version}.zip`, `Descargar Studium ${icon.down}`, 'btn btn-primary')}${A(repoUrl(studium.repo), `${icon.github}Código en GitHub`, 'btn btn-secondary', true)}</div>
          <p class="small-label">${e(studium.version)} · código fuente en .zip · Python 3.11 o superior</p></div>
          <div class="studium-steps"><h4>Instalación y conexión con tu IA</h4><pre class="code" tabindex="0"><code>${studium.commands.map((line) => e(line)).join('\n')}</code></pre>
            <p>El último comando arranca el servicio MCP. Configura tu cliente de IA para lanzarlo como servidor MCP local.</p><p>Necesitas Git y, para generar el PDF, un compilador de LaTeX (pdflatex o tectonic).</p>
            <p class="studium-links">${A(`${repoUrl(studium.repo)}/tree/main/integrations`, `Guías para cada cliente`, 'text-link', true)}${A(studium.preview, `Ver la interfaz provisional`, 'text-link', true)}</p>
            <p class="small-label">La interfaz web es provisional y todavía está en desarrollo.</p></div></div></div></section>`;
  }
  if (family.id === 'desarrollo') {
    return `<section class="section" id="mas"><div class="container"><div class="more-pair">
      <a class="more-card" href="${safeUrl(`${brand.portal}/aprender/#studium`)}"><strong translate="no">Studium</strong><span>Una herramienta MCP para estudiar con tu propia IA: apuntes, repaso y un PDF al final.</span>${icon.arrow}</a>
      <a class="more-card" href="${safeUrl(`${brand.github}/guardian`)}" target="_blank" rel="noopener noreferrer"><strong translate="no">Nodalia Guardian</strong><span>Revisión de pull requests en solo lectura, con las normas de ingeniería de Nodalia como contexto.</span>${icon.arrow}</a>
    </div></div></section>`;
  }
  return '';
}
async function suitePage(suite) {
  const members = suite.ids.map((id) => byId[id]).filter(Boolean);
  const first = members.find((app) => app.previews.length) || members[0];
  const others = families.filter((item) => item.id !== suite.id);
  return shell({
    title: `${suite.label} — Nodalia`,
    description: `${suite.blurb} Aplicaciones de Nodalia, de código abierto y con el mismo diseño.`,
    canonical: suiteUrl(suite),
    preview: first?.previews[0]?.[0] || '',
    previewAlt: first?.previews[0]?.[1] || '',
    accent: suite.hue,
    active: suite.id,
    page: 'family',
    scripts: `<script type="module" src="/releases.js?v=${await assetVersion('releases.js')}"></script>`,
    schema: [{'@type':'CollectionPage',name:`${suite.label} — Nodalia`,url:suiteUrl(suite),isPartOf:{'@type':'WebSite',name:brand.name,url:brand.portal},mainEntity:{'@type':'ItemList',itemListElement:members.map((app, i) => ({'@type':'ListItem',position:i + 1,url:app.url,name:app.name}))}}],
    content: `<section class="fam-hero"><div class="container"><nav class="crumbs" aria-label="Ruta de navegación">${A(brand.portal, 'Nodalia')}<span aria-hidden="true">/</span>${A(`${brand.portal}/aplicaciones/`, 'Aplicaciones')}<span aria-hidden="true">/</span><span aria-current="page">${e(suite.label)}</span></nav>
      ${fitted('h1', suite.label, { cls: 'suite-title', tall: 21 })}
      <div class="ch-copy"><p class="ch-lead">${e(suite.title)}</p><div><p>${e(suite.blurb)}</p>
        <div class="actions">${members.length ? A(`${suiteUrl(suite)}#aplicaciones`, 'Ver las aplicaciones', 'btn btn-primary') : ''}${A(`${suiteUrl(suite)}#instalar-con-launcher`, 'Instalar con Nodalia Launcher', 'btn btn-secondary')}</div></div></div>
      ${members.length ? troupe(members) : ''}
    </div></section>
    ${suite.id === 'aprender' ? '' : `<section class="trait"><div class="container"><p class="trait-text">${e(suite.trait)}</p></div></section>`}
    ${members.length ? `<section class="catalogue" id="aplicaciones"><div class="container"><div class="feature-rows">${members.map(featureRow).join('')}</div></div></section>` : ''}
    ${familyExtras(suite)}
    <section class="section launcher-band" id="launcher"><div class="container">${launcherOffer()}</div></section>
    <section class="section suite-others"><div class="container">${secHead('Todas comparten el mismo lenguaje de diseño.')}
      <nav class="fam-index" aria-label="Otras familias de aplicaciones">${others.map((item) => `<a href="${safeUrl(suiteUrl(item))}">${e(item.label)}</a>`).join('')}</nav></div></section>`,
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
    return `<article class="vortia-package" data-platform="${os === 'macAlt' ? 'mac' : os}">
          <div class="vortia-package-head">${logo ? `<img src="${logo}" alt="" width="38" height="38"/>` : ''}<div><h3>${e(name)}</h3></div></div>
          ${description ? `<p class="vortia-package-desc">${e(description)}</p>` : ''}
          <p class="vortia-package-size" id="app-card-${os}-size" translate="no">${e(asset ? megabytes(asset.size, 'es') : '')}</p>
          <a class="btn btn-primary" id="app-card-${os}" href="${safeUrl(asset ? asset.url : choice.page)}" rel="noopener noreferrer">${asset ? `Descargar <span translate="no">${e(kind(os, asset))}</span>` : 'Consultar en GitHub'}</a>
        </article>`;
  }).join('\n        ');
  return `<section class="section vortia-download-section" id="descargas">
    <div class="container">
      <div class="vortia-download-head">
        <div><h2>Descarga ${e(app.name)}.</h2>
          <p>El botón superior ofrece el instalador de tu sistema. Aquí tienes los de todos los sistemas de la última versión estable publicada en GitHub.</p>
        </div>
        <div class="vortia-version-info">
          <span class="note">Última publicación estable</span>
          <strong id="app-release-version">${e(choice.version)}</strong>
        </div>
      </div>
      <div class="vortia-download-grid app-download-grid">
        ${cards}
      </div>
      <div class="vortia-download-footer">
        <p>Los instaladores se descargan directamente de GitHub Releases.</p>
        ${A(releasesUrl(app.repoName), 'Ver todas las versiones', 'text-link', true)}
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
// nodalia://app/<id> opens that app's page in an installed Launcher; it installs nothing by itself and the direct download stays.
const launcherLink = (app) => /^[a-z0-9-]+$/.test(app.id) ? `nodalia://app/${app.id}` : null;
const launcherOffer = (app = null) => {
  const config = appDownloadConfig(launcher);
  const choice = choose(config.release, config, 'linux', 'x86');
  return `<aside class="launcher-offer" id="instalar-con-launcher" aria-labelledby="launcher-offer-title">
      ${iconImg(launcher, 'launcher-offer-icon', 64)}
      <div class="launcher-offer-copy">
        <h3 id="launcher-offer-title">${app ? 'También con Nodalia Launcher' : 'Instala todas las apps con Nodalia Launcher'}</h3>
        <p>Nodalia Launcher instala, actualiza y abre todas las aplicaciones de Nodalia desde una sola ventana. Elige el instalador de tu sistema y de tu procesador y comprueba su suma SHA-256.${app ? '' : ' Un solo instalador para toda la familia.'}</p>
        ${app ? `<p class="launcher-offer-find">Después, busca <b translate="no">${e(app.name)}</b> en su lista.</p>` : ''}
      </div>
      <div class="launcher-offer-actions">
        <a id="launcher-primary-download" class="btn btn-primary" href="${safeUrl(choice.href)}" rel="noopener noreferrer"><img id="launcher-primary-icon" class="vortia-platform-icon" src="${choice.icon || '/platform-linux.svg'}" alt="" width="20" height="20"${choice.icon ? '' : ' hidden'}/><span id="launcher-primary-title">${e(choice.title)}</span></a>
        <p class="vortia-primary-detail app-download-detail"><span id="launcher-primary-detail" translate="no">${e(detail(choice, 'es'))}</span></p>
        ${app && launcherLink(app) ? `<a class="btn btn-secondary launcher-open" href="${e(launcherLink(app))}" rel="noopener">Abrir en Nodalia Launcher</a><p class="vortia-primary-detail app-download-detail">Si ya lo tienes instalado, se abre en su ficha.</p>` : ''}
        ${A(launcher.url, 'Conocer Nodalia Launcher', 'text-link')}
      </div>
      <script type="application/json" id="launcher-download-config">${JSON.stringify(config).replaceAll('<', '\\u003c')}</script><script type="module" src="${appDownloadSrc}"></script>
    </aside>`;
};
// The line under the hero's download button that leads to the offer further down the page.
const launcherHint = (app) => offersLauncher(app) ? `<p class="launcher-hint">¿Prefieres instalar y actualizar todas las apps desde un solo sitio? <a class="text-link" href="#instalar-con-launcher">Usa Nodalia Launcher</a></p>` : '';


// ---------- Versión web ----------
// Una app con `web` en data/apps.json tiene además una versión que corre en el navegador: el zip que
// su repositorio adjunta a cada versión (`web.asset`), servido en /<id>/web/. scripts/web-apps.mjs lo
// descarga al publicar según dist/web-apps.json. Sin versión publicada que lo traiga no se ofrece nada.
const webBuild = (app) => {
  if (!app.web) return null;
  // Las pruebas y la vista previa muestran la sección aunque ninguna versión publicada traiga aún el zip.
  if (process.env.NODALIA_WEB_PREVIEW === '1') return { id: app.id, version: 'v0.0.0', name: `${app.id}-web-0.0.0.zip`, url: null, digest: null };
  const pattern = new RegExp(app.web.asset);
  const latest = releases[app.repoName];
  for (const release of latest ? [latest, ...(latest.previous || [])] : []) {
    const asset = release.assets.find(({ name }) => pattern.test(name));
    if (asset) return { id: app.id, version: release.tag_name, name: asset.name, url: asset.browser_download_url, digest: asset.digest || null };
  }
  return null;
};
// `lang=es` pasa al idioma de la página al traducirla (WEB_APP en i18n.mjs).
const webLink = (app, label, cls) => `<a class="${cls}" href="/${app.id}/web/?lang=es" target="_blank" rel="noopener">${label}</a>`;
const webHint = (app) => webBuild(app) ? `<p class="launcher-hint">La versión web se abre sin instalar nada, pero hace menos que la de escritorio. <a class="text-link" href="#version-web">Qué cambia</a></p>` : '';
// Lo que cambia en todas las apps de Nodalia al ejecutarse en un navegador; `web.differences` añade lo propio de cada una.
const webDifferences = [
  ['Instalación', 'Ninguna. Se descarga al abrir la página y es siempre la última versión publicada.', 'Un paquete para tu sistema, que avisa cuando hay una versión nueva.'],
  ['Abrir y guardar', 'Eliges el archivo cada vez. Al guardar, el navegador descarga una copia nueva: no puede escribir sobre el original.', 'Abre y guarda en el mismo archivo.'],
  ['Tus archivos', 'Se quedan en tu navegador: no se suben a ningún servidor.', 'Se quedan en tu equipo.'],
  ['Velocidad', 'Usa un solo núcleo del procesador y hasta 4 GB de memoria. Los archivos grandes van más lentos o pueden no abrirse.', 'Usa todos los núcleos y la memoria de tu equipo.'],
  ['Fuentes', 'Solo las que incluye la aplicación.', 'También las que tienes instaladas.'],
  ['Sin conexión', 'Necesita internet para abrirse.', 'Funciona sin internet.'],
  ['Automatización', 'Sin línea de comandos ni servidor MCP.', 'Línea de comandos y servidor MCP para agentes de IA.'],
];
// Como `table`, con el nombre de la columna en cada celda: en un teléfono las filas se muestran como fichas.
const webTable = (rows) => {
  const [change, web, desktop] = ['Qué cambia', 'En el navegador', 'En el escritorio'];
  return `<div class="table-wrap"><table class="table"><thead><tr>${[change, web, desktop].map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([name, inWeb, inDesktop]) => `<tr><th scope="row">${e(name)}</th><td data-label="${web}">${e(inWeb)}</td><td data-label="${desktop}">${e(inDesktop)}</td></tr>`).join('')}</tbody></table></div>`;
};
const webSection = (app) => webBuild(app) ? `<section class="section web-section" id="version-web"><div class="container">
        ${secHead('Ábrela en el navegador.', 'Es la misma aplicación, compilada para la web. Sirve para probarla o para salir del paso en un equipo donde no puedes instalar nada. Para trabajar a diario, usa la de escritorio.')}
        <div class="web-open">${webLink(app, 'Abrir la versión web', 'btn btn-primary')}<p>${e(app.web.size)}</p></div>
        ${webTable([...webDifferences, ...app.web.differences])}
        <div class="notice">${icon.alert}<p><strong>Navegadores:</strong> Chrome o Edge 91, Firefox 89 y Safari 16.4, o posteriores. Está pensada para una pantalla de ordenador o de tableta; en un teléfono la interfaz no cabe. Guarda antes de cerrar la pestaña.</p></div>
      </div></section>` : '';

// ---------- Product pages ----------
const productTitles = { brujula: 'Navega rápido, seguro y a tu manera.', vortia: 'La simulación de fluidos, a tu alcance.', vinilo: 'Disfruta de toda tu música.', lienzo: 'Un lugar para crear sin límites.', nodalix: 'Tu ordenador. Tu sistema.', forja: 'Dibuja planos con precisión.', pluma: 'Ilustra con precisión vectorial.', letra: 'Tus documentos, en tu equipo.', celdas: 'Calcula, analiza y presenta.' };

function product(app) {
  const family = familyOf(app);
  const title = productTitles[app.id] || headlines[app.id] || app.tagline;
  const hasDownloads = app.id === 'vortia' || app.id === 'nodalix' || Boolean(app.downloads);
  const soon = app.statusKind === 'soon';
  const specimen = `<figure class="specimen"><div class="specimen-frame"><img src="${safeUrl(app.previews[0][0])}" alt="${e(app.previews[0][1])}" loading="eager" decoding="async"/></div><figcaption>${e(app.previews[0][1])}</figcaption></figure>`;
  const primaryDownload = app.id === 'vortia'
    ? '<a id="vortia-primary-download" class="btn btn-primary" href="https://github.com/getnodalia/vortia/releases/latest" rel="noopener noreferrer"><img id="vortia-primary-icon" class="vortia-platform-icon" src="/platform-linux.svg" alt="" width="20" height="20" hidden/><span id="vortia-primary-title">Ver versiones y descargas</span></a>'
    : app.downloads
      ? appDownloadButton(app)
      : app.id === 'nodalix'
        ? `<a href="#descargas" class="btn btn-primary">Descargar Nodalix OS ${icon.down}</a>`
        : soon
          ? A(app.repo, `Seguir el desarrollo`, 'btn btn-primary', true)
          : app.primaryCta
            ? A(app.repo + app.primaryCta[1], `${e(app.primaryCta[0])}`, 'btn btn-primary', true)
            : A(app.repo + '/releases', `Ver versiones y descargas`, 'btn btn-primary', true);
  const primaryHint = app.id === 'vortia'
    ? '<p class="vortia-primary-detail" id="vortia-primary-detail" role="status" aria-live="polite">Se elegirá el instalador compatible con tu sistema operativo.</p>'
    : app.downloads ? appDownloadHint(app) : '';
  const sections = [['como-funciona', 'Cómo funciona'], ...(tutorials[app.id] ? [['aprender', 'Aprender']] : []), ['funciones', 'Funciones'], ['ficha', 'Ficha técnica'], ...(webBuild(app) ? [['version-web', 'Versión web']] : []), ...(hasDownloads ? [['descargas', 'Descargas']] : []), ...(app.id === 'nodalix' || app.install ? [['instalacion', 'Instalación']] : []), ...(app.previews.length > 1 ? [['capturas', 'Capturas']] : []), ['faq', 'Preguntas'], ['codigo', 'Código']];
  const detail = app.sources
    ? `<div><h3 class="detail-title">Fuentes de música</h3>${table(['Fuente', 'Canal', 'Qué necesitas'], app.sources)}</div>`
    : app.parts
      ? `<div><h3 class="detail-title">Qué hay dentro</h3>${table(['Pieza', 'Función'], app.parts)}</div>`
      : app.components
        ? `<div><h3 class="detail-title">Componentes del sistema</h3>${table(['Componente', 'Función'], app.components)}</div>`
        : app.formats
          ? `<div><h3 class="detail-title">Formatos compatibles</h3><ul class="chips chips--lg">${app.formats.map((f) => `<li class="chip">${e(f)}</li>`).join('')}</ul>${app.credit ? `<p class="credit">${e(app.credit)}</p>` : ''}</div>`
          : '';
  const flow = app.flow?.length ? `<section class="section how" id="como-funciona"><div class="container how-grid">${secHead('Del caso al resultado.')}<ol class="flow">${app.flow.map(([name, text], i) => `<li><span class="flow-num">${i + 1}</span><div><strong>${e(name)}</strong><span>${e(text)}</span></div></li>`).join('')}</ol></div></section>` : '<span id="como-funciona"></span>';
  const installBlock = app.install
    ? `<section class="section install-section" id="instalacion"><div class="container"><h2>${e(app.install.title)}</h2><p class="iso-intro">${e(app.install.intro)}</p><pre class="code" tabindex="0"><code>${app.install.commands.map((line) => e(line)).join('\n')}</code></pre><p class="small-label">Guía completa, actualización y otras distribuciones en ${A(app.repo + '#installation', 'la documentación', 'text-link', true)}.</p></div></section>`
    : '';
  const others = (family ? family.ids.map((id) => byId[id]).filter((item) => item && item.id !== app.id) : []);
  return shell({
    title: `${app.name} — ${app.eyebrow} | Nodalia`,
    description: app.description,
    canonical: app.url,
    preview: app.previews[0]?.[0] || app.icon,
    previewAlt: app.previews[0]?.[1] || `Icono de ${app.name}`,
    accent: app.accent,
    page: 'product', scripts: app.previews.length > 1 ? `<script type="module" src="${gallerySrc}"></script>` : "",
    schema: [{'@type':'SoftwareApplication',name:app.name,description:app.description,url:app.url,image:app.icon,applicationCategory:app.category,operatingSystem:app.platforms,offers:{'@type':'Offer',price:'0',priceCurrency:'EUR'},author:{'@type':'Person',name:site.author.name,url:site.author.website},publisher:{'@type':'Organization',name:brand.name,url:brand.portal}}, faqSchema(app.faq)],
    content: `<div class="subnav"><div class="container subnav-inner"><a class="subnav-id" href="#contenido">${iconImg(app, 'subnav-icon', 26)}<span translate="no">${e(app.name)}</span></a><nav aria-label="Secciones de ${e(app.name)}">${sections.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}</nav></div></div>
      <section class="product-hero"><div class="container">
        <nav class="crumbs" aria-label="Ruta de navegación">${A(brand.portal, 'Nodalia')}<span aria-hidden="true">/</span>${family ? A(suiteUrl(family), e(family.label)) : A(`${brand.portal}/aplicaciones/`, 'Aplicaciones')}<span aria-hidden="true">/</span><span aria-current="page" translate="no">${e(app.name)}</span></nav>
        ${fitted('h1', app.name, { cls: 'product-name', tall: 25, tallPhone: 36, attrs: ' translate="no"' })}
        <div class="product-hero-inner">
        <div class="ph-copy">
          <p class="product-title">${e(title)}</p>
          <p class="lede">${e(app.description)}</p>
          <div class="actions">${hasDownloads && app.id !== 'nodalix' ? `<div class="download-stack">${primaryDownload}<a href="#descargas" class="btn btn-secondary btn-all-versions">Ver todas las versiones</a>${webBuild(app) ? webLink(app, 'Abrir en el navegador', 'btn btn-secondary') : ''}</div>` : primaryDownload}${learnAction(app, hasDownloads && app.id !== 'nodalix')}</div>
          ${primaryHint}${webHint(app)}${hasDownloads ? launcherHint(app) : ""}
          <dl class="product-meta"><div>${statusMark(app)}<span class="status-text">${e(app.status)}</span></div><div>${e(app.platforms)}</div><div>${e(app.technology)}</div></dl>
        </div>
        <figure class="ph-figure${cast[app.id].name ? '' : ' ph-figure--mark'}">${figure(app.id, '(max-width: 900px) 80vw, 46vw', { eager: true })}<figcaption>${sitter(app.id)}</figcaption></figure>
        </div>
      </div></section>
      <section class="specimen-sec"><div class="container">${specimen}</div></section>
      ${flow}
      ${tutorialBlock(app)}
      <section class="section features" id="funciones"><div class="container">${secHead(`Qué hace ${e(app.name)}.`)}<ol class="feature-grid">${app.features.map(([h, d]) => `<li class="feature"><h3>${e(h)}</h3><p>${e(d)}</p></li>`).join('')}</ol><div class="notice">${icon.alert}<p><strong>Estado y requisitos:</strong> ${e(app.limitation)}</p></div></div></section>
      <section class="section" id="ficha"><div class="container">${secHead('Ficha técnica')}<div class="detail-grid">${specCard(app)}${detail}</div></div></section>
      ${webSection(app)}
      ${app.id === 'vortia' ? vortiaDownloads() : app.downloads ? appDownloadsSection(app) : ''}
      ${installBlock}
      ${app.id === 'nodalix' ? nodalixDownloads(app) : ''}
      ${app.previews.length > 1 ? `<section class="section" id="capturas"><div class="container">${secHead('La aplicación, tal cual.')}<div class="gallery">${app.previews.slice(1).map(([url, alt]) => `<figure><a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer" aria-label="${e(alt)} (abrir imagen completa)"><img src="${safeUrl(url)}" alt="${e(alt)}" loading="lazy" decoding="async"/></a><figcaption>${e(alt)}</figcaption></figure>`).join('')}</div></div></section>` : ''}
      ${faqBlock(app.faq)}
      <section class="section product-outro" id="codigo"><div class="container"><h2>Forma parte del desarrollo.</h2><p>Consulta el código, los cambios y las publicaciones reales en GitHub. La disponibilidad de paquetes instalables depende del estado de cada aplicación.</p>
        <div class="actions">${A(app.repo, `Explorar repositorio`, 'btn btn-primary', true)}${A(`${app.repo}/releases`, 'Versiones', 'btn btn-secondary', true)}${A(`${app.repo}/issues`, 'Incidencias conocidas', 'btn btn-secondary', true)}${A(`${app.repo}#readme`, 'Documentación', 'btn btn-secondary', true)}</div>
        <p class="small-label">Licencia: <span translate="no">${e(app.license || 'consulta el repositorio')}</span></p></div></section>
      ${others.length ? `<section class="section product-siblings"><div class="container">${secHead('En la misma familia.')}${troupe(others)}${A(suiteUrl(family), `Ver ${e(family.label)}`, 'text-link')}</div></section>` : ''}`,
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
  const windows = find(/^Vortia-.+-windows-x64\.msi$/i);
  const sha = (asset) => (asset ? assets.find((item) => item.name === `${asset.name}.sha256`) || null : null);
  const page = release?.html_url || 'https://github.com/getnodalia/vortia/releases';
  const size = (asset) => (asset?.size ? `${(asset.size / 1e6).toLocaleString('es', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB` : '');
  const option = (id, asset, type) => `<p class="vortia-package-size" id="vortia-${id}-size" translate="no">${e(size(asset))}</p>
          <a class="btn btn-primary" id="vortia-${id}-link" href="${safeUrl(asset ? asset.browser_download_url : page)}">${asset ? `Descargar <span translate="no">${e(type)}</span>` : 'Consultar en GitHub'}</a>
          <a class="vortia-checksum" id="vortia-${id}-sha" translate="no" href="${safeUrl(sha(asset)?.browser_download_url || page)}"${sha(asset) ? '' : ' hidden'}>SHA-256</a>`;
  return `<section class="section vortia-download-section" id="descargas">
    <div class="container">
      <div class="vortia-download-head">
        <div><h2>Descarga Vortia.</h2>
          <p>El botón superior ofrece el instalador de tu sistema. Aquí tienes los de todos los sistemas de la última versión estable publicada en GitHub.</p>
        </div>
        <div class="vortia-version-info">
          <span class="note">Última publicación estable</span>
          <strong id="vortia-release-version">${e(release?.tag_name || '')}</strong>
          <span id="vortia-release-source">Consultando GitHub Releases…</span>
        </div>
      </div>
      <div id="vortia-downloads" class="vortia-download-grid">
        <article class="vortia-package" data-platform="linux">
          <div class="vortia-package-head"><img src="/platform-linux.svg" alt="" width="38" height="38"/>
            <div><h3>Linux</h3><p>AppImage · x86_64</p></div>
          </div>
          <p class="vortia-package-desc">Para distribuciones Linux de 64 bits (x86_64) con glibc 2.35 o posterior. No hay que instalar nada más.</p>
          ${option('linux', linux, 'AppImage')}
        </article>
        <article class="vortia-package" data-platform="mac">
          <div class="vortia-package-head"><img src="/platform-apple.svg" alt="" width="38" height="38"/>
            <div><h3>macOS</h3><p>DMG · Apple Silicon (arm64)</p></div>
          </div>
          <p class="vortia-package-desc">Para Macs con Apple Silicon. No es compatible con Macs Intel.</p>
          ${option('mac', mac, 'DMG')}
        </article>
        <article class="vortia-package" data-platform="windows">
          <div class="vortia-package-head"><img src="/platform-windows.svg" alt="" width="38" height="38"/>
            <div><h3>Windows</h3><p>MSI · x64</p></div>
          </div>
          <p class="vortia-package-desc">Instalador MSI para Windows de 64 bits con arquitectura x64.</p>
          ${option('windows', windows, 'MSI')}
        </article>
      </div>
      <div class="vortia-download-footer">
        <p>Los instaladores se descargan directamente de GitHub Releases. En macOS el navegador no siempre permite identificar si el procesador es Intel o Apple Silicon.</p>
        <a class="text-link" href="https://github.com/getnodalia/vortia/releases" target="_blank" rel="noopener noreferrer">Ver todas las versiones</a>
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
    <div class="download-panel" aria-live="polite">
      <div><span class="tag active">Canal estable</span><h3 id="release-name">Buscando ISO publicada…</h3><p id="release-subtitle">Consultando las versiones oficiales.</p></div>
      <div id="release-actions" class="actions"></div>
      <dl class="release-spec"><div><dt>Arquitectura</dt><dd>x86_64</dd></div><div><dt>Tamaño</dt><dd id="release-size">—</dd></div><div><dt>Versión</dt><dd id="release-version">—</dd></div></dl>
      <div id="checksum-block" class="checksum" hidden><strong>SHA-256 de la ISO</strong><code id="release-sha"></code><p>Comprueba que este hash coincide con el archivo descargado antes de instalar.</p></div>
      <p id="release-disclaimer" class="small-label">Nunca se mostrará un botón de ISO directa para un archivo que no exista en la publicación.</p>
    </div>
    <div class="download-links"><p>¿Buscas otra versión o un canal de pruebas?</p>
      ${A(`${app.repo}/releases`, 'Ver todas las versiones y betas', 'text-link', true)}
      ${A(`${app.repo}/blob/main/docs/iso.md`, 'Documentación oficial de las ISO', 'text-link', true)}</div>
  </div></section>
  <section class="section install-section" id="instalacion"><div class="container"><h2>De la descarga al primer arranque</h2>
    <div class="feature-grid">
      <article class="feature"><span class="flow-num">1</span><h3>Obtén la ISO completa</h3><p>Descarga la imagen verificada. Si GitHub la distribuye en partes, utiliza el descargador oficial para reconstruirla.</p></article>
      <article class="feature"><span class="flow-num">2</span><h3>Crea tu USB de arranque</h3><p>Usa una herramienta de grabación de imágenes, como Balena Etcher o Rufus. Al grabar se borrará el contenido de la unidad USB.</p></article>
      <article class="feature"><span class="flow-num">3</span><h3>Inicia Nodalix OS</h3><p>Arranca el PC desde el USB, entra al entorno live y sigue el instalador. Revisa el disco de destino antes de confirmar.</p></article>
    </div>
    <div class="notice">${icon.alert}<p><strong>Antes de instalar:</strong> realiza una copia de seguridad. Nodalix necesita Internet durante la instalación y su ISO actual no permite arrancar con Secure Boot activado. Una instalación sobre el disco equivocado puede borrar datos.</p></div>
    <p class="small-label">Verificación en Linux: <code>sha256sum archivo.iso</code> · macOS: <code>shasum -a 256 archivo.iso</code> · Windows PowerShell: <code>Get-FileHash archivo.iso -Algorithm SHA256</code></p>
  </div></section>
  <script type="module" src="/nodalix-releases.js"></script>`;
}

// The Launcher offer in the hero of the home page: a real, OS-aware button (filled in by app-download.js).
const launcherHeroButton = () => {
  const config = appDownloadConfig(launcher);
  const choice = choose(config.release, config, 'linux', 'x86');
  return `<a id="launcher-primary-download" class="btn btn-secondary" href="${safeUrl(choice.href)}" rel="noopener noreferrer"><img id="launcher-primary-icon" class="vortia-platform-icon" src="${choice.icon || '/platform-linux.svg'}" alt="" width="20" height="20"${choice.icon ? '' : ' hidden'}/><span id="launcher-primary-title">${e(choice.title)}</span></a>`;
};
const launcherHeroDetail = () => {
  const config = appDownloadConfig(launcher);
  const choice = choose(config.release, config, 'linux', 'x86');
  return `<p class="hero-dl"><span translate="no" id="launcher-primary-detail">${e(detail(choice, 'es'))}</span> <span>Nodalia Launcher instala y actualiza todo lo demás.</span></p><script type="application/json" id="launcher-download-config">${JSON.stringify(config).replaceAll('<', '\\u003c')}</script><script type="module" src="${appDownloadSrc}"></script>`;
};


function sponsorPage() {
  const title = 'Nodalia Development Fund';
  const description = 'Ayuda a mantener el software libre de Nodalia.';
  const currency = new Intl.NumberFormat(localeInfo(locale).tag, {
    style: 'currency', currency: 'USD', currencyDisplay: 'code', maximumFractionDigits: 0,
  });
  const usd = (amount) => `<bdi translate="no">${e(currency.format(amount))}</bdi>`;
  const { githubSponsors, githubSponsorsFallback } = funding.providers;
  const provider = githubSponsors ?? githubSponsorsFallback;
  const usingPersonalProfile = !githubSponsors && Boolean(githubSponsorsFallback);
  const reportsUrl = `${brand.github}/foundation/tree/main/funding/reports`;
  const mail = `mailto:${brand.sponsors}`;
  const faq = [
    ['¿Cuánto cuesta?', 'Todas las aplicaciones y sus funcionalidades son gratuitas. Cada licencia permite el uso personal, educativo y comercial según sus condiciones.'],
    ['¿Qué recibe un patrocinador?', 'Agradecimiento voluntario. Las aportaciones no compran acceso exclusivo, soporte ni influencia sobre las decisiones técnicas.'],
  ];

  return shell({
    title, description, canonical: sponsorUrl, page: 'sponsor',
    schema: { '@type': 'WebPage', name: title, description, url: sponsorUrl },
    content: `
      <section class="page-head"><div class="container fund-grid">
        <div>
          <h1 class="page-title page-title--long" translate="no">${title}</h1>
          <p class="lede">Software libre. Creado para todos. Financiado entre todos.</p>
          <p class="fund-copy">${description}</p>
          ${usingPersonalProfile ? '<p class="fund-status" id="sponsor-personal-profile">Mientras se activa el perfil de Nodalia, las aportaciones llegan a la cuenta personal de Daniel Miguel Tejedor.</p>' : ''}
          <div class="actions">
            ${provider ? A(provider, `${icon.github}<span translate="no">GitHub Sponsors</span>`, 'btn btn-primary', true) : '<p class="fund-status">La financiación a través de GitHub Sponsors aún no está disponible.</p>'}
            ${A(`${brand.portal}/estado/`, 'Novedades y estado', 'btn btn-secondary')}
          </div>
        </div>
        <figure class="fund-figure">${figure('hito', '40vw')}<figcaption>${sitter('hito')}</figcaption></figure>
      </div></section>
      <section class="section fund-band"><div class="container fund-grid">
        <h2>Qué financia el fondo</h2>
        <div class="fund-copy">
          <p>Las aportaciones sostienen el desarrollo, la distribución, la seguridad, la validación científica y las pruebas con archivos reales. También financian documentación, traducción, accesibilidad y colaboraciones.</p>
          <p>Nodalia desarrolla herramientas abiertas para estudiantes, profesionales, investigadores, creadores y equipos.</p>
          <ul class="fund-link-list">${families.map((family) => `<li>${A(suiteUrl(family), e(family.label), 'text-link')}</li>`).join('')}
            <li>${A(`${brand.github}/foundation`, 'Estándares de ingeniería', 'text-link', true)}</li>
          </ul>
        </div>
      </div></section>
      <section class="section" id="aportaciones"><div class="container${usingPersonalProfile ? '' : ' fund-grid fund-grid-list'}">
        ${usingPersonalProfile ? '' : `<div id="sponsor-tiers">
          <h2>Aportaciones mensuales</h2>
          <dl class="fund-ledger">${funding.monthly.map(([name, amount]) => `<div><dt><bdi translate="no">${e(name)}</bdi></dt><dd>${usd(amount)}</dd></div>`).join('')}</dl>
          <h3>Aportaciones puntuales</h3>
          <ul class="fund-amounts">${funding.oneTime.map((amount) => `<li>${usd(amount)}</li>`).join('')}</ul>
          <p class="fund-copy">GitHub Sponsors admite importes personalizados. GitHub calcula el importe final al facturar.</p>
        </div>`}
        <div${usingPersonalProfile ? ' class="fund-copy"' : ''}>
          <h2>Objetivos mensuales</h2>
          <p class="fund-copy">Las metas son orientativas y se revisarán según los costes reales.</p>
          <dl class="fund-ledger">${funding.goals.map(([amount, use]) => `<div><dt>${e(use)}</dt><dd>${usd(amount)}</dd></div>`).join('')}</dl>
        </div>
      </div></section>
      <section class="section fund-band"><div class="container fund-grid fund-grid-list">
        <div>
          <h2>Transparencia</h2>
          <p class="fund-copy">Publicaremos informes con ingresos y gastos agregados a partir de registros verificados.</p>
          ${funding.reports.length ? `<ul class="fund-link-list">${funding.reports.map(({ period, url }) => `<li>${A(url, `<bdi translate="no">${e(period)}</bdi>`, 'text-link', true)}</li>`).join('')}</ul>` : ''}
          ${A(reportsUrl, 'Informes de financiación', 'text-link', true)}
        </div>
        <div>
          <h2>Reconocimiento</h2>
          <p class="fund-copy">Gracias a quienes sostienen Nodalia. Publicaremos nombres o logotipos solo con permiso.</p>
          ${funding.recognition.length ? `<ul class="fund-link-list">${funding.recognition.map(({ name, url }) => `<li>${url ? A(url, `<bdi translate="no">${e(name)}</bdi>`, 'text-link', true) : `<bdi translate="no">${e(name)}</bdi>`}</li>`).join('')}</ul>` : ''}
          ${A(mail, 'Escribir al equipo', 'text-link')}
        </div>
      </div></section>
      ${faqBlock(faq)}
    `,
  });
}

const copyAsset = (name, to = name) => copyFile(path.join(root, 'assets', name), path.join(out, to));
// Every page of every product, in every language, in one sitemap.
const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sites.flatMap((site) => {
  const base = site === 'portal' ? `${brand.portal}/` : ['aplicaciones', 'estado', 'sponsor'].includes(site) ? `${brand.portal}/${site}/` : suiteById[site] ? suiteUrl(suiteById[site]) : apps.find((app) => app.id === site).url;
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
    const page = localize(site === 'portal' ? await home() : site === 'aplicaciones' ? await catalogue() : site === 'estado' ? await statusPage() : site === 'sponsor' ? sponsorPage() : suiteById[site] ? await suitePage(suiteById[site]) : product(app), code);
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
  await Promise.all(['fonts', 'icons', 'app-icons', 'figures', 'tutoriales'].map((name) => mkdir(path.join(out, name), { recursive: true })));
  const scripts = ['i18n.js', 'theme.js', 'atlas.js', 'gallery.js', 'releases.js', 'vortia-download.js', 'app-download.js', 'nodalix-releases.js', 'platform.js', 'built.js', 'tutorial.js'];
  const images = ['logo.svg', 'nodalia-wordmark.svg', 'nodalia-wordmark-black.svg', 'nodalia-mark.svg', 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'platform-apple.svg', 'platform-linux.svg', 'platform-windows.svg'];
  await Promise.all([
    ...[...scripts, ...images, '_headers'].map((name) => copyAsset(name)),
    // Actions omits hidden directories from the packaged site. Serve this JSON at
    // Entra's exact .well-known path via a Pages 200 rewrite, never a 3xx.
    copyAsset('microsoft-identity-association.json'),
    ...fontFiles.map((file) => copyAsset(path.join('fonts', file))),
    writeFile(path.join(out, '_redirects'), '/dia-a-dia /sistema/ 301\n/dia-a-dia/* /sistema/:splat 301\n/.well-known/microsoft-identity-association.json /microsoft-identity-association.json 200\n', 'utf8'),
    ...upcomingIcons.map((file) => copyAsset(path.join('app-icons', file))),
    ...apps.map((app) => copyAsset(path.join('icons', `${app.id}.webp`))),
    ...Object.keys(cast).flatMap((id) => [320, 760].map((width) => copyAsset(path.join('figures', `${id}-${width}.webp`)))),
    ...Object.keys(tutorials).flatMap((id) => ['mp4', 'jpg'].map((ext) => copyAsset(path.join('tutorials', `${id}.${ext}`), path.join('tutoriales', `${id}.${ext}`)))),
    writeFile(path.join(out, cssFileName), cssSource),
    writeFile(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${brand.portal}/sitemap.xml\n`, 'utf8'),
    writeFile(path.join(out, 'sitemap.xml'), sitemap(), 'utf8'),
    writeFile(path.join(out, '404.html'), shell({title:'Página no encontrada | Nodalia',description:'No hemos encontrado esa página.',canonical:brand.portal+'/',page:'404',content:`<section class="page-head"><div class="container">${fitted('h1', 'Esta página no existe.', { cls: 'page-title', tall: 15 })}<p class="lede">Prueba a volver al catálogo de aplicaciones.</p><div class="actions">${A(brand.portal+'/aplicaciones/', 'Ver las aplicaciones', 'btn btn-primary')}${A(brand.portal, 'Ir al inicio', 'btn btn-secondary')}</div></div></section>`}), 'utf8'),
    mkdir(path.join(out, 'dia-a-dia'), { recursive: true }).then(() => writeFile(path.join(out, 'dia-a-dia', 'index.html'), `<!doctype html><html lang="es"><head><meta charset="UTF-8"/><meta http-equiv="refresh" content="0; url=${brand.portal}/sistema/"/><link rel="canonical" href="${brand.portal}/sistema/"/><meta name="robots" content="noindex"/><title>Nodalia</title></head><body><a href="${brand.portal}/sistema/">${brand.portal}/sistema/</a></body></html>\n`, 'utf8')),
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
// Lo que scripts/web-apps.mjs descarga y deja en dist/portal/<id>/web/ antes de publicar.
await writeFile(path.join(root, 'dist', 'web-apps.json'), JSON.stringify(apps.map(webBuild).filter(Boolean), null, 1), 'utf8');
// Textos sin traducir: las pruebas fallan si este archivo no está vacío.
await writeFile(path.join(root, 'dist', 'i18n-missing.json'), JSON.stringify(missing, null, 1), 'utf8');
const pending = Object.values(missing).reduce((total, list) => total + list.length, 0);
if (pending) console.warn(`! ${pending} textos sin traducir (dist/i18n-missing.json)`);
