// Layout guard (needs Playwright + a Chromium; skipped when absent): the desktop composition of the home page must
// stay as designed, and no viewport from 320px to 1024px may scroll sideways or lose the sticky story figure.
// Run after `npm run build`: node scripts/test-layout.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

let pw;
try { pw = createRequire(import.meta.url)('playwright'); } catch { console.log('layout: playwright not installed, skipped'); process.exit(0); }
const root = new URL('../dist/portal/', import.meta.url).pathname;
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = createServer(async (req, res) => {
  let path = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }); res.end(await readFile(join(root, path))); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
let browser;
try { browser = await pw.chromium.launch(); } catch (e) { console.log('layout: no browser, skipped'); server.close(); process.exit(0); }

const open = async (w, h, path = '') => {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(base + path);
  await page.waitForTimeout(300);
  return page;
};
const box = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, w: r.width, h: r.height }; }, sel);

// Desktop: two columns in the hero and the story, the figure sticks beside the steps.
for (const [w, h] of [[1440, 900], [1920, 1080], [1024, 768]]) {
  const page = await open(w, h);
  const copy = await box(page, '.hero-copy');
  const art = await box(page, '.hero-art');
  assert.ok(art.x > copy.x + copy.w - 2, `${w}: hero art sits beside the copy`);
  const stage = await box(page, '.story-stage');
  const steps = await box(page, '.story-steps');
  assert.ok(steps.x > stage.x + stage.w - 2, `${w}: story steps sit beside the figure`);
  const top = await box(page, '.story');
  await page.evaluate((y) => scrollTo(0, y + 900), top.y);
  const fig = await page.evaluate(() => document.querySelector('.story-sticky figure').getBoundingClientRect().top);
  assert.ok(fig > 0 && fig < 400, `${w}: story figure stays pinned (${fig})`);
  await page.close();
}

// Phones and small tablets, both orientations: no sideways scroll, hero art and pinned story figure visible.
const sizes = [[320, 568], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [568, 320], [667, 375], [844, 390], [932, 430]];
for (const [w, h] of sizes) {
  for (const lang of ['', 'ar/']) {
  const page = await open(w, h, lang);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(over <= 0, `${w}x${h}: horizontal overflow ${over}px`);
  await page.click('.lang summary');
  const menu = await box(page, '.lang ul');
  assert.ok(menu.x >= 0 && menu.x + menu.w <= w + 1, `${w}x${h}: language menu inside the viewport`);
  await page.click('.lang summary');
  const art = await box(page, '.hero-art');
  assert.ok(art.w > 200 && art.x >= 0 && art.x + art.w <= w + 1, `${w}x${h}: hero art fits the viewport`);
  const top = await box(page, '.story');
  await page.evaluate((y) => scrollTo(0, y + 500), top.y);
  const fig = await page.evaluate(() => document.querySelector('.story-sticky').getBoundingClientRect());
  assert.ok(fig.top >= 0 && fig.top < 120 && fig.bottom > 0, `${w}x${h}: story figure pinned (top ${fig.top})`);
  await page.close();
  }
}
// Phones: the download heading stacks, and the version block takes only the height of its own text.
{
  const page = await open(390, 844, 'abaco/');
  const { block, text } = await page.evaluate(() => {
    const el = document.querySelector('.vortia-version-info');
    const last = el.lastElementChild.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { block: r.height, text: last.bottom - r.top };
  });
  assert.ok(block - text < 24, `390: empty space under the version (${Math.round(block - text)}px)`);
  await page.close();
}
await browser.close();
server.close();
console.log('layout: ok');
