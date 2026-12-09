// One original composition per family. Each is a plate: it can stand alone as an illustration.
import { f, rng, poly, gridLines, label } from './art-core.mjs';

const svgOpen = (w, h, name, title) => `<svg class="plate-svg plate-${name}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}" focusable="false">`;
const rect = (x, y, w, h, cls = '', extra = '') => `<rect class="${cls}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${extra}/>`;
const circ = (x, y, r, cls = '', extra = '') => `<circle class="${cls}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"${extra}/>`;
const path = (d, cls = '', extra = '') => `<path class="${cls}" d="${d}"${extra}/>`;
const textLines = (x, y, w, n, seed, cls = 'a-ink', gap = 9, h = 3) => {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i += 1) {
    const len = i === n - 1 ? w * (0.3 + r() * 0.3) : w * (0.82 + r() * 0.18);
    out += rect(x, y + i * gap, len, h, cls);
  }
  return out;
};

// I · Oficina: a document, a sheet and a slide on one table.
export function plateOffice() {
  const r = rng(11);
  let s = svgOpen(960, 640, 'office', 'Composición con un documento, una hoja de cálculo y una diapositiva');
  s += gridLines(960, 640, 40);
  // Sheet of numbers
  s += `<g class="a-sheet">${rect(320, 190, 400, 300, 'a-paper')}`;
  let d = '';
  for (let i = 1; i < 7; i += 1) d += `M${320 + i * 400 / 7} 190V490`;
  for (let j = 1; j < 10; j += 1) d += `M320 ${190 + j * 30}H720`;
  s += path(d, 'a-hair') + rect(320, 190, 400, 30, 'a-wash3');
  for (let j = 2; j < 7; j += 1) for (let i = 0; i < 4; i += 1) s += rect(330 + i * 57, 195 + j * 30 + 11, 20 + r() * 26, 3, 'a-ink');
  // Chart on the sheet
  s += rect(500, 320, 205, 150, 'a-paper2');
  const bars = [0.35, 0.5, 0.42, 0.7, 0.62, 0.9];
  bars.forEach((v, i) => { s += rect(512 + i * 31, 462 - v * 120, 20, v * 120, i === 5 ? 'a-fill3' : 'a-fill3 a-dim'); });
  s += path(`M512 440C560 420 590 380 620 392S670 350 700 335`, 'a-line a-st1 a-thick') + circ(700, 335, 4.5, 'a-fill1');
  s += `</g>`;
  // Document
  s += `<g class="a-doc">${rect(90, 80, 300, 450, 'a-paper')}`;
  s += rect(120, 118, 170, 10, 'a-fill1') + rect(120, 140, 110, 5, 'a-ink a-dim');
  s += path('M120 168H360', 'a-hair') + textLines(120, 184, 240, 9, 5) + rect(120, 292, 5, 62, 'a-fill1') + textLines(136, 298, 210, 4, 8, 'a-ink a-dim', 13) + textLines(120, 372, 240, 9, 21);
  s += path('M90 80H390V530H90Z', 'a-line') + path('M135 100V510M345 100V510', 'a-guide') + `</g>`;
  // Slide
  s += `<g class="a-slide">${rect(560, 70, 330, 186, 'a-paper')}`;
  s += circ(800, 165, 64, 'a-fill2') + circ(760, 165, 64, 'a-ring2');
  s += rect(584, 100, 150, 12, 'a-ink') + rect(584, 122, 96, 6, 'a-ink a-dim') + rect(584, 214, 40, 3, 'a-fill2') + path('M560 70H890V256H560Z', 'a-line') + `</g>`;
  // Signature, fold, labels
  s += path('M130 574c26-40 46-46 52-20s-14 40 8 20 40-52 56-34-6 36 18 20 36-26 52-18', 'a-line a-st1 a-thick');
  s += path('M890 560L930 560L930 600', 'a-hair') + label(90, 62, 'FIG. I.1 — DOCUMENTO', 'a-label') + label(320, 176, 'HOJA', 'a-label') + label(560, 56, 'DIAPOSITIVA 16:9', 'a-label');
  return `${s}</svg>`;
}

