import { strict as assert } from 'node:assert';
import { readFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Primero con la versión web de las apps a la vista, que solo aparece cuando una versión publicada trae su zip.
execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, stdio: 'pipe', env: { ...process.env, NODALIA_WEB_PREVIEW: '1' } });
await import('./test-web-apps.mjs');
execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, stdio: 'pipe' });
const { readdir } = await import('node:fs/promises');
// The stylesheet is the sorted concatenation of assets/css/*.css, served under a content hash.
const cssDir = path.join(root, 'assets', 'css');
const sourceCss = (await Promise.all((await readdir(cssDir)).filter((name) => name.endsWith('.css')).sort().map((name) => readFile(path.join(cssDir, name), 'utf8')))).join('\n');
const hash = createHash('sha256').update(sourceCss).digest('hex').slice(0, 12);
const versionedCss = `styles.${hash}.css`;
// One site: the portal at the root of dist/portal and each product in dist/portal/<id>/.
const SITES = ['portal', 'brujula', 'vortia', 'vinilo', 'lienzo', 'forja', 'pluma', 'luz', 'toma', 'anima', 'trama', 'pliego', 'pulso', 'agora', 'letra', 'celdas', 'lamina', 'papel', 'buzon', 'hito', 'codigo', 'orbe', 'relieve', 'onda', 'circuito', 'abaco', 'torno', 'launcher', 'nodalix', 'lumbre'];
const PAGES = ['aplicaciones', 'estado'];
const site = path.join(root, 'dist', 'portal');
// Entra must receive the public client ID at this exact path without a redirect.
const associationFile = 'microsoft-identity-association.json';
const associationRules = (await readFile(path.join(site, '_redirects'), 'utf8'))
  .split('\n').filter((rule) => rule.startsWith('/.well-known/' + associationFile + ' '));
