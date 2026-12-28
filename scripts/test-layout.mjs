// Layout guard (needs Playwright + a Chromium; skipped when absent): the desktop composition of the home page must
// stay as designed, and no viewport from 320px to 1920px may scroll sideways, in Spanish, Arabic or German.
// Run after `npm run build`: node scripts/test-layout.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

let pw;
try { pw = createRequire(import.meta.url)('playwright'); } catch { console.log('layout: playwright not installed, skipped'); process.exit(0); }
const root = new URL('../dist/portal/', import.meta.url).pathname;
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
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
  const page = await browser.newPage({ viewport: { width: w, height: h }, locale: 'es-ES' });
  // Only this server answers: waiting for pictures on other hosts made every page slow.
  await page.route((url) => url.origin !== new URL(base).origin, (route) => route.abort());
  await page.goto(base + path);
  await page.waitForTimeout(300);
  return page;
};
const box = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, w: r.width, h: r.height }; }, sel);

const inside = (r, w) => r.x >= -1 && r.x + r.w <= w + 1;

// Desktop: the title takes one line and nearly fills the page; the group stands between it and the counter.
for (const [w, h] of [[1440, 900], [1920, 1080], [1024, 768]]) {
  const page = await open(w, h);
  const title = await page.evaluate(() => { const range = document.createRange(); range.selectNodeContents(document.querySelector('.hero-title')); const r = range.getBoundingClientRect(); return { x: r.x, w: r.width, lines: new Set([...range.getClientRects()].map((c) => Math.round(c.y))).size }; });
  const box1 = await box(page, '.hero .fit-box');
  assert.equal(title.lines, 1, `${w}: the title takes one line`);
  assert.ok(title.w > box1.w * 0.9 && title.w <= box1.w + 1, `${w}: the title fills the page (${Math.round(title.w)} of ${Math.round(box1.w)}px)`);
  const crowd = await box(page, '.crowd');
  const counter = await box(page, '.counter');
  assert.ok(crowd.y + crowd.h <= counter.y + 2, `${w}: the group stands behind the counter`);
  assert.ok(counter.y < h, `${w}: the counter starts above the fold`);
  await page.close();
}

// Every size, both orientations: no sideways scroll, the language menu and the title stay inside.
const sizes = [[320, 568], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [568, 320], [667, 375], [844, 390], [932, 430], [1440, 900], [1920, 1080]];
for (const [w, h] of sizes) {
  for (const path of ['', 'ar/', 'de/', 'vortia/', 'nodalix/de/', 'aplicaciones/', 'sponsor/']) {
    const page = await open(w, h, path);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(over <= 0, `${path || '/'} ${w}x${h}: horizontal overflow ${over}px`);
    assert.ok(inside(await box(page, 'h1'), w), `${path || '/'} ${w}x${h}: the title fits`);
    await page.click('.lang summary');
    assert.ok(inside(await box(page, '.lang ul'), w), `${path || '/'} ${w}x${h}: language menu inside the viewport`);
    await page.close();
  }
}

// The stagger must not bring a finished row in front of portraits still rising.
// Pause just before the end, then finish the back row and check the paint order.
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const page = await open(w, h);
  const result = await page.evaluate(() => {
    const crowd = document.querySelector('.crowd');
    const faces = [...crowd.querySelectorAll('.figure')];
    const style = document.createElement('style');
    style.textContent = `
      .crowd li, .crowd .figure, .crowd a::after {
        animation-play-state:paused!important;
        animation-delay:var(--freeze,-749ms)!important;
      }
      .crowd .figure {pointer-events:auto!important}
    `;
    document.head.append(style);
    for (const face of faces) {
      if (getComputedStyle(face).zIndex === '1') face.closest('li').style.setProperty('--freeze', '-751ms');
    }
    const rects = faces.map(face => face.getBoundingClientRect());
    let overlaps = 0, reversed = 0;
    for (const [i, a] of rects.entries()) {
      for (let j = i + 1; j < rects.length; j++) {
        const b = rects[j];
        const left = Math.max(a.left, b.left, 0), right = Math.min(a.right, b.right, innerWidth);
        const top = Math.max(a.top, b.top, 0), bottom = Math.min(a.bottom, b.bottom, innerHeight);
        if (right - left < 4 || bottom - top < 4) continue;
        const stack = document.elementsFromPoint((left + right) / 2, (top + bottom) / 2);
        if (!stack.includes(faces[i]) || !stack.includes(faces[j])) continue;
        overlaps++;
        if (stack.indexOf(faces[i]) < stack.indexOf(faces[j])) reversed++;
      }
    }
    return { overlaps, reversed, animation: getComputedStyle(faces[0]).animationName };
  });
  assert.ok(result.overlaps > 0, `${w}: the check samples overlapping portraits`);
  assert.equal(result.reversed, 0, `${w}: the front portrait always paints last`);
  assert.equal(result.animation, 'rise', `${w}: portraits still rise on entry`);
  await page.close();
}

// Pointing at a family calls its members and borrows its colour; leaving gives both back.
{
  const page = await open(1440, 900);
  const colour = () => page.evaluate(() => /accent-\w+/.exec(document.body.className)?.[0]);
  const before = await colour();
  await page.hover('a[data-family="ingenieria"]');
  assert.equal(await page.locator('.crowd .is-called').count(), 5, 'the five engineers step up');
  assert.notEqual(await colour(), before, 'the page takes the colour of the family');
  await page.mouse.move(700, 120);
  assert.equal(await colour(), before, 'the page takes its own colour back');
  await page.close();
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