// II · Creatividad: layers, masks, frames and a colour strip.
export function plateCreative() {
  let s = svgOpen(960, 640, 'creative', 'Composición con círculos superpuestos, una curva con tiradores y una tira de fotogramas');
  s += `<g class="a-blend">${circ(360, 290, 190, 'a-fill2')}${circ(520, 250, 170, 'a-fill1')}${circ(470, 400, 160, 'a-fill4')}</g>`;
  s += circ(360, 290, 190, 'a-ring') + circ(520, 250, 170, 'a-ring') + circ(470, 400, 160, 'a-ring');
  // Bézier through the composition with handles
  const p0 = [110, 520], p1 = [250, 120], p2 = [620, 560], p3 = [860, 150];
  s += path(`M${p0}C${p1} ${p2} ${p3}`, 'a-line a-thick');
  s += path(`M${p0}L${p1}M${p3}L${p2}`, 'a-hair');
  for (const p of [p1, p2]) s += circ(p[0], p[1], 5, 'a-knob');
  for (const p of [p0, p3]) s += rect(p[0] - 6, p[1] - 6, 12, 12, 'a-anchor');
  // Film strip
  s += rect(640, 60, 260, 70, 'a-paper');
  for (let i = 0; i < 4; i += 1) s += rect(650 + i * 63, 72, 50, 46, i === 1 ? 'a-fill3' : 'a-wash1');
  for (let i = 0; i < 13; i += 1) s += rect(646 + i * 19.5, 64, 7, 4, 'a-ink a-dim') + rect(646 + i * 19.5, 122, 7, 4, 'a-ink a-dim');
  // Swatches
  ['a-fill1', 'a-fill2', 'a-fill3', 'a-fill4', 'a-fill5', 'a-fill6', 'a-ink'].forEach((c, i) => { s += rect(90 + i * 44, 572, 36, 36, c); });
  // Crop marks
  s += path('M60 40H100M60 40V80M900 600H860M900 600V560M60 600H100M60 600V560', 'a-hair');
  s += label(640, 150, 'FIG. II.1 — SECUENCIA', 'a-label') + label(90, 560, 'PALETA', 'a-label');
  return `${s}</svg>`;
}

// III · Ingeniería: a drawing of a part, with dimensions.
export function plateEngineering() {
  let s = svgOpen(960, 640, 'engineering', 'Plano técnico de una pieza con vistas, cotas y un cajetín');
  s += gridLines(960, 640, 20, 'a-grid a-grid-fine');
  // Front view
  s += rect(130, 160, 300, 190, 'a-paper') + path('M130 160H430V350H130Z', 'a-line a-thick');
  s += circ(280, 255, 58, 'a-paper2') + circ(280, 255, 58, 'a-line a-thick') + circ(280, 255, 20, 'a-line a-st1');
  s += path('M110 255H450M280 140V370', 'a-center');
  // Top view
  s += path('M130 400H430V470H130Z', 'a-line a-thick') + path('M262 400V470M298 400V470', 'a-line');
  s += path('M280 385V485', 'a-center');
  // Section hatching
  let hatch = '';
  for (let i = 0; i < 12; i += 1) hatch += `M${520 + i * 18} 160L${520 + i * 18 - 70} 230`;
  s += `<g class="a-hatch">${path(hatch, 'a-hair a-st1')}</g>`;
  // Isometric solid
  const iso = (x, y, z) => [640 + (x - y) * 0.866 * 62, 330 + (x + y) * 0.5 * 62 - z * 62];
  const v = [iso(0, 0, 0), iso(2, 0, 0), iso(2, 2, 0), iso(0, 2, 0), iso(0, 0, 1.5), iso(2, 0, 1.5), iso(2, 2, 1.5), iso(0, 2, 1.5)];
  s += path(`${poly([v[4], v[5], v[6], v[7]], true)}${poly([v[0], v[4]])}${poly([v[1], v[5]])}${poly([v[2], v[6]])}`, 'a-line a-thick');
  s += path(`${poly([v[3], v[7]])}${poly([v[0], v[3]])}${poly([v[3], v[2]])}${poly([v[0], v[1]])}${poly([v[1], v[2]])}`, 'a-hair');
  s += path(`${poly([v[4], v[5], v[6], v[7]], true)}`, 'a-fill1 a-alpha');
  // Dimension lines
  const dim = (x1, y1, x2, y2, text, tx, ty) => `${path(`M${x1} ${y1}L${x2} ${y2}`, 'a-line a-st2')}${path(`M${x1} ${y1 - 5}V${y1 + 5}M${x2} ${y2 - 5}V${y2 + 5}`.replace(/V/g, 'V'), 'a-line a-st2')}${label(tx, ty, text, 'a-label a-dimtext', 'middle')}`;
  s += dim(130, 130, 430, 130, '120', 280, 122);
  s += path('M470 160H488M470 350H488M480 160V350', 'a-line a-st2') + label(498, 262, '76', 'a-label a-dimtext');
  s += label(280, 190, 'Ø 24', 'a-label a-dimtext', 'middle');
  // Title block
  s += path('M600 470H900V600H600Z M600 500H900 M600 530H900 M600 560H900 M740 470V600', 'a-line');
  s += rect(612, 480, 90, 8, 'a-ink') + rect(612, 510, 60, 6, 'a-ink a-dim') + rect(612, 540, 76, 6, 'a-ink a-dim') + rect(612, 572, 50, 6, 'a-ink a-dim');
  s += label(752, 490, 'ESC 1:1', 'a-label') + label(752, 520, 'MM', 'a-label') + label(752, 550, 'HOJA 1/1', 'a-label') + label(130, 120, 'FIG. III.1 — PIEZA', 'a-label');
  return `${s}</svg>`;
}

