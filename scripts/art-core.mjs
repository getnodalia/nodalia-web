// Original generative artwork for the site: every figure is computed here, deterministically, and
// inlined as SVG. Colours come from CSS variables (--art-*, --p1…--p6) so each theme paints its own.
// Nothing here is a screenshot or a result of any Nodalia app: the captions on the pages say so.

export const f = (n) => (Math.round(n * 10) / 10).toString();
export const f2 = (n) => (Math.round(n * 100) / 100).toString();

// Small deterministic PRNG, so a build never changes a figure by itself.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const poly = (pts, close = false) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${close ? 'Z' : ''}`;

// ---------- Potential flow past a Joukowski aerofoil (analytic, exact up to the integrator) ----------
// A circle of radius a centred at zc, mapped by ζ = z + 1/z, gives an aerofoil. The flow around the circle with
// the circulation that satisfies the Kutta condition is known in closed form, so its streamlines are real
// streamlines of the potential flow around that aerofoil. It is an illustration, not a result from Vortia.
export function joukowski({ eps = 0.1, delta = 0.07, alpha = 0.1, streams = 15, span = 2.3 } = {}) {
  const zc = [-eps, delta];
  const a = Math.hypot(1 - zc[0], zc[1]);
  const beta = Math.asin(delta / a);
  const gamma = 4 * Math.PI * a * Math.sin(alpha + beta); // U = 1
  const cmul = ([p, q], [r, s]) => [p * r - q * s, p * s + q * r];
  const cdiv = ([p, q], [r, s]) => { const d = r * r + s * s; return [(p * r + q * s) / d, (q * r - p * s) / d]; };
  // Velocity (u, v) at a point of the circle plane.
  const vel = (x, y) => {
    const xi = [x - zc[0], y - zc[1]];
    const ea = [Math.cos(alpha), -Math.sin(alpha)]; // e^{-iα}
    const eb = [Math.cos(alpha), Math.sin(alpha)];  // e^{+iα}
    const xi2 = cmul(xi, xi);
    const t2 = cdiv([a * a * eb[0], a * a * eb[1]], xi2);
    const t3 = cdiv([0, gamma / (2 * Math.PI)], xi);
    const w = [ea[0] - t2[0] + t3[0], ea[1] - t2[1] + t3[1]]; // u − iv
    return [w[0], -w[1]];
  };
  const map = (x, y) => { const d = x * x + y * y; return [x + x / d, y - y / d]; };
  const body = [];
  for (let i = 0; i <= 180; i += 1) {
    const th = (i / 180) * Math.PI * 2;
    body.push(map(zc[0] + a * Math.cos(th), zc[1] + a * Math.sin(th)));
  }
  const lines = [];
  for (let k = 0; k < streams; k += 1) {
    const y0 = -span + (2 * span * k) / (streams - 1);
    let x = -5.2, y = y0;
    const pts = [];
    for (let step = 0; step < 900; step += 1) {
      const rr = Math.hypot(x - zc[0], y - zc[1]);
      if (rr < a * 0.985) break;
      pts.push(map(x, y));
      const h = Math.min(0.09, 0.05 * Math.max(0.3, rr - a + 0.2));
      const k1 = vel(x, y);
      const sp = Math.hypot(k1[0], k1[1]) || 1;
      const dt = h / sp;
      const k2 = vel(x + 0.5 * dt * k1[0], y + 0.5 * dt * k1[1]);
      const k3 = vel(x + 0.5 * dt * k2[0], y + 0.5 * dt * k2[1]);
      const k4 = vel(x + dt * k3[0], y + dt * k3[1]);
      x += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      y += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      if (x > 5.4) break;
    }
    if (pts.length > 8) lines.push(pts);
  }
  return { body, lines, a, zc };
}

// ---------- The shapes the hero story morphs between (all with the same number of points) ----------
export const N = 160;
const resample = (pts, n = N) => {
  const d = [0];
  for (let i = 1; i < pts.length; i += 1) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = d[d.length - 1] || 1;
  const out = [];
  let j = 1;
  for (let i = 0; i < n; i += 1) {
    const t = (i / (n - 1)) * total;
    while (j < d.length - 1 && d[j] < t) j += 1;
    const span = d[j] - d[j - 1] || 1;
    const u = (t - d[j - 1]) / span;
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * u, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * u]);
  }
  return out;
};
const cubic = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return [0, 1].map((i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]);
};

// Frame: 640 × 480, origin top-left. Every shape is drawn inside it.
export const frame = { w: 640, h: 480 };
export const bezierPts = { p0: [70, 360], p1: [180, 70], p2: [400, 430], p3: [570, 120] };
export const shapes = (() => {
  const cx = 320, cy = 240;
  const circle = [];
  for (let i = 0; i < 400; i += 1) { const t = (i / 399) * Math.PI * 2 - Math.PI / 2; circle.push([cx + 150 * Math.cos(t), cy + 150 * Math.sin(t)]); }
  const curve = [];
  for (let i = 0; i < 400; i += 1) curve.push(cubic(bezierPts.p0, bezierPts.p1, bezierPts.p2, bezierPts.p3, i / 399));
  const jk = joukowski({ streams: 3 });
  // Aerofoil: start at the trailing edge, over the upper side to the nose and back under it.
  let body = jk.body.map(([x, y]) => [x, -y]);
  const s = 118;
  body = body.map(([x, y]) => [cx + x * s, cy + y * s]);
  let start = 0;
  body.forEach((p, i) => { if (p[0] > body[start][0]) start = i; });
  body = [...body.slice(start), ...body.slice(1, start + 1)];
  const wave = [];
  for (let i = 0; i < 400; i += 1) {
    const x = 40 + (i / 399) * 560, u = i / 399;
    wave.push([x, cy + Math.sin(u * Math.PI * 6) * 70 * (0.35 + 0.65 * Math.sin(u * Math.PI)) + Math.sin(u * Math.PI * 17) * 12 * Math.sin(u * Math.PI)]);
  }
  const ring = [];
  for (let i = 0; i < 400; i += 1) { const t = (i / 399) * Math.PI * 2 - Math.PI / 2; ring.push([cx + 96 * Math.cos(t), cy + 96 * Math.sin(t)]); }
  return [circle, curve, body, wave, ring].map((pts) => resample(pts));
})();

// ---------- Decoration shared by figures ----------
export const gridLines = (w, h, step, cls = 'a-grid') => {
  let d = '';
  for (let x = step; x < w; x += step) d += `M${x} 0V${h}`;
  for (let y = step; y < h; y += step) d += `M0 ${y}H${w}`;
  return `<path class="${cls}" d="${d}"/>`;
};
export const tick = (x1, y1, x2, y2) => `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
export const label = (x, y, text, cls = 'a-label', anchor = 'start') => `<text class="${cls}" x="${f(x)}" y="${f(y)}" text-anchor="${anchor}">${text}</text>`;
