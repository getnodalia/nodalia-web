// Descarga la versión web de cada app (dist/web-apps.json, que escribe build.mjs) y la deja en
// dist/portal/<id>/web/. Se ejecuta al publicar, después de las pruebas:
//   node scripts/web-apps.mjs
//   node scripts/web-apps.mjs pluma=/ruta/pluma-web-0.8.0.zip   una compilación local, para verla con `npm run preview`
// Si una descarga falla se detiene con error y no se publica nada: la web que ya está en línea sigue
// igual, en vez de quedarse con un botón que no lleva a ninguna parte.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Cloudflare Pages rechaza los archivos de más de 25 MiB.
const MAX_FILE = 25 * 1024 * 1024;
// Notas y reglas para otros servidores; las de este están en assets/_headers.
const SKIPPED = new Set(['_headers', '_redirects', '.htaccess', 'HOSTING.md']);

async function download(url) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { 'User-Agent': 'nodalia-web-build' }, signal: AbortSignal.timeout(120_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 4) throw new Error(`${url}: ${error.message}`, { cause: error });
      await new Promise((resolve) => { setTimeout(resolve, 2000 * attempt); });
    }
  }
}

/** Comprueba el zip y lo descomprime en `target`. */
export async function unpack(bytes, target, { name, digest = null }) {
  const sum = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
  if (digest && digest !== sum) throw new Error(`${name}: la suma SHA-256 no coincide`);
  const work = await mkdtemp(path.join(os.tmpdir(), 'web-app-'));
  try {
    const zip = path.join(work, 'app.zip');
    await writeFile(zip, bytes);
    // unzip descarta las rutas que salen de la carpeta de destino.
    execFileSync('/usr/bin/unzip', ['-q', zip, '-d', path.join(work, 'app')]);
    // El zip lleva una sola carpeta, <app>-web-<versión>/.
    const top = await readdir(path.join(work, 'app'));
    if (top.length !== 1) throw new Error(`${name}: se esperaba una sola carpeta`);
    const app = path.join(work, 'app', top[0]);
    const page = await readFile(path.join(app, 'index.html'), 'utf8');
    if (/(?:src|href)="\/[^/]/.test(page)) throw new Error(`${name}: index.html usa rutas absolutas`);
    for (const entry of await readdir(app, { recursive: true, withFileTypes: true })) {
      const file = path.join(entry.parentPath, entry.name);
      if (!entry.isFile() && !entry.isDirectory()) throw new Error(`${name}: ${entry.name} no es un archivo normal`);
      if (entry.isFile() && (await stat(file)).size > MAX_FILE) throw new Error(`${name}: ${entry.name} pasa de 25 MiB`);
    }
    await rm(target, { recursive: true, force: true });
    await mkdir(path.dirname(target), { recursive: true });
    await cp(app, target, { recursive: true, filter: (source) => !SKIPPED.has(path.basename(source)) });
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = (id) => path.join(root, 'dist', 'portal', id, 'web');
  const local = process.argv.slice(2).map((arg) => arg.split(/=(.*)/s));
  for (const [id, zip] of local) {
    if (!/^[a-z0-9-]+$/.test(id) || !zip) throw new Error('Uso: node scripts/web-apps.mjs [<id>=<zip>…]');
    await unpack(await readFile(zip), target(id), { name: path.basename(zip) });
    console.log(`✓ ${id}: ${path.basename(zip)} (local)`);
  }
  if (!local.length) {
    for (const app of JSON.parse(await readFile(path.join(root, 'dist', 'web-apps.json'), 'utf8'))) {
      await unpack(await download(app.url), target(app.id), app);
      console.log(`✓ ${app.id}: ${app.name}`);
    }
  }
}