// IV · Empresa: a network of conversations and a plan on a timeline.
export function plateEnterprise() {
  const r = rng(77);
  let s = svgOpen(960, 640, 'enterprise', 'Red de nodos conectados y un diagrama de plazos con hitos');
  const nodes = [[180, 140], [330, 90], [470, 180], [620, 110], [770, 170], [260, 270], [420, 320], [580, 270], [730, 330], [160, 380], [340, 440]];
  const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 2], [2, 6], [6, 7], [7, 3], [7, 8], [4, 8], [5, 9], [6, 10], [9, 10], [1, 5]];
  for (const [a, b] of edges) {
    const [x1, y1] = nodes[a], [x2, y2] = nodes[b];
    const mx = (x1 + x2) / 2 + (r() - 0.5) * 50, my = (y1 + y2) / 2 + (r() - 0.5) * 50;
    s += path(`M${x1} ${y1}Q${f(mx)} ${f(my)} ${x2} ${y2}`, 'a-hair a-edge');
  }
  nodes.forEach(([x, y], i) => {
    const big = [2, 6, 7].includes(i);
    s += circ(x, y, big ? 22 : 12, big ? 'a-fill4' : 'a-paper') + circ(x, y, big ? 22 : 12, 'a-ring');
    if (big) s += rect(x - 8, y - 5, 16, 3, 'a-paper') + rect(x - 8, y + 2, 10, 3, 'a-paper');
  });
  // Plan
  const bars = [[110, 500, 200, 'a-fill4'], [250, 528, 260, 'a-fill4 a-dim'], [400, 556, 190, 'a-fill1'], [560, 584, 230, 'a-fill1 a-dim']];
  s += path('M90 480V610M250 480V610M410 480V610M570 480V610M730 480V610M890 480V610', 'a-grid');
  for (const [x, y, w, c] of bars) s += rect(x, y - 9, w, 18, c);
  s += path('M690 490L706 506L690 522L674 506Z', 'a-fill3') + path('M690 522V610', 'a-hair a-dash');
  s += path('M310 509C330 540 340 520 400 547M590 566C620 572 632 580 650 584', 'a-line a-st2');
  s += label(90, 470, 'FIG. IV.1 — CONVERSACIONES E HITOS', 'a-label') + label(690, 636, 'HITO', 'a-label', 'middle');
  return `${s}</svg>`;
}

// V · Desarrollo e inteligencia: code, a syntax tree and a block of local compute.
export function plateDev() {
  const r = rng(5);
  let s = svgOpen(960, 640, 'dev', 'Líneas de código, un árbol sintáctico y una matriz de cálculo');
  s += rect(70, 80, 440, 440, 'a-paper') + path('M70 80H510V520H70Z', 'a-line') + path('M70 118H510', 'a-hair');
  ['a-fill1', 'a-fill2', 'a-fill3'].forEach((c, i) => { s += circ(92 + i * 18, 99, 4.5, c); });
  const toks = ['a-fill1', 'a-fill2', 'a-ink', 'a-fill3', 'a-fill4', 'a-ink a-dim'];
  for (let i = 0; i < 17; i += 1) {
    const indent = [0, 1, 1, 2, 2, 2, 1, 1, 0, 0, 1, 2, 2, 1, 1, 0, 0][i];
    let x = 130 + indent * 24;
    s += label(104, 148 + i * 22, String(i + 1).padStart(2, '0'), 'a-label a-dim', 'end');
    const n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k += 1) { const w = 18 + r() * 62; s += rect(x, 142 + i * 22, w, 6, toks[Math.floor(r() * toks.length)]); x += w + 8; }
  }
  s += rect(330, 142 + 11 * 22 - 4, 2, 14, 'a-fill1 a-caret');
  // Syntax tree
  const T = [[720, 120], [630, 220], [810, 220], [580, 330], [680, 330], [770, 330], [860, 330], [540, 440], [620, 440]];
  const E = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [3, 7], [3, 8]];
  for (const [a, b] of E) s += path(`M${T[a][0]} ${T[a][1]}C${T[a][0]} ${(T[a][1] + T[b][1]) / 2} ${T[b][0]} ${(T[a][1] + T[b][1]) / 2} ${T[b][0]} ${T[b][1]}`, 'a-line');
  T.forEach(([x, y], i) => { s += rect(x - 26, y - 13, 52, 26, i === 0 ? 'a-fill1' : 'a-paper') + rect(x - 26, y - 13, 52, 26, 'a-line') + rect(x - 14, y - 2, 28, 4, i === 0 ? 'a-paper' : 'a-ink a-dim'); });
  // Compute block
  for (let i = 0; i < 8; i += 1) for (let j = 0; j < 8; j += 1) { const v = r(); s += rect(640 + j * 28, 500 + i * 16 - 0, 24, 12, 'a-fill2', ` fill-opacity="${f(0.1 + v * 0.8)}"`); }
  s += label(640, 488, 'CÁLCULO LOCAL', 'a-label') + label(540, 80 - 14, 'FIG. V.1 — EDITOR, ÁRBOL, MODELO', 'a-label');
  return `${s}</svg>`;
}

