// La versión web de las apps: el botón, la comparación con el escritorio, sus traducciones y el
// desempaquetado del zip. test.mjs lo importa después de generar el sitio con NODALIA_WEB_PREVIEW=1.
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apps } from './data.mjs';
import { slim } from './releases.mjs';
import { localeCodes } from './i18n.mjs';
import { unpack } from './web-apps.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const page = (id, code = '') => readFile(path.join(root, 'dist', 'portal', id, code, 'index.html'), 'utf8');
const withWeb = apps.filter((app) => app.web);
assert.ok(withWeb.length > 0);
assert.deepEqual(JSON.parse(await readFile(path.join(root, 'dist', 'i18n-missing.json'), 'utf8')), {}, 'La versión web tiene textos sin traducir: revisa dist/i18n-missing.json');

for (const app of withWeb) {
  const spanish = await page(app.id);
  const links = spanish.match(new RegExp(`href="/${app.id}/web/\\?lang=es" target="_blank" rel="noopener"`, 'g')) || [];
  assert.equal(links.length, 2, `${app.id}: faltan los botones de la versión web`);
  assert.match(spanish, /<section class="section web-section" id="version-web">/);
  assert.ok(spanish.includes('href="#version-web"'), `${app.id}: nada lleva a la comparación`);
  for (const [name, inWeb, inDesktop] of app.web.differences) for (const text of [name, inWeb, inDesktop]) assert.ok(spanish.includes(text), `${app.id}: falta «${text}»`);
  // Cada idioma abre la aplicación en ese idioma.
  for (const code of localeCodes.filter((item) => item !== 'es')) assert.ok((await page(app.id, code)).includes(`href="/${app.id}/web/?lang=${code}"`), `${app.id}/${code}: la versión web no se abre en su idioma`);
}
for (const app of apps.filter((item) => !item.web)) assert.ok(!(await page(app.id)).includes('version-web'), `${app.id}: no tiene versión web`);

// Solo los zips web guardan su suma, y solo si es una suma.
const url = 'https://github.com/getnodalia/pluma/releases/download/v1.0.0/';
const digest = `sha256:${'a'.repeat(64)}`;
const asset = (name, sum) => ({ name, size: 1, browser_download_url: `${url}${name}`, digest: sum });
const slimmed = slim('pluma', { tag_name: 'v1.0.0', assets: [asset('pluma-web-1.0.0.zip', digest), asset('pluma-web-1.0.1.zip', 'md5:x'), asset('Pluma-1.0.0.dmg', digest)] });
assert.deepEqual(slimmed.assets.map((item) => item.digest), [digest, undefined, undefined]);

const work = await mkdtemp(path.join(os.tmpdir(), 'web-apps-test-'));
try {
  const zipOf = async (name, files) => {
    const dir = path.join(work, name);
    for (const [file, content] of Object.entries(files)) {
      await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await writeFile(path.join(dir, file), content);
    }
    execFileSync('/usr/bin/zip', ['-qr', path.join(work, `${name}.zip`), '.'], { cwd: dir });
    return readFile(path.join(work, `${name}.zip`));
  };
  const target = path.join(work, 'out', 'web');
  const good = await zipOf('good', { 'app-web-1/index.html': '<script src="./a.js"></script>', 'app-web-1/app/a.part-aa': 'x', 'app-web-1/_headers': '/*', 'app-web-1/HOSTING.md': '#' });
  const sum = `sha256:${createHash('sha256').update(good).digest('hex')}`;
  await unpack(good, target, { name: 'good', digest: sum });
  assert.deepEqual((await readdir(target)).sort(), ['app', 'index.html'], 'las reglas de otros servidores no se publican');
  await assert.rejects(unpack(good, target, { name: 'good', digest }), /SHA-256/);
  assert.deepEqual((await readdir(target)).sort(), ['app', 'index.html'], 'un zip rechazado no toca lo que había');
  await assert.rejects(unpack(await zipOf('absolute', { 'app/index.html': '<script src="/a.js"></script>' }), target, { name: 'absolute' }), /rutas absolutas/);
  await assert.rejects(unpack(await zipOf('two', { 'a/index.html': '', 'b/index.html': '' }), target, { name: 'two' }), /una sola carpeta/);
  await assert.rejects(unpack(await zipOf('big', { 'app/index.html': '', 'app/big': Buffer.alloc(25 * 1024 * 1024 + 1) }), target, { name: 'big' }), /25 MiB/);
} finally {
  await rm(work, { recursive: true, force: true });
}
console.log(`✓ Versión web: ${withWeb.map((app) => app.name).join(', ')}, con botones, comparación, traducciones y zip comprobado.`);
