// The home page's two large pieces: the opening plate and the figure that changes as the visitor scrolls.
import { f, f2, rng, poly, joukowski, shapes, bezierPts, gridLines, label } from './art-core.mjs';

// Opening plate: potential flow past an aerofoil, an orbit carrying the portraits of the apps, a Bézier curve.
const ZOOM = 1.16;
export function heroPlate(portraits) {
  const W = 900, H = 820;
  const jk = joukowski({ streams: 27, alpha: 0.13, eps: 0.12, delta: 0.08, span: 4.8 });
  const s = 100, cx = 462, cy = 394;
  const P = ([x, y]) => [cx + x * s, cy - y * s];
  let out = `<svg class="plate-svg hero-plate" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ilustración: líneas de corriente alrededor de un perfil aerodinámico, una órbita con los retratos de las aplicaciones y una curva Bézier" focusable="false">`;
  out += gridLines(W, H, 50);
  // Streamlines. A few carry the pigment and drift, so the figure breathes without ever being a simulation.
  jk.lines.forEach((l, i) => {
    const cls = i % 5 === 2 ? 'a-line a-st1 flow-drift' : i % 7 === 3 ? 'a-line a-st4 flow-drift' : 'a-hair flow-line';
    out += `<path class="${cls}" style="--d:${(i % 6) * 0.7}s" d="${poly(l.map(P))}"/>`;
  });
  out += `<path class="a-fill2" d="${poly(jk.body.map(P), true)}"/>`;
  out += `<path class="a-line a-thick" d="${poly(jk.body.map(P), true)}"/>`;
  // Orbit: a true circle with the portraits evenly spaced along it, so none crowd or overlap.
  const ox = 450, oy = 394, R = 290;
  out += `<circle class="a-line a-orbit" cx="${ox}" cy="${oy}" r="${R}"/>`;
  out += `<path class="a-hair" d="M${ox - R - 18} ${oy}H${ox + R + 18}M${ox} ${oy - R - 18}V${oy + R + 18}"/>`;
  const n = portraits.length;
  const r = Math.min(27, Math.floor((Math.PI * R) / n) - 5);
  portraits.forEach((p, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = ox + Math.cos(a) * R, y = oy + Math.sin(a) * R;
    // The app icons carry a transparent margin of about 6% (and a rounded tile), so the artwork is drawn slightly larger than the medal and clipped by it: the tile then reaches the ring all the way round.
    // An explicit clipPath in user space: Safari resolves CSS clip-path circle(50%) on <image> against a different box and leaves a ring of background.
    out += `<g><clipPath id="medal-${i}"><circle cx="${f(x)}" cy="${f(y)}" r="${r}"/></clipPath><circle class="a-medal-bg" cx="${f(x)}" cy="${f(y)}" r="${r}"/><image href="${p.href}" x="${f(x - r * ZOOM)}" y="${f(y - r * ZOOM)}" width="${2 * r * ZOOM}" height="${2 * r * ZOOM}" preserveAspectRatio="xMidYMid slice" clip-path="url(#medal-${i})" aria-hidden="true"/><circle class="a-ring a-medal" cx="${f(x)}" cy="${f(y)}" r="${r}"/></g>`;
  });
  // Bézier
  const b = [[40, 784], [260, 724], [500, 810], [860, 744]];
  out += `<path class="a-line a-st1 a-thick" d="M${b[0]}C${b[1]} ${b[2]} ${b[3]}"/><path class="a-hair" d="M${b[0]}L${b[1]}M${b[3]}L${b[2]}"/>`;
  out += `<circle class="a-knob" cx="${b[1][0]}" cy="${b[1][1]}" r="5"/><circle class="a-knob" cx="${b[2][0]}" cy="${b[2][1]}" r="5"/><rect class="a-anchor" x="${b[0][0] - 6}" y="${b[0][1] - 6}" width="12" height="12"/><rect class="a-anchor" x="${b[3][0] - 6}" y="${b[3][1] - 6}" width="12" height="12"/>`;
  out += label(36, 40, 'FIG. 1 — FLUJO POTENCIAL ALREDEDOR DE UN PERFIL', 'a-label') + label(36, 58, 'SOLUCIÓN ANALÍTICA · ILUSTRACIÓN, NO UNA SIMULACIÓN', 'a-label a-dim');
  return `${out}</svg>`;
}