// VI · Sistema y vida digital: layers of a system, a compass and a record.
export function plateSystem() {
  let s = svgOpen(960, 640, 'system', 'Capas concéntricas, una brújula y un disco de vinilo');
  s += gridLines(960, 640, 40);
  // Record
  const rx = 700, ry = 380;
  s += circ(rx, ry, 200, 'a-fill6');
  for (let i = 0; i < 16; i += 1) s += circ(rx, ry, 190 - i * 8.5, 'a-groove');
  s += circ(rx, ry, 56, 'a-fill3') + circ(rx, ry, 5, 'a-paper');
  s += path(`M${rx - 90} ${ry - 178}A200 200 0 0 1 ${rx + 160} ${ry - 120}`, 'a-line a-st1 a-thick a-glint');
  // Compass
  const cx = 300, cy = 300;
  s += circ(cx, cy, 190, 'a-paper') + circ(cx, cy, 190, 'a-ring');
  let ticks = '';
  for (let i = 0; i < 72; i += 1) { const a = (i / 72) * Math.PI * 2, l = i % 6 === 0 ? 18 : 8; ticks += `M${f(cx + Math.cos(a) * (190 - l))} ${f(cy + Math.sin(a) * (190 - l))}L${f(cx + Math.cos(a) * 190)} ${f(cy + Math.sin(a) * 190)}`; }
  s += path(ticks, 'a-hair');
  s += circ(cx, cy, 120, 'a-ring a-dim') + circ(cx, cy, 60, 'a-ring a-dim');
  s += path(`M${cx} ${cy - 150}L${cx + 16} ${cy}L${cx} ${cy + 150}L${cx - 16} ${cy}Z`, 'a-line') + path(`M${cx} ${cy - 150}L${cx + 16} ${cy}L${cx - 16} ${cy}Z`, 'a-fill2') + circ(cx, cy, 5, 'a-paper');
  s += label(cx, cy - 198, 'N', 'a-num', 'middle');
  // Windows
  s += rect(520, 90, 220, 140, 'a-paper') + rect(520, 90, 220, 140, 'a-line') + path('M520 114H740', 'a-hair') + circ(536, 102, 3.5, 'a-fill2') + circ(548, 102, 3.5, 'a-fill3') + rect(540, 134, 120, 8, 'a-ink a-dim') + rect(540, 152, 160, 5, 'a-ink a-dim') + rect(540, 168, 90, 5, 'a-ink a-dim');
  s += rect(570, 130, 220, 140, 'a-paper2') + rect(570, 130, 220, 140, 'a-line') + path('M570 154H790', 'a-hair') + rect(590, 176, 80, 70, 'a-fill1 a-dim');
  s += label(90, 90, 'FIG. VI.1 — SISTEMA, RUMBO, SONIDO', 'a-label');
  return `${s}</svg>`;
}