assert.deepEqual(associationRules, ['/.well-known/' + associationFile + ' /' + associationFile + ' 200']);
assert.deepEqual(JSON.parse(await readFile(path.join(site, associationFile), 'utf8')), {
  associatedApplications: [{ applicationId: 'b9c50883-0237-4c59-a181-6f472e90824e' }],
});
const dirOf = (id) => (id === 'portal' ? site : path.join(site, id));
const baseOf = (id) => (id === 'portal' ? 'https://getnodalia.com' : `https://getnodalia.com/${id}`);
const css = await readFile(path.join(site, versionedCss),'utf8');
assert.ok(css.length > 20000 && css.includes('prefers-reduced-motion'), 'Unexpected CSS content');
const sitemap = await readFile(path.join(site,'sitemap.xml'),'utf8');
const wordmark = await readFile(path.join(site,'nodalia-wordmark.svg'),'utf8');
const mark = await readFile(path.join(site,'nodalia-mark.svg'),'utf8');
assert.ok((await stat(path.join(site,'404.html'))).size>100);
for (const id of SITES) {
  const dir = dirOf(id);
  const page = await readFile(path.join(dir,'index.html'),'utf8');
  assert.ok(page.includes(`href="/${versionedCss}"`), `Stale or missing CSS reference in ${id}`);
  assert.match(page,/<html lang="es"[ >]/);
  assert.match(page,/rel="canonical"/);
  assert.match(page,/<meta name="description"/);
  assert.match(page,/nodalia-wordmark\.svg/);
  assert.match(page,/class="topbar"/);
  assert.match(page,/class="footer\b/);
  assert.ok(page.includes('id="mega"') && page.includes('id="search"') && page.includes('id="drawer"'), `Faltan megamenú, buscador o menú móvil en ${id}`);
  assert.ok(page.includes('href="#contenido"'), `${id}: sin enlace para saltar al contenido`);
  const products = page.match(/<nav class="footer-products"[\s\S]*?<\/nav>/)?.[0] ?? '';
  for (const app of SITES.filter((site) => site !== 'portal')) assert.ok(products.includes(`href="https://getnodalia.com/${app}/"`), `${app} missing from the footer of ${id}`);
  assert.equal((products.match(/class="footer-suite"/g) ?? []).length, 8, `footer of ${id} groups its products in eight families`);
  assert.match(css,/prefers-reduced-motion/);
  assert.match(wordmark,/<svg[^>]+viewBox/);
  assert.match(mark,/<svg[^>]+viewBox/);
  assert.match(sitemap,/<urlset/);
  if (id!=='portal') {
    assert.ok(page.includes(`<link rel="canonical" href="https://getnodalia.com/${id}/"/>`), `${id} sin canonical en su ruta`);
    assert.match(page,/class="product-hero[ "]/);
    assert.match(page,/Estado y requisitos/);
    assert.ok(page.includes('id="ficha"') && page.includes('id="faq"'), `Faltan ficha o FAQ en ${id}`);
  }
}
const portal=await readFile(path.join(root,'dist/portal/index.html'),'utf8');
// Each family has a page that lists its apps, what they share and the Launcher.
const SUITES = { oficina: ['letra', 'celdas', 'lamina', 'papel'], creatividad: ['lienzo', 'pluma', 'luz', 'toma', 'anima', 'trama', 'pliego', 'pulso', 'orbe', 'relieve', 'onda'], ingenieria: ['torno', 'vortia', 'forja', 'circuito', 'abaco'], empresa: ['agora', 'hito'], desarrollo: ['codigo', 'lumbre'], sistema: ['nodalix', 'brujula', 'vinilo', 'buzon', 'launcher'], domotica: [], aprender: [] };
const listed = Object.values(SUITES).flat();
assert.equal(new Set(listed).size, listed.length, 'una app está en dos familias');
assert.deepEqual(SITES.filter((id) => id !== 'portal').filter((id) => !listed.includes(id)), [], 'apps sin familia');
for (const [id, apps] of Object.entries(SUITES)) {
  const html = await readFile(path.join(site, id, 'index.html'), 'utf8');
  assert.ok(html.includes(`<link rel="canonical" href="https://getnodalia.com/${id}/"/>`), `${id}: canonical`);
  assert.match(html, /<h1[ >]/);
  assert.ok(html.includes('id="launcher-download-config"'), `${id}: sin Launcher`);
  for (const app of apps) assert.ok(html.includes(`href="https://getnodalia.com/${app}/"`), `${id} sin enlace a ${app}`);
  assert.ok(sitemap.includes(`<loc>https://getnodalia.com/${id}/</loc>`), `${id} no está en el sitemap`);
  assert.ok((await readFile(path.join(site, id, 'en', 'index.html'), 'utf8')).includes('lang="en"'), `${id}: sin versión en inglés`);
  assert.ok(portal.includes(`href="https://getnodalia.com/${id}/"`), `El portal no enlaza a la familia ${id}`);
}
// The rest of the site map: catalogue and status, and the old family keeps redirecting.
for (const id of PAGES) {
  const html = await readFile(path.join(site, id, 'index.html'), 'utf8');
  assert.ok(html.includes(`<link rel="canonical" href="https://getnodalia.com/${id}/"/>`), `${id}: canonical`);
  assert.ok(sitemap.includes(`<loc>https://getnodalia.com/${id}/</loc>`), `${id} no está en el sitemap`);
}
assert.match(await readFile(path.join(site, '_redirects'), 'utf8'), /^\/dia-a-dia\s+\/sistema\/\s+301/m, 'dia-a-dia redirige a sistema');
{
  // The catalogue lists every app once and the search index mirrors it, so search and filters never disagree with the data.
  const catalogue = await readFile(path.join(site, 'aplicaciones', 'index.html'), 'utf8');
  for (const app of SITES.filter((id) => id !== 'portal')) assert.ok(catalogue.includes(`href="https://getnodalia.com/${app}/"`), `El catálogo no incluye ${app}`);
  assert.ok(/data-filter/.test(catalogue), 'El catálogo no tiene filtros');
  assert.ok(portal.includes('class="search-source"') && portal.includes('data-search'), 'Sin índice de búsqueda');
  const status = await readFile(path.join(site, 'estado', 'index.html'), 'utf8');
  assert.ok(/<table/.test(status), 'La página de estado no tiene tabla');
}
assert.match(portal, /class="burger"/, 'el menú de navegación para móviles');
for(const name of ['Brújula','Vortia','Vinilo','Lienzo','Forja','Torno','Pluma','Letra','Nodalix OS','Lumbre'])assert.match(portal,new RegExp(name));
// Products are linked by path, never by the old subdomains.
for (const id of ['brujula','vortia','vinilo','lienzo','forja','pluma','luz','toma','anima','trama','pliego','pulso','agora','letra','celdas','lamina','papel','buzon','hito','codigo','orbe','relieve','onda','circuito','abaco','torno','nodalix']) assert.ok(portal.includes(`href="https://getnodalia.com/${id}/"`), `Portal sin enlace a /${id}/`);
assert.doesNotMatch(portal, /https:\/\/(?:vortia|vinilo|lienzo|nodalix)\.getnodalia\.com/);
for (const id of ['familias','necesidades','ecosistema','nodalix','principios','comunidad','faq']) assert.ok(portal.includes(`id="${id}"`), `Portal sin sección ${id}`);
assert.ok(!portal.includes('id="en-camino"'), 'Portal con una sección «en camino» vacía');
{ const learn = await readFile(path.join(site, 'aprender', 'index.html'), 'utf8'); assert.ok(learn.includes('id="studium"') && learn.includes('/studium/archive/refs/tags/') && learn.includes('studium mcp'), 'Aprender sin descarga o instrucciones de Studium'); }
assert.match(portal,/href="\/favicon\.svg\?v=[0-9a-f]+"/);
for (const asset of ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png']) {
  const bytes = await readFile(path.join(site, asset));
  const version = createHash('sha256').update(bytes).digest('hex').slice(0, 10);
  assert.ok(portal.includes(`href="/${asset}?v=${version}"`), `Icono del navegador sin actualizar: ${asset}`);
}
const favicon = await readFile(path.join(site, 'favicon.svg'), 'utf8');
assert.match(favicon, /prefers-color-scheme:\s*dark/);
assert.doesNotMatch(favicon, /<rect\b[^>]*\bwidth="(?:64|48|100%)"/, 'El favicon no debe llevar una placa de fondo');
assert.match(portal,/"@type":"FAQPage"/);
for (const url of ['https://www.instagram.com/getnodalia/', 'https://x.com/getnodalia']) assert.ok(portal.split(url).length > 2, `Falta el enlace a ${url} en pie, contacto o metadatos`);
for (const asset of ['favicon.svg','favicon.ico','apple-touch-icon.png','atlas.js']) assert.ok((await stat(path.join(root,'dist/portal',asset))).size>100, `Falta ${asset}`);
assert.match(portal,/data-theme-toggle/);
assert.match(portal,/class="hero-/);
assert.ok(portal.includes('Tecnología con oficio.'));
assert.ok(portal.includes('Queremos llevar ese trabajo al hardware y a la aeronáutica.'));
const disciplines = portal.match(/<nav class="disciplines"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
for (const link of ['/aplicaciones/', '/ingenieria/', 'mailto:research@getnodalia.com', 'mailto:aerospace@getnodalia.com']) {
  assert.ok(disciplines?.includes(link), 'missing company link ' + link);
}
assert.match(portal,/getnodalia\.com\/vinilo\/screens\/vinilo\/vinilo-songs-dark\.jpg/);
assert.match(portal,/getnodalia\.com\/lienzo\/screens\/lienzo\/lienzo-editor-dark\.jpg/);
assert.ok(portal.includes('href="https://getnodalia.com/buzon/"'), 'Buzón sin enlace a su página');
const iso=await readFile(path.join(root,'dist/portal/nodalix/index.html'),'utf8');
assert.match(iso,/id="descargas"/);
assert.match(iso,/id="release-actions"/);
const osSection = portal.split(' id="nodalix"').at(-1).split('</section>')[0];
assert.match(osSection, /\/icons\/nodalix\.webp\?v=[0-9a-f]{10}"/);
for (const width of [320, 760]) assert.ok(iso.includes(`/figures/nodalix-${width}.webp?v=`));
assert.match(iso,/nodalix-releases\.js/);
assert.match(iso,/Secure Boot/);
const releases=JSON.parse(await readFile(path.join(root,'dist/portal/nodalix/releases.json'),'utf8'));
assert.equal(releases.schema,1);
assert.ok(Array.isArray(releases.isos));
for(const item of releases.isos){
 assert.match(item.sha256,/^[0-9a-f]{64}$/i);
 assert.ok(item.sizeBytes>0);
 assert.match(item.url,/^https:\/\/(downloads\.getnodalia\.com|github\.com)\//);
}
const vortiaHtml = await readFile(path.join(root, 'dist/portal/vortia/index.html'), 'utf8');
for (const id of [
  'vortia-primary-download', 'vortia-downloads', 'vortia-linux-link',
  'vortia-mac-link', 'vortia-windows-link', 'vortia-linux-sha', 'vortia-mac-sha', 'vortia-windows-sha'
]) {
  assert.ok(vortiaHtml.includes('id="' + id + '"'), 'Vortia UI missing ' + id);
}
assert.match(vortiaHtml, /vortia-download\.js/);
assert.match(vortiaHtml, /Apple Silicon/);
for (const asset of ['vortia-download.js', 'platform-apple.svg', 'platform-linux.svg']) {
  assert.ok((await stat(path.join(site, asset))).size > 100);
}
assert.ok((await stat(path.join(root, 'dist/portal/_headers'))).size > 40);
assert.doesNotMatch(sourceCss, /fonts\.googleapis/);
// The generated portal carries its own Arco files and licence, including the mono face.
for (const face of ['-Regular', '-Medium', '-SemiBold', '-Bold', '-ExtraBold', 'Mono-Medium']) {
  const file = 'NodaliaArco' + face + '-1250.woff2';
  assert.ok(sourceCss.includes('/fonts/' + file));
  const content = await readFile(path.join(site, 'fonts', file));
  assert.equal(content.toString('ascii', 0, 4), 'wOF2');
}
assert.ok((await stat(path.join(site, 'fonts/NodaliaArco-OFL.txt'))).size > 0);
const { fit } = await import('./type-metrics.mjs');
for (const line of ['Ábaco', 'Software con oficio.', 'שלום', 'العربية', '日本語', 'A\u0301']) {
  assert.match(fit(line), /^--fs:[0-9.]+cqi;--fs2:[0-9.]+cqi$/);
}
assert.equal(fit('A\u0301rbol'), fit('Árbol'));
assert.notEqual(fit('IIIIIIIIIIII'), fit('MMMMMMMMMMMM'));

assert.match(vortiaHtml, /type="module" src="\/vortia-download\.js\?v=[0-9a-f]{10}"/);
assert.match(iso, /type="module" src="\/nodalix-releases\.js"/);
// Idiomas: cada sitio se publica en cinco idiomas, sin textos pendientes de traducir.
const i18n = await import('./i18n.mjs');
assert.deepEqual(JSON.parse(await readFile(path.join(root, 'dist/i18n-missing.json'), 'utf8')), {}, 'Hay textos sin traducir: revisa dist/i18n-missing.json');
const { funding } = await import('./data.mjs');
assert.equal(funding.monthly.length, 10);
assert.equal(funding.oneTime.length, 8);
const organizationSponsors = 'https://github.com/sponsors/getnodalia';
const personalSponsors = 'https://github.com/sponsors/danielmigueltejedor';
const { githubSponsors, githubSponsorsFallback } = funding.providers;
const fundingDestination = githubSponsors ?? githubSponsorsFallback;
assert.ok(githubSponsors === null || githubSponsors === organizationSponsors);
assert.ok(githubSponsorsFallback === null || githubSponsorsFallback === personalSponsors);
for (const { code, tag, rtl } of i18n.locales) {
  const promo = await readFile(path.join(site, i18n.localePath(code).slice(1), 'index.html'), 'utf8');
  for (const address of ['hello', 'support', 'daniel', 'press', 'security', 'sponsors', 'partnerships', 'research', 'aerospace']) {
    assert.ok(promo.includes(`href="mailto:${address}@getnodalia.com"`), `${code}: falta el contacto ${address}`);
  }
  assert.doesNotMatch(promo, /(?:hola|noreply)@getnodalia\.com/i);
  const page = await readFile(path.join(site, 'sponsor', i18n.localePath(code).slice(1), 'index.html'), 'utf8');
  assert.ok(page.includes('href="mailto:sponsors@getnodalia.com"'));
  const canonical = `https://getnodalia.com/sponsor${i18n.localePath(code)}`;
  assert.ok(promo.includes(`<a class="support-link" href="${canonical}"`), `${code} sin enlace al fondo en la barra superior`);
  assert.ok(promo.includes(`<a href="${canonical}" class="drawer-main drawer-support"`), `${code} sin enlace al fondo en el menú móvil`);
  assert.ok(page.includes(`<a class="support-link" href="${canonical}"`) && /class="support-link"[^>]+aria-current="page"/.test(page));
  assert.ok(sitemap.includes(`<loc>${canonical}</loc>`), `${code} sin URL de patrocinio en el sitemap`);
  assert.ok(page.includes(`<link rel="canonical" href="${canonical}"/>`));
  assert.ok(page.includes(`<html lang="${tag}" data-locale="${code}"${rtl ? ' dir="rtl"' : ''}>`));
  const expected = new Intl.NumberFormat(tag, { style: 'currency', currency: 'USD', currencyDisplay: 'code', maximumFractionDigits: 0 }).format(5000);
  assert.ok(page.includes(`<bdi translate="no">${expected}</bdi>`), `${code} sin cantidad localizada en USD`);
  assert.equal(page.includes(`href="${organizationSponsors}"`), fundingDestination === organizationSponsors);
  assert.equal(page.includes(`href="${personalSponsors}"`), fundingDestination === personalSponsors);
  assert.equal(page.includes('id="sponsor-personal-profile"'), fundingDestination === personalSponsors);
  assert.equal(page.includes('id="sponsor-tiers"'), fundingDestination !== personalSponsors);
  assert.doesNotMatch(page, /buymeacoffee\.com|<progress\b/);
}
for (const code of i18n.localeCodes.filter((item) => item !== 'es')) {
  for (const [key, value] of Object.entries(i18n.dictionaries[code])) {
    assert.ok(value.trim(), `Traducción vacía (${code}): ${key}`);
    assert.deepEqual((value.match(/\{\w+\}/g) || []).sort(), (key.match(/\{\w+\}/g) || []).sort(), `Marcadores distintos (${code}): ${key}`);
  }
}
const productNames = new Set(JSON.parse(await readFile(path.join(root, 'data/apps.json'), 'utf8')).apps?.map((a) => a.name) ?? Object.values(JSON.parse(await readFile(path.join(root, 'data/apps.json'), 'utf8'))).map((a) => a.name));
for (const id of SITES) {
  const base = baseOf(id);
  const spanish = await readFile(path.join(dirOf(id), 'index.html'), 'utf8');
  assert.match(spanish, /<html lang="es"[ >]/);
  assert.ok(spanish.includes('class="lang"') && spanish.includes('nodalia-lang'), `Falta el selector de idioma en ${id}`);
  for (const code of i18n.localeCodes.filter((item) => item !== 'es')) {
    const page = await readFile(path.join(dirOf(id), code, 'index.html'), 'utf8');
    assert.ok(page.includes(`<html lang="${i18n.localeInfo(code).tag}" data-locale="${code}"${i18n.localeInfo(code).rtl ? ' dir="rtl"' : ''}>`), `${id}/${code} sin lang`);
    assert.ok(page.includes(`<link rel="canonical" href="${base}/${code}/"/>`), `${id}/${code} sin canonical propio`);
    for (const other of i18n.localeCodes) assert.ok(page.includes(`hreflang="${i18n.localeInfo(other).tag}" href="${base}${i18n.localePath(other)}"`), `${id}/${code} sin alternate ${other}`);
    assert.ok(page.includes(`hreflang="x-default" href="${base}/"`));
    assert.ok(!/href="https:\/\/getnodalia\.com(?:\/(?:vortia|vinilo|lienzo|forja|pluma|luz|toma|anima|trama|pliego|pulso|agora|letra|celdas|lamina|papel|buzon|hito|codigo|orbe|relieve|onda|circuito|abaco|torno|launcher|nodalix))?\/(?:#[^"]*)?"/.test(page.split('<').filter((tag) => !tag.includes('hreflang')).join('<')), `${id}/${code} enlaza a la versión en español`);
    const h1 = spanish.match(/<h1[^>]*>([^<]*)/)[1];
    if (!productNames.has(h1.trim())) assert.notEqual(page.match(/<h1[^>]*>([^<]*)/)[1], h1, `${id}/${code} con titular sin traducir`);
    JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  }
  for (const code of i18n.localeCodes) assert.ok(sitemap.includes(`<loc>${base}${i18n.localePath(code)}</loc>`), `Sitemap sin ${base}${i18n.localePath(code)}`);
}
assert.ok((await stat(path.join(site, 'i18n.js'))).size > 100);
const vortiaDe = await readFile(path.join(root, 'dist/portal/vortia/de/index.html'), 'utf8');
assert.equal(JSON.parse(vortiaDe.match(/<script type="application\/json" id="i18n">([\s\S]*?)<\/script>/)[1])['Descargar para Linux'], 'Für Linux herunterladen');
assert.equal(i18n.translateHtml('<p title="Hola mundo">Hola <b>mundo</b></p><code>Hola</code>', 'en', { lookup: (key) => ({ 'Hola mundo': 'Hello world', Hola: 'Hello', mundo: 'world' })[key] }), '<p title="Hello world">Hello <b>world</b></p><code>Hola</code>');
assert.equal(i18n.translateHtml('<b translate="no">Luz</b> <i>Luz</i>', 'en', { lookup: (key) => ({ Luz: 'Light' })[key] }), '<b translate="no">Luz</b> <i>Light</i>');
const portalEn = await readFile(path.join(root, 'dist/portal/en/index.html'), 'utf8');
assert.ok(portalEn.includes('translate="no">Luz</'), 'El nombre de la app Luz no debe traducirse');
const clientI18n = await import('../assets/i18n.js');
assert.equal(clientI18n.t('Descargar {type}', { type: 'DMG' }), 'Descargar DMG');
const releasesModule = await import('../assets/releases.js');
assert.equal(releasesModule.isTag('v1.2.3'), true);
assert.equal(releasesModule.isTag('<img src=x>'), false);
assert.equal(releasesModule.relativeDate('2026-01-01T00:00:00Z', Date.parse('2026-01-04T00:00:00Z')), 'hace 3 días');
assert.equal(releasesModule.relativeDate('2026-01-01T00:00:00Z', Date.parse('2026-01-04T00:00:00Z'), 'en'), '3 days ago');
{
  // A cached reading expires: a release published after the first visit shows up (#vortia 0.8.0).
  const memory = new Map();
  const store = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
  const calls = [];
  const answer = (status, body, etag) => ({ status, ok: status >= 200 && status < 300, headers: { get: (h) => (h === 'ETag' ? etag : null) }, json: async () => body });
  let next = answer(200, { tag_name: 'v0.7.1', published_at: '2026-11-13T10:30:40Z' }, '"a"');
  const fetchImpl = async (url, init) => { calls.push(init.headers['If-None-Match'] || ''); return next; };
  const t0 = Date.parse('2026-11-13T15:00:00Z');
  assert.equal((await releasesModule.latest('vortia', { fetchImpl, store, now: t0 })).tag, 'v0.7.1');
  assert.equal((await releasesModule.latest('vortia', { fetchImpl, store, now: t0 + 1000 })).tag, 'v0.7.1');
  assert.equal(calls.length, 1, 'a fresh reading is reused');
  next = answer(304, null, '"a"');
  assert.equal((await releasesModule.latest('vortia', { fetchImpl, store, now: t0 + releasesModule.FRESH_MS + 1 })).tag, 'v0.7.1');
  assert.equal(calls[1], '"a"', 'an expired reading is revalidated with its ETag');
  next = answer(200, { tag_name: 'v0.8.0', published_at: '2026-11-13T15:03:16Z' }, '"b"');
  assert.equal((await releasesModule.latest('vortia', { fetchImpl, store, now: t0 + 3 * releasesModule.FRESH_MS })).tag, 'v0.8.0');
}
assert.match(portal, /data-release="nodalix-os"/);
const viniloHtml = await readFile(path.join(root, 'dist/portal/vinilo/index.html'), 'utf8');
for (const id of ['vinilo', 'lienzo', 'forja', 'pluma', 'luz', 'toma', 'anima', 'trama', 'pliego', 'pulso', 'agora', 'lamina', 'papel', 'buzon', 'hito', 'codigo', 'orbe', 'relieve', 'onda', 'circuito', 'abaco', 'torno']) {
  const html = await readFile(path.join(dirOf(id), 'index.html'), 'utf8');
  assert.match(html, /id="app-primary-download" class="btn btn-primary" href="https:\/\/github\.com\/getnodalia\//, `${id}: botón de descarga`);
  assert.match(html, /id="app-primary-icon"/);
  const downloadCards = html.match(/<article class="vortia-package"[^>]*>[\s\S]*?<\/article>/g) ?? [];
  assert.equal(downloadCards.length, id === 'buzon' ? 1 : 3, `${id}: tarjetas de descarga`); // Buzón is Linux only.
  for (const card of downloadCards) assert.match(card, /<p class="vortia-package-desc">[^<]+<\/p>/);
  assert.match(html, /<script type="application\/json" id="app-download-config">\{"repo":/);
  assert.match(html, /src="\/app-download\.js\?v=[0-9a-f]{10}"/);
}
assert.ok((await stat(path.join(site, 'app-download.js'))).size > 100);
// Every product page offers Nodalia Launcher next to its own download, in every language; the Launcher's own page and the OS do not.
for (const id of SITES.filter((name) => name !== 'portal')) {
  for (const code of ['', ...i18n.localeCodes.filter((name) => name !== 'es').map((name) => `${name}/`)]) {
    const html = await readFile(path.join(dirOf(id), code, 'index.html'), 'utf8');
    const offered = !['launcher', 'nodalix', 'lumbre'].includes(id);
    assert.equal(html.includes('id="instalar-con-launcher"'), offered, `${id}/${code}: oferta de Nodalia Launcher`);
    assert.equal(html.includes('id="launcher-download-config"'), offered, `${id}/${code}: descarga del Launcher`);
    assert.equal(html.includes('href="#instalar-con-launcher"'), offered, `${id}/${code}: enlace desde la cabecera`);
    if (offered) {
      assert.match(html, /id="launcher-primary-download" class="btn btn-primary" href="https:\/\/github\.com\/getnodalia\/nodalia-launcher\//, `${id}/${code}: botón del Launcher`);
      assert.match(html, /src="\/app-download\.js\?v=[0-9a-f]{10}"/, `${id}/${code}: script de descarga`);
    }
  }
}
{
  const html = await readFile(path.join(dirOf('launcher'), 'index.html'), 'utf8');
  assert.match(html, /id="app-primary-download" class="btn btn-primary" href="https:\/\/github\.com\/getnodalia\/nodalia-launcher\//, 'launcher: botón de descarga');
  assert.equal((html.match(/<article class="vortia-package"/g) ?? []).length, 3, 'launcher: tarjetas de Linux, macOS y Windows');
  assert.ok(!html.includes('class="launcher-offer"'), 'el Launcher no se ofrece a sí mismo');
  assert.ok(html.includes('translate="no">Letra</span>') && html.includes('translate="no">Vortia</span>'), 'launcher: muestra las apps que instala');
}
assert.ok(portal.includes('id="launcher-download-config"') && portal.includes('href="https://getnodalia.com/launcher/"'), 'la portada ofrece Nodalia Launcher');

// The page is built from Vinilo's live latest release. While its installers are still being
// uploaded the button links to the release page instead; that must not block the deploy of
// every site. Which file is chosen is checked with fixed data in test-app-download.mjs.
assert.match(viniloHtml, /id="app-primary-download" class="btn btn-primary" href="https:\/\/github\.com\/getnodalia\/vinilo\/releases\/(?:download\/v[0-9.]+\/Vinilo-[0-9.]+-x86_64\.AppImage|tag\/v[0-9.]+|latest)"/);
assert.doesNotMatch(viniloHtml, /aguja/i);
// Screenshots each page serves itself, from assets/screens/<id>/.
for (const [id, shots] of [
  ['buzon', ['buzon-dark.jpg', 'buzon-light.jpg', 'buzon-settings-light.jpg']],
  ['hito', ['hito-dark.jpg', 'hito-light.jpg', 'hito-home-dark.jpg', 'hito-timeline-dark.jpg', 'hito-insights-dark.jpg']],
  ['lamina', ['lamina-editor-dark.jpg', 'lamina-editor-light.jpg', 'lamina-preferences-light.jpg']],
  ['torno', ['torno-dark.jpg', 'torno-light.jpg', 'torno-home-dark.jpg']],
  ['forja', ['forja-dark.jpg', 'forja-home-light.jpg', 'forja-light.jpg']],
  ['pluma', ['pluma-dark.jpg', 'pluma-light.jpg', 'pluma-home-light.jpg']],
  ['toma', ['toma-dark.jpg', 'toma-light.jpg', 'toma-home-light.jpg']],
  ['anima', ['anima-dark.jpg', 'anima-light.jpg', 'anima-home-dark.jpg']],
  ['trama', ['trama-dark.jpg', 'trama-light.jpg', 'trama-home-light.jpg']],
  ['pulso', ['pulso-dark.jpg', 'pulso-light.jpg', 'pulso-home-light.jpg']],
  ['pliego', ['pliego-dark.jpg', 'pliego-light.jpg', 'pliego-home-light.jpg']],
  ['agora', ['agora-voice-dark.jpg', 'agora-light.jpg', 'agora-channel-dark.jpg', 'agora-profile-dark.jpg', 'agora-poll-dark.jpg', 'agora-encryption-dark.jpg']],
  ['letra', ['letra-document-dark.jpg', 'letra-document-light.jpg', 'letra-preferences-dark.jpg']],
  ['celdas', ['celdas-dashboard-dark.jpg', 'celdas-dashboard-light.jpg', 'celdas-home-light.jpg']],
  ['codigo', ['codigo-quality.jpg', 'codigo-terminal.jpg', 'codigo-nodalia-app.jpg']],
]) {
  const html = await readFile(path.join(root, 'dist/portal', id, 'index.html'), 'utf8');
  for (const shot of shots) {
    assert.ok(html.includes(`https://getnodalia.com/${id}/screens/${id}/${shot}`), `${id} sin ${shot}`);
    assert.ok((await stat(path.join(root, 'dist/portal', id, 'screens', id, shot))).size > 10000);
  }
}
const lienzoHtml = await readFile(path.join(root, 'dist/portal/lienzo/index.html'), 'utf8');
for (const shot of ['lienzo-editor-dark.jpg', 'lienzo-editor-light.jpg', 'lienzo-home-dark.jpg']) {
  assert.ok(lienzoHtml.includes(`https://getnodalia.com/lienzo/screens/lienzo/${shot}`), `Lienzo sin ${shot}`);
  assert.ok((await stat(path.join(root, 'dist/portal/lienzo/screens/lienzo', shot))).size > 10000);
}
const forjaHtml = await readFile(path.join(root, 'dist/portal/forja/index.html'), 'utf8');
const tornoHtml = await readFile(path.join(root, 'dist/portal/torno/index.html'), 'utf8');
assert.match(tornoHtml, /<body class="accent-gold[ "]/);
assert.ok(portal.includes('data-release="torno"'), 'Torno no está en las últimas versiones');
assert.match(forjaHtml, /<body class="accent-copper[ "]/);
const plumaHtml = await readFile(path.join(root, 'dist/portal/pluma/index.html'), 'utf8');
assert.match(plumaHtml, /<body class="accent-orange[ "]/);
assert.ok(portal.includes('data-release="pluma"'), 'Pluma no está en las últimas versiones');
const tomaHtml = await readFile(path.join(root, 'dist/portal/toma/index.html'), 'utf8');
assert.match(tomaHtml, /<body class="accent-fuchsia[ "]/);
assert.ok(portal.includes('data-release="toma"'), 'Toma no está en las últimas versiones');
for (const [id, accent] of [['anima', 'periwinkle'], ['trama', 'lilac'], ['pliego', 'indigo'], ['pulso', 'lime'], ['agora', 'teal'], ['hito', 'leaf'], ['codigo', 'jade'], ['orbe', 'saffron'], ['circuito', 'terracotta'], ['abaco', 'plum']]) {
  const html = await readFile(path.join(root, `dist/portal/${id}/index.html`), 'utf8');
  assert.match(html, new RegExp(`<body class="accent-${accent}[ "]`));
  assert.ok(portal.includes(`data-release="${id}"`), `${id} no está en las últimas versiones`);
  // Icons are self-hosted, one 192 px WebP per app, so no page asks a third party for them.
  assert.ok((await stat(path.join(root, `dist/portal/icons/${id}.webp`))).size > 1000, `Falta el icono de ${id}`);
  assert.ok(portal.includes(`https://getnodalia.com/icons/${id}.webp`), `El portal no usa el icono local de ${id}`);
}
// A new drawing has a new address, or caches keep showing the old one.
assert.match(portal, /\/icons\/pluma\.webp\?v=[0-9a-f]{10}"/);
assert.doesNotMatch(portal, /\/icons\/[a-z]+\.webp(?!\?v=[0-9a-f]{10})/, 'Hay iconos de app sin versión en su dirección');
// Relieve joins the latest releases once its first one is published.
assert.match(await readFile(path.join(root, 'dist/portal/relieve/index.html'), 'utf8'), /<body class="accent-bronze[ "]/);
const brujulaHtml = await readFile(path.join(root, 'dist/portal/brujula/index.html'), 'utf8');
assert.match(brujulaHtml, /<body class="accent-green[ "]/);
for (const shot of ['newtab', 'appearance', 'extensions']) assert.ok(brujulaHtml.includes(`getnodalia/brujula/main/docs/screenshots/${shot}.webp`), `Brújula sin ${shot}`);
assert.match(brujulaHtml, /<pre class="code"[^>]*><code>[^<]*makepkg -si/, 'Brújula sin instrucciones de instalación');
assert.match(brujulaHtml, /id="descargas"/, 'Brújula sin sección de descargas');
assert.match(brujulaHtml, /id="app-primary-download"[^>]*href="https:\/\/github\.com\/getnodalia\/brujula\/releases\/download\/v[0-9.]+\/Brujula-[0-9.]+-x86_64\.AppImage"/, 'Brújula sin botón de descarga de la AppImage');
// The old subdomains only redirect, path for path, to the product's page under getnodalia.com.
for (const id of ['vortia', 'vinilo', 'lienzo', 'nodalix']) {
  assert.equal(await readFile(path.join(root, 'dist/legacy', id, '_redirects'), 'utf8'), `/* https://getnodalia.com/${id}/:splat 301\n`);
  assert.match(await readFile(path.join(root, 'dist/legacy', id, 'index.html'), 'utf8'), new RegExp(`url=https://getnodalia\\.com/${id}/"`));
}
// Ningún texto visible habla de proyectos de origen.
for (const id of SITES) {
  const html = await readFile(path.join(dirOf(id), 'index.html'), 'utf8');
  assert.doesNotMatch(html, /Patchy|PhotoCraft|CadCraft|Slipmat|\bfork/i, `${id} menciona un proyecto de origen`);
}
for (const icon of ['platform-apple.svg', 'platform-linux.svg', 'platform-windows.svg']) {
  assert.ok((await stat(path.join(site, icon))).size > 50, `dist/portal/${icon}`);
}
assert.ok((await stat(path.join(root, 'dist/portal/releases.js'))).size > 100);
await import('./test-vortia-download.mjs');
await import('./test-app-download.mjs');
await import('./test-nodalix-releases.mjs');
console.log('✓ Portal y veintiséis productos en getnodalia.com/<app>/, redirecciones de los subdominios, CSS con hash anti-caché, cabeceras, módulos ES y descargas ISO/Vortia validados.');

// Visor de capturas: presente donde hay capturas, ausente donde no, y con sus textos traducidos.
{
  const { step, opensViewer } = await import('../assets/gallery.js');
  assert.equal(step(0, -1, 4), 3);
  assert.equal(step(3, 1, 4), 0);
  assert.equal(step(1, 1, 4), 2);
  assert.equal(step(0, 1, 0), 0);
  assert.equal(opensViewer({ button: 0 }), true);
  for (const modified of [{ button: 1 }, { button: 0, ctrlKey: true }, { button: 0, metaKey: true }, { button: 0, shiftKey: true }, { button: 0, altKey: true }]) assert.equal(opensViewer(modified), false);
  assert.ok((await stat(path.join(site, 'gallery.js'))).size > 1000);
  for (const id of ['brujula', 'vortia', 'vinilo', 'lienzo', 'forja', 'pluma', 'nodalix']) {
    const html = await readFile(path.join(dirOf(id), 'index.html'), 'utf8');
    assert.match(html, /<script type="module" src="\/gallery\.js\?v=[0-9a-f]+"><\/script>/, `${id}: falta el visor de capturas`);
    // Sin JavaScript el enlace sigue llevando a la imagen.
    assert.match(html, /<div class="gallery"><figure[^>]*><a href="https:\/\/[^"]+" target="_blank"/);
    const english = await readFile(path.join(dirOf(id), 'en', 'index.html'), 'utf8');
    for (const text of ['Screenshot viewer', 'Previous image', 'Next image', 'Close', '{n} of {total}']) assert.ok(english.includes(JSON.stringify(text).slice(1, -1)), `${id}/en: falta "${text}"`);
  }
  assert.ok(!(await readFile(path.join(site, 'index.html'), 'utf8')).includes('gallery.js'), 'portal: no tiene capturas');
  for (const rule of ['.lightbox::backdrop', '.lightbox-close', '.lightbox-previous', '.lightbox-next', '.lightbox-button:focus-visible']) assert.ok(sourceCss.includes(rule), `Falta el estilo ${rule}`);
  console.log('✓ Visor de capturas: navegación circular, clics modificados, páginas con y sin capturas, textos traducidos.');
}

{
  // A script that imports a sibling the build does not publish breaks in the browser, not here.
  const { readdir } = await import('node:fs/promises');
  const site = path.join(root, 'dist', 'portal');
  const stamped = await readFile(path.join(site, 'index.html'), 'utf8');
  assert.match(stamped, /<meta name="nodalia-built-at" content="\d{4}-\d{2}-\d{2}T[\d:.]+Z"\/>/, 'las páginas llevan la hora de generación');
  for (const file of (await readdir(site)).filter((name) => name.endsWith('.js'))) {
    const source = await readFile(path.join(site, file), 'utf8');
    for (const [, target] of source.matchAll(/from\s+'\.\/([\w.-]+\.js)'/g)) {
      await stat(path.join(site, target)).catch(() => assert.fail(`${file} importa ${target}, que la build no publica`));
    }
  }
  console.log('✓ Los módulos de las páginas solo importan archivos publicados, y las páginas llevan su hora de generación.');
}

{
  // Every page is painted in one hue: text must stay readable on it in both themes, and the browser bar must match it.
  const { apps } = await import('./data.mjs');
  const { hues, palette, hueCss } = await import('./palette.mjs');
  const luminance = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const tokens = await readFile(path.join(root, 'assets', 'css', '00-tokens.css'), 'utf8');
  const inkOf = { light: tokens.match(/:root\{[^}]*?--ink:(#[0-9A-F]{6})/i)[1], dark: tokens.match(/\[data-theme=dark\]\{[^}]*?--ink:(#[0-9A-F]{6})/i)[1] };
  for (const name of Object.keys(hues)) for (const [theme, colours] of Object.entries(palette(name))) {
    for (const bg of ['bg', 'bg-2', 'surface', 'surface-2']) for (const [role, value] of [['ink', inkOf[theme]], ['text', colours.text], ['muted', colours.muted], ['signal', colours.signal]]) {
      const ratio = contrast(value, colours[bg]);
      assert.ok(ratio >= 4.5, `${name}, ${theme}: --${role} sobre --${bg} tiene contraste ${ratio.toFixed(2)}`);
    }
  }
  assert.equal(await readFile(path.join(root, 'assets', 'css', '05-hues.css'), 'utf8'), hueCss(), 'assets/css/05-hues.css no está al día: node scripts/palette.mjs');
  for (const app of apps) {
    const hue = app.accent || 'aqua';
    assert.ok(hues[hue], `${app.id}: el color «${hue}» no está en scripts/palette.mjs`);
    const page = await readFile(path.join(root, 'dist', 'portal', app.id, 'index.html'), 'utf8');
    for (const theme of ['light', 'dark']) assert.ok(page.includes(`<meta name="theme-color" content="${palette(hue)[theme].bg}" media="(prefers-color-scheme: ${theme})"/>`), `${app.id}: theme-color de ${theme} no coincide con su página`);
  }
  console.log('✓ Los textos se leen (4,5:1) en los dos temas de cada color, y theme-color coincide con la página.');
}

{
  // The cast: every app has its cut-out in both sizes and stands in the group photo exactly once.
  const { apps } = await import('./data.mjs');
  const { cast, rows } = await import('./cast.mjs');
  const { access } = await import('node:fs/promises');
  const home = await readFile(path.join(root, 'dist', 'portal', 'index.html'), 'utf8');
  const crowd = home.slice(home.indexOf('<ul class="crowd"'), home.indexOf('</ul>', home.indexOf('<ul class="crowd"')));
  for (const app of apps) {
    assert.ok(cast[app.id], `${app.id} no tiene figura en scripts/cast.mjs`);
    for (const width of [320, 760]) await access(path.join(root, 'dist', 'portal', 'figures', `${app.id}-${width}.webp`));
    if (cast[app.id].name) assert.equal(crowd.split(`href="${app.url}"`).length - 1, 1, `${app.id} aparece una vez en la portada`);
  }
  assert.equal(rows.flat().length, new Set(rows.flat()).size, 'nadie se repite en la foto de grupo');
  console.log('✓ Cada aplicación tiene su figura y sale una vez en la foto de grupo de la portada.');
}

{
  // Lists and menu paths are written with commas and «›» in the page text, whatever separator the data uses.
  const { punctuate } = await import('./i18n.mjs');
  assert.equal(punctuate('Rust · GTK 4 · .deb', 'es'), 'Rust, GTK 4, .deb');
  assert.equal(punctuate('Linux · macOS', 'ja'), 'Linux、macOS');
  assert.equal(punctuate('ユーザー・インターフェース', 'ja'), 'ユーザー・インターフェース');
  assert.equal(punctuate('Ajustes → Sistema', 'es'), 'Ajustes › Sistema');
}