// ---- The story figure ----
const cx = 320, cy = 240;
const lerpShape = (n) => shapes[n];
function decorations() {
  let g = '';
  // 0 · geometry
  g += `<g class="st st-0">${gridLines(640, 480, 40)}<path class="a-hair" d="M40 ${cy}H600M${cx} 30V450"/><path class="a-line a-st2" d="M${cx} ${cy}L${cx + 106} ${cy - 106}"/><circle class="a-fill2" cx="${cx + 106}" cy="${cy - 106}" r="5"/><circle class="a-fill1" cx="${cx}" cy="${cy}" r="4"/><path class="a-line a-st1" d="M${cx + 46} ${cy}A46 46 0 0 0 ${cx + 33} ${cy - 33}"/>${label(cx + 118, cy - 118, 'r', 'a-num')}${label(40, 462, 'x² + y² = r²', 'a-label')}${label(600, 462, 'FIG. 1 — UN CÍRCULO', 'a-label', 'end')}</g>`;
  // 1 · curve
  const { p0, p1, p2, p3 } = bezierPts;
  g += `<g class="st st-1">${gridLines(640, 480, 40)}<path class="a-hair" d="M${p0}L${p1}M${p3}L${p2}"/><circle class="a-knob" cx="${p1[0]}" cy="${p1[1]}" r="6"/><circle class="a-knob" cx="${p2[0]}" cy="${p2[1]}" r="6"/><rect class="a-anchor" x="${p0[0] - 7}" y="${p0[1] - 7}" width="14" height="14"/><rect class="a-anchor" x="${p3[0] - 7}" y="${p3[1] - 7}" width="14" height="14"/>${label(40, 462, 'B(t) = (1−t)³P₀ + 3(1−t)²t P₁ + 3(1−t)t² P₂ + t³P₃', 'a-label')}${label(600, 36, 'FIG. 2 — UNA CURVA', 'a-label', 'end')}</g>`;
  // 2 · aerofoil + streamlines
  const jk = joukowski({ streams: 15, alpha: 0.13, eps: 0.12, delta: 0.08, span: 2.4 });
  const S = 118;
  const P = ([x, y]) => [cx + x * S, cy - y * S];
  g += `<g class="st st-2"><clipPath id="story-clip"><rect x="0" y="0" width="640" height="480"/></clipPath><g clip-path="url(#story-clip)">${jk.lines.map((l, i) => `<path class="${i % 4 === 1 ? 'a-line a-st1' : 'a-hair'}" d="${poly(l.map(P))}"/>`).join('')}</g>${label(40, 462, 'U∞ →  Γ por la condición de Kutta', 'a-label')}${label(600, 36, 'FIG. 3 — UN PERFIL', 'a-label', 'end')}</g>`;
  // 3 · signal
  const r = rng(4);
  let bars = '';
  for (let i = 0; i < 56; i += 1) { const h = 14 + Math.abs(Math.sin(i * 0.37) * 60) + r() * 24; bars += `<rect class="a-fill4" x="${40 + i * 10}" y="${440 - h}" width="6" height="${f(h)}" opacity="${f2(0.25 + r() * 0.5)}"/>`; }
  g += `<g class="st st-3">${bars}<path class="a-hair" d="M40 ${cy}H600"/>${label(40, 462, 't →', 'a-label')}${label(600, 36, 'FIG. 4 — UNA SEÑAL', 'a-label', 'end')}</g>`;
  // 4 · work
  g += `<g class="st st-4"><rect class="a-paper" x="150" y="40" width="340" height="400"/><rect class="a-line" x="150" y="40" width="340" height="400" fill="none"/><rect class="a-fill2" x="150" y="40" width="340" height="14"/><rect class="a-ink" x="180" y="360" width="150" height="14"/><rect class="a-ink a-dim" x="180" y="386" width="220" height="5"/><rect class="a-ink a-dim" x="180" y="400" width="180" height="5"/><rect class="a-fill3" x="440" y="380" width="22" height="22"/>${label(600, 36, 'FIG. 5 — UNA OBRA', 'a-label', 'end')}</g>`;
  return g;
}

export function storyFigure(active, d) {
  return `<svg class="plate-svg story-svg" viewBox="0 0 640 480" role="img" aria-label="Figura que pasa de un círculo a una curva, un perfil, una señal y una obra" focusable="false" data-active="${active}">
${decorations()}
<path class="story-path" d="${d || poly(shapes[active], active !== 1 && active !== 3)}"/>
</svg>`;
}

export const storyShapes = () => shapes.map((pts) => pts.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]));