// VII · Domótica: a floor plan with devices and a dial.
export function plateHome() {
  let s = svgOpen(960, 640, 'home', 'Plano de una vivienda con dispositivos, un termostato y un gráfico de energía');
  s += gridLines(960, 640, 40);
  // Walls
  s += path('M90 110H560V320H340V520H90Z M340 320V110 M200 320H340', 'a-line a-wall');
  s += path('M340 200A40 40 0 0 1 300 240', 'a-hair') + path('M200 320A34 34 0 0 0 166 354', 'a-hair') + path('M340 440A40 40 0 0 0 380 480', 'a-hair');
  // Devices with ripples
  const dev = [[180, 190, 'a-fill3'], [440, 190, 'a-fill2'], [240, 430, 'a-fill1'], [510, 270, 'a-fill4']];
  for (const [x, y, c] of dev) s += circ(x, y, 34, 'a-ring a-dim') + circ(x, y, 20, 'a-ring a-dim') + circ(x, y, 7, c);
  // Dial card
  s += rect(610, 90, 270, 270, 'a-paper') + rect(610, 90, 270, 270, 'a-line');
  s += path('M670 300A80 80 0 1 1 820 300', 'a-line a-thick a-dim');
  s += path('M670 300A80 80 0 0 1 745 220', 'a-line a-thick a-st3');
  let t = '';
  for (let i = 0; i <= 20; i += 1) { const a = Math.PI * (0.78 + (i / 20) * 1.44); t += `M${f(745 + Math.cos(a) * 92)} ${f(255 + Math.sin(a) * 92)}L${f(745 + Math.cos(a) * 100)} ${f(255 + Math.sin(a) * 100)}`; }
  s += path(t, 'a-hair') + label(745, 268, '21°', 'a-num a-numl', 'middle') + label(745, 292, 'TEMPERATURA', 'a-label', 'middle');
  // Energy chart
  s += path('M610 560H880', 'a-line');
  const pts = [0, 0.2, 0.15, 0.5, 0.8, 0.6, 0.3, 0.45, 0.25, 0.1];
  pts.forEach((v, i) => { s += rect(620 + i * 26, 560 - v * 130, 18, v * 130, i === 4 ? 'a-fill3' : 'a-fill3 a-dim'); });
  s += path('M400 520C480 520 520 440 580 440S700 470 800 400', 'a-line a-st2 a-dash') + circ(800, 400, 0, '');
  s += label(90, 90, 'FIG. VII.1 — PLANO, DISPOSITIVOS, ENERGÍA', 'a-label') + label(610, 540, 'CONSUMO · 24 H', 'a-label');
  return `${s}</svg>`;
}

// VIII · Aprendizaje: a lesson as a timeline.
export function plateLearn() {
  let s = svgOpen(960, 640, 'learn', 'Una lección en vídeo con un cabezal sobre una línea de tiempo de capítulos');
  s += gridLines(960, 640, 40);
  s += rect(120, 90, 480, 270, 'a-paper') + rect(120, 90, 480, 270, 'a-line');
  s += circ(360, 225, 54, 'a-fill1') + path('M345 195L345 255L395 225Z', 'a-paper');
  s += rect(150, 120, 140, 8, 'a-ink a-dim') + rect(150, 138, 80, 5, 'a-ink a-dim');
  // Timeline
  s += path('M120 440H840', 'a-line a-thick');
  const marks = [0, 0.12, 0.31, 0.44, 0.58, 0.73, 0.9, 1];
  marks.forEach((m, i) => { const x = 120 + m * 720; s += path(`M${f(x)} 428V452`, 'a-line') + label(x, 478, `0:${String(i * 7 + 4).padStart(2, '0')}`, 'a-label', 'middle'); });
  s += rect(120, 436, 300, 8, 'a-fill1');
  s += path('M420 400V500', 'a-line a-st2 a-thick') + path('M408 400H432L420 420Z', 'a-fill2');
  [0.2, 0.5, 0.81].forEach((m, i) => { const x = 120 + m * 720; s += path(`M${f(x)} 418L${f(x + 8)} 426L${f(x)} 434L${f(x - 8)} 426Z`, i === 1 ? 'a-fill3' : 'a-paper') + path(`M${f(x)} 418L${f(x + 8)} 426L${f(x)} 434L${f(x - 8)} 426Z`, 'a-line'); });
  // Steps
  ['1', '2', '3', '4'].forEach((n, i) => { const x = 660 + (i % 2) * 120, y = 110 + Math.floor(i / 2) * 120; s += rect(x, y, 100, 100, 'a-paper') + rect(x, y, 100, 100, 'a-line') + label(x + 16, y + 62, n, 'a-num a-numl') + rect(x + 16, y + 76, 52, 4, 'a-ink a-dim'); });
  s += label(120, 76, 'FIG. VIII.1 — LECCIÓN', 'a-label');
  return `${s}</svg>`;
}

export const familyPlates = {
  oficina: plateOffice, creatividad: plateCreative, ingenieria: plateEngineering, empresa: plateEnterprise,
  desarrollo: plateDev, sistema: plateSystem, domotica: plateHome, aprender: plateLearn,
};
