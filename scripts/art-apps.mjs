// One original figure per product. They show what the tool is about (a page, a curve, a timeline…),
// they are not screenshots and they are not made with the apps; the pages say so in the caption.
import { f, f2, rng, poly, joukowski, gridLines, label } from './art-core.mjs';

const W = 640, H = 480;
const rect = (x, y, w, h, cls = '', extra = '') => `<rect class="${cls}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${extra}/>`;
const circ = (x, y, r, cls = '', extra = '') => `<circle class="${cls}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"${extra}/>`;
const path = (d, cls = '', extra = '') => `<path class="${cls}" d="${d}"${extra}/>`;
const lines = (x, y, w, n, seed, cls = 'a-ink a-dim', gap = 11, h = 3.5) => {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i += 1) s += rect(x, y + i * gap, i === n - 1 ? w * (0.3 + r() * 0.35) : w * (0.84 + r() * 0.16), h, cls);
  return s;
};
const frame = (inner, name, caption) => `<svg class="art-svg app-art app-art-${name}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${caption}" focusable="false">${gridLines(W, H, 40)}${inner}</svg>`;

const motifs = {
  letra: () => rect(150, 40, 340, 400, 'a-paper') + path('M150 40H490V440H150Z', 'a-line') + label(184, 140, 'A', 'a-num a-drop') + rect(240, 96, 200, 12, 'a-fill1') + rect(240, 118, 130, 5, 'a-ink a-dim') + lines(184, 160, 270, 5, 3, 'a-ink a-dim') + rect(184, 232, 4, 56, 'a-fill1') + lines(200, 238, 250, 4, 9, 'a-ink', 13) + lines(184, 304, 270, 9, 21) + path('M185 40V440M455 40V440', 'a-guide') + path('M110 40H150M110 440H150', 'a-hair') + path('M60 460L90 420L110 440', 'a-line a-st1'),
  celdas: () => {
    let s = rect(60, 80, 520, 340, 'a-paper') + rect(60, 80, 520, 30, 'a-wash3') + rect(60, 110, 40, 310, 'a-wash3');
    let d = '';
    for (let i = 1; i < 9; i += 1) d += `M${60 + i * 52} 80V420`;
    for (let j = 1; j < 11; j += 1) d += `M60 ${80 + j * 31}H580`;
    s += path(d, 'a-hair') + path('M60 80H580V420H60Z', 'a-line');
    s += rect(164, 141, 104, 31, 'a-wash1') + rect(164, 141, 104, 31, 'a-line a-st1', ' fill="none"');
    [0.4, 0.62, 0.5, 0.82, 0.7, 0.95].forEach((v, i) => { s += rect(330 + i * 38, 400 - v * 150, 26, v * 150, i === 5 ? 'a-fill3' : 'a-fill4 a-alpha'); });
    s += path('M342 312C380 280 420 300 460 250S540 200 560 170', 'a-line a-st2 a-thick') + rect(60, 40, 520, 26, 'a-paper') + path('M60 40H580V66H60Z', 'a-line') + label(72, 58, 'fx  =SUMA(C3:F3)', 'a-label');
    return s;
  },
  lamina: () => rect(190, 90, 360, 220, 'a-paper2') + path('M190 90H550V310H190Z', 'a-line') + rect(140, 130, 360, 220, 'a-paper') + path('M140 130H500V350H140Z', 'a-line') + rect(90, 170, 360, 220, 'a-paper') + path('M90 170H450V390H90Z', 'a-line') + circ(370, 290, 70, 'a-fill2') + circ(330, 290, 70, 'a-ring2') + rect(118, 206, 160, 14, 'a-ink') + rect(118, 232, 100, 6, 'a-ink a-dim') + rect(118, 360, 60, 4, 'a-fill2') + path('M480 410l60-40v80z', 'a-fill1') + label(560, 440, '1/3', 'a-label', 'end'),
  papel: () => rect(160, 40, 320, 410, 'a-paper') + path('M160 40H430L480 90V450H160Z', 'a-line') + path('M430 40V90H480', 'a-line') + lines(190, 130, 260, 7, 2) + rect(190, 108, 90, 8, 'a-fill1') + rect(190, 214, 200, 14, 'a-wash3') + lines(190, 242, 260, 5, 6) + path('M190 390c20-36 36-44 42-18s-12 34 8 18 34-44 48-30-4 30 16 18 30-22 44-14', 'a-line a-st1 a-thick') + path('M190 404H400', 'a-hair') + circ(440, 380, 32, 'a-ring2 a-st2', ' stroke="var(--p2)"') + label(440, 384, 'FIRMA', 'a-label a-p2', 'middle'),
  lienzo: () => {
    let s = rect(60, 60, 440, 340, 'a-paper2') + rect(60, 60, 440, 220, 'a-wash3') + circ(380, 150, 44, 'a-fill2') + path('M60 280L170 160L250 240L330 190L500 330V400H60Z', 'a-fill1 a-alpha') + path('M60 330L150 250L230 320L330 260L500 360V400H60Z', 'a-fill4') + path('M60 60H500V400H60Z', 'a-line');
    s += path('M120 100H320V220H120Z', 'a-ants') + [[120, 100], [220, 100], [320, 100], [120, 160], [320, 160], [120, 220], [220, 220], [320, 220]].map(([x, y]) => rect(x - 4, y - 4, 8, 8, 'a-anchor')).join('');
    s += rect(520, 60, 70, 70, 'a-paper') + rect(520, 140, 70, 70, 'a-paper') + rect(520, 220, 70, 70, 'a-paper') + path('M520 60H590V130H520ZM520 140H590V210H520ZM520 220H590V290H520Z', 'a-line') + circ(555, 95, 18, 'a-fill2') + rect(530, 160, 50, 30, 'a-fill1 a-alpha') + rect(530, 240, 50, 30, 'a-fill4');
    return s;
  },
  pluma: () => path('M80 380C100 120 260 60 320 220S520 400 560 120', 'a-line a-thick') + path('M80 380L100 120M560 120L520 400', 'a-hair') + [[100, 120], [520, 400]].map(([x, y]) => circ(x, y, 6, 'a-knob')).join('') + [[80, 380], [560, 120], [320, 220]].map(([x, y]) => rect(x - 7, y - 7, 14, 14, 'a-anchor')).join('') + path(`M320 70l16 38 40 4-30 28 10 40-36-22-36 22 10-40-30-28 40-4Z`, 'a-fill2') + path(`M320 70l16 38 40 4-30 28 10 40-36-22-36 22 10-40-30-28 40-4Z`, 'a-line') + circ(150, 330, 46, 'a-fill1 a-alpha') + circ(190, 330, 46, 'a-ring2'),
  luz: () => {
    let s = rect(60, 50, 360, 280, 'a-paper2') + rect(60, 50, 360, 160, 'a-wash3') + circ(300, 120, 34, 'a-fill3') + path('M60 210L140 140L210 200L290 130L420 230V330H60Z', 'a-fill6 a-alpha') + path('M60 260L120 220L200 270L300 210L420 290V330H60Z', 'a-fill4') + path('M60 50H420V330H60Z', 'a-line');
    s += path('M450 330C470 330 480 300 500 240S540 120 560 100 580 250 600 330', 'a-fill3 a-alpha') + path('M450 330C470 330 480 300 500 240S540 120 560 100 580 250 600 330', 'a-line') + path('M450 345H600', 'a-hair');
    [['Exposición', 0.64], ['Contraste', 0.4], ['Luces', 0.3], ['Sombras', 0.55]].forEach(([n, v], i) => { const y = 372 + i * 26; s += label(60, y + 4, n.toUpperCase(), 'a-label') + path(`M170 ${y}H420`, 'a-hair') + circ(170 + v * 250, y, 6, 'a-knob'); });
    return s;
  },
  toma: () => {
    let s = '';
    for (let i = 0; i < 5; i += 1) s += rect(60 + i * 106, 50, 96, 64, i === 2 ? 'a-fill2' : 'a-wash1') + path(`M${60 + i * 106} 50h96v64h-96Z`, 'a-line');
    const track = (y, clips, cls) => clips.map(([x, w]) => rect(x, y, w, 32, cls) + path(`M${x} ${y}h${w}v32h-${w}Z`, 'a-line')).join('');
    s += path('M60 150H580', 'a-hair') + track(170, [[60, 150], [220, 100], [330, 190]], 'a-fill1 a-alpha') + track(214, [[100, 220], [340, 130]], 'a-fill4 a-alpha') + track(258, [[60, 90], [170, 140], [330, 220]], 'a-fill3 a-alpha');
    s += rect(60, 320, 520, 60, 'a-paper');
    let w = '';
    for (let i = 0; i < 104; i += 1) { const h = 4 + Math.abs(Math.sin(i * 0.31) * 20) + Math.abs(Math.sin(i * 1.7) * 8); w += `M${62 + i * 5} ${350 - h}V${350 + h}`; }
    s += path(w, 'a-line a-st4', ' stroke-width="2"') + path('M280 140V400', 'a-line a-st2 a-thick') + path('M268 140h24l-12 18Z', 'a-fill2') + label(300, 428, '00:00:04:06', 'a-label');
    return s;
  },
  anima: () => {
    let s = '';
    const pts = [[90, 330], [170, 190], [250, 120], [330, 140], [410, 230], [490, 330]];
    pts.forEach(([x, y], i) => { s += circ(x, y, 34, i === 3 ? 'a-fill2' : 'a-fill1', ` opacity="${f2(0.16 + i * 0.13)}"`) + circ(x, y, 34, 'a-ring a-dim'); });
    s += path('M90 330C130 120 250 80 330 140S470 280 490 330', 'a-line a-dash') + path('M40 380H600', 'a-line') + path('M60 400H580', 'a-hair') + pts.map(([x], i) => path(`M${x} 390v20`, 'a-line')).join('') + label(60, 440, 'FOTOGRAMAS 1–6 · PIEL DE CEBOLLA', 'a-label');
    return s;
  },
  trama: () => rect(60, 60, 220, 360, 'a-paper') + path('M60 60H280V420H60Z', 'a-line') + rect(80, 80, 180, 90, 'a-fill1 a-alpha') + rect(80, 186, 84, 84, 'a-paper2') + rect(176, 186, 84, 84, 'a-paper2') + path('M80 186h84v84h-84ZM176 186h84v84h-84Z', 'a-line') + rect(80, 288, 180, 14, 'a-ink') + lines(80, 316, 180, 4, 5) + rect(80, 380, 180, 24, 'a-fill2') + rect(320, 80, 260, 160, 'a-paper') + path('M320 80H580V240H320Z', 'a-line') + circ(380, 160, 34, 'a-fill4') + rect(440, 130, 110, 12, 'a-ink') + rect(440, 154, 70, 6, 'a-ink a-dim') + ['a-fill1', 'a-fill2', 'a-fill3', 'a-fill4', 'a-fill5', 'a-fill6'].map((c, i) => rect(320 + i * 44, 280, 36, 36, c)).join('') + path('M420 360l0 52 14-14 12 24 8-4-12-24h20Z', 'a-ink'),
  pliego: () => rect(60, 70, 240, 340, 'a-paper') + rect(300, 70, 240, 340, 'a-paper2') + path('M60 70H540V410H60Z M300 70V410', 'a-line') + path('M90 100V380M180 100V380M270 100V380M330 100V380M420 100V380M510 100V380', 'a-guide') + rect(90, 100, 90, 14, 'a-fill1') + lines(90, 130, 90, 14, 4, 'a-ink a-dim', 10) + rect(190, 100, 80, 120, 'a-fill2 a-alpha') + lines(190, 240, 80, 9, 8, 'a-ink a-dim', 10) + rect(340, 100, 170, 100, 'a-fill3 a-alpha') + lines(340, 220, 80, 12, 12, 'a-ink a-dim', 10) + lines(430, 220, 80, 12, 15, 'a-ink a-dim', 10) + path('M274 360C300 380 300 380 330 360', 'a-line a-st1') + circ(274, 360, 4, 'a-fill1') + circ(330, 360, 4, 'a-fill1') + path('M60 440H540', 'a-hair'),
  pulso: () => {
    let s = rect(60, 60, 360, 240, 'a-paper') + path('M60 60H420V300H60Z', 'a-line') + path('M60 300C150 300 180 80 270 80S330 200 420 80', 'a-line a-st2 a-thick');
    [[60, 300], [270, 80], [420, 80]].forEach(([x, y]) => { s += path(`M${x} ${y - 9}L${x + 9} ${y}L${x} ${y + 9}L${x - 9} ${y}Z`, 'a-fill2'); });
    s += path('M150 300V60M270 300V60M360 300V60', 'a-hair');
    [[60, 340, 200, 'a-fill1'], [140, 372, 240, 'a-fill4'], [220, 404, 180, 'a-fill3'], [60, 436, 160, 'a-fill5']].forEach(([x, y, w, c]) => { s += rect(x, y, w, 20, `${c} a-alpha`) + path(`M${x} ${y}h${w}v20h-${w}Z`, 'a-line'); });
    s += circ(500, 180, 50, 'a-ring') + circ(500, 180, 8, 'a-fill2') + path('M500 180L540 140', 'a-line a-st2');
    return s;
  },
  forja: () => rect(80, 100, 360, 240, 'a-paper') + path('M80 100H440V340H80Z', 'a-line a-thick') + circ(180, 220, 40, 'a-line a-thick') + circ(340, 220, 24, 'a-line a-thick') + path('M60 220H460M180 80V360M340 80V360', 'a-center') + path('M80 70H440M80 62v16M440 62v16', 'a-line a-st2') + label(260, 58, '360', 'a-label a-dimtext', 'middle') + path('M480 100V340M472 100h16M472 340h16', 'a-line a-st2') + label(496, 226, '240', 'a-label a-dimtext') + label(180, 296, 'Ø 80', 'a-label a-dimtext', 'middle') + (() => { let h = ''; for (let i = 0; i < 14; i += 1) h += `M${100 + i * 24} 400l-40 40`; return path(h, 'a-hair a-st1') + path('M60 400H440V440H60Z', 'a-line'); })(),
  torno: () => {
    const iso = (x, y, z) => [320 + (x - y) * 0.866 * 52, 330 + (x + y) * 0.5 * 52 - z * 52];
    const box = (x0, y0, x1, y1, z1) => { const a = [iso(x0, y0, 0), iso(x1, y0, 0), iso(x1, y1, 0), iso(x0, y1, 0), iso(x0, y0, z1), iso(x1, y0, z1), iso(x1, y1, z1), iso(x0, y1, z1)]; return path(poly([a[4], a[5], a[6], a[7]], true), 'a-paper2') + path(poly([a[5], a[1], a[2], a[6]], true), 'a-fill1 a-alpha') + path(poly([a[7], a[6], a[2], a[3]], true), 'a-fill1 a-dim') + path(`${poly([a[4], a[5], a[6], a[7]], true)}${poly([a[5], a[1], a[2], a[6]], true)}${poly([a[7], a[6], a[2], a[3]], true)}`, 'a-line a-thick'); };
    let s = box(0, 0, 4, 2.4, 0.8) + box(0.5, 0.5, 1.6, 1.9, 2) + path('M60 420H580', 'a-hair');
    const hole = iso(3, 1.2, 0.8);
    s += `<ellipse class="a-ring" cx="${f(hole[0])}" cy="${f(hole[1])}" rx="26" ry="15"/>`;
    s += path(poly([iso(0, 0, 0), iso(0, 0, 2.6)]), 'a-center') + label(520, 70, 'Z', 'a-num') + path('M520 90V150M520 150L500 168M520 150L548 164', 'a-line a-st2');
    return s;
  },
  vortia: () => {
    const jk = joukowski({ streams: 17, alpha: 0.12, span: 2.6 });
    const S = 92, cx = 300, cy = 240;
    const P = ([x, y]) => [cx + x * S, cy - y * S];
    return `<clipPath id="vt-clip"><rect width="640" height="480"/></clipPath><g clip-path="url(#vt-clip)">${jk.lines.map((l, i) => path(poly(l.map(P)), i % 4 === 2 ? 'a-line a-st1 flow-drift' : 'a-hair flow-line', ` style="--d:${(i % 5) * 0.6}s"`)).join('')}</g>` + path(poly(jk.body.map(P), true), 'a-fill2') + path(poly(jk.body.map(P), true), 'a-line a-thick') + label(40, 456, 'U∞ →', 'a-label') + label(600, 456, 'Cp', 'a-label', 'end');
  },
  circuito: () => {
    let s = path('M80 120H180M180 120L200 100L220 140L240 100L260 140L280 100L300 120H380M380 120V200M380 200H460M460 200V300M460 300H380M380 300V380H80V120', 'a-line a-thick');
    s += path('M380 200v30M360 230h40M368 244h24M380 244v56', 'a-line a-thick') + path('M80 240H60M80 240H100', 'a-line') + circ(80, 120, 6, 'a-fill2') + circ(380, 120, 6, 'a-fill2') + circ(380, 380, 6, 'a-fill2');
    s += rect(60, 200, 40, 80, 'a-paper') + path('M60 200H100V280H60Z', 'a-line') + label(80, 246, 'V', 'a-num', 'middle');
    s += rect(430, 60, 160, 110, 'a-paper') + path('M430 60H590V170H430Z', 'a-line') + path('M430 115H590M510 60V170', 'a-hair') + path('M436 140C460 60 480 60 500 115S540 170 584 90', 'a-line a-st4 a-thick');
    s += label(120, 100, 'R1 4,7 k', 'a-label') + label(396, 224, 'C1 100 n', 'a-label') + label(430, 190, 'V(out)', 'a-label');
    return s;
  },
  abaco: () => {
    let s = path('M60 400H400M60 400V60', 'a-line') + path('M60 280H400', 'a-hair');
    let sine = '', cosine = '';
    for (let i = 0; i <= 120; i += 1) { const x = 60 + (i / 120) * 340; const a = (i / 120) * Math.PI * 4; sine += `${i ? 'L' : 'M'}${f(x)} ${f(280 - Math.sin(a) * 90)}`; cosine += `${i ? 'L' : 'M'}${f(x)} ${f(280 - Math.cos(a) * 90 * 0.6)}`; }
    s += path(sine, 'a-line a-st1 a-thick') + path(cosine, 'a-line a-st2') + `<g transform="rotate(-20 500 170)"><ellipse class="a-line" cx="500" cy="170" rx="100" ry="58"/></g>` + circ(500, 170, 5, 'a-fill3') + circ(536, 130, 8, 'a-fill1') + label(500, 270, 'r = a(1−e²)/(1+e·cos θ)', 'a-label', 'middle') + label(60, 440, '∫ sin x dx = −cos x + C', 'a-label');
    s += path('M440 330h-10v90h10M580 330h10v90h-10', 'a-line');
    ['1', '0', '0', '1'].forEach((n, i) => { s += label(468 + (i % 2) * 60, 366 + Math.floor(i / 2) * 40, n, 'a-num', 'middle'); });
    return s;
  },
  codigo: () => { const r = rng(9); let s = rect(60, 50, 520, 380, 'a-paper') + path('M60 50H580V430H60Z', 'a-line') + path('M60 82H580', 'a-hair') + path('M170 82V430', 'a-hair'); for (let i = 0; i < 6; i += 1) s += rect(76, 100 + i * 40, 80, 8, 'a-ink a-dim'); const tk = ['a-fill1', 'a-fill2', 'a-fill4', 'a-fill3', 'a-ink a-dim']; for (let i = 0; i < 14; i += 1) { let x = 192 + [0, 1, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 1, 0][i] * 22; s += label(184, 112 + i * 22, String(i + 1), 'a-label a-dim', 'end'); for (let k = 0; k < 3; k += 1) { const w = 20 + r() * 70; s += rect(x, 106 + i * 22, w, 7, tk[Math.floor(r() * tk.length)]); x += w + 8; } } return s + rect(420, 106 + 6 * 22 - 4, 2, 15, 'a-fill1 a-caret') + rect(60, 400, 520, 30, 'a-wash1') + label(72, 420, '● 0 errores  ·  main  ·  Rust', 'a-label'); },
  orbe: () => {
    const iso = (x, y, z) => [320 + (x - y) * 0.866 * 40, 150 + (x + y) * 0.5 * 40 - z * 40];
    let s = '';
    for (let i = 0; i < 6; i += 1) for (let j = 0; j < 6; j += 1) { const q = [iso(i, j, 0), iso(i + 1, j, 0), iso(i + 1, j + 1, 0), iso(i, j + 1, 0)]; s += path(poly(q, true), (i + j) % 2 ? 'a-paper2' : 'a-paper') + path(poly(q, true), 'a-hair'); }
    const cube = (x, y, z, c) => { const a = [iso(x, y, z), iso(x + 1, y, z), iso(x + 1, y + 1, z), iso(x, y + 1, z), iso(x, y, z + 1), iso(x + 1, y, z + 1), iso(x + 1, y + 1, z + 1), iso(x, y + 1, z + 1)]; return path(poly([a[4], a[5], a[6], a[7]], true), `${c}`) + path(poly([a[5], a[1], a[2], a[6]], true), `${c} a-dim`) + path(poly([a[7], a[6], a[2], a[3]], true), `${c} a-alpha`) + path(`${poly([a[4], a[5], a[6], a[7]], true)}${poly([a[5], a[1], a[2], a[6]], true)}${poly([a[7], a[6], a[2], a[3]], true)}`, 'a-line'); };
    s += cube(1, 1, 0, 'a-fill1') + cube(3, 2, 0, 'a-fill3') + cube(3, 2, 1, 'a-fill3') + cube(4, 4, 0, 'a-fill4') + cube(2, 4, 0, 'a-fill2');
    s += rect(60, 380, 140, 70, 'a-paper') + path('M60 380H200V450H60Z', 'a-line') + circ(86, 415, 9, 'a-fill2') + circ(130, 400, 9, 'a-fill1') + circ(174, 430, 9, 'a-fill4') + path('M95 413L121 402M139 403L165 427', 'a-hair');
    return s;
  },
  lumbre: () => { let s = rect(210, 150, 220, 180, 'a-paper') + path('M210 150H430V330H210Z', 'a-line a-thick') + rect(250, 190, 140, 100, 'a-fill2 a-alpha') + path('M250 190H390V290H250Z', 'a-line'); for (let i = 0; i < 8; i += 1) s += path(`M${230 + i * 25} 150v-30M${230 + i * 25} 330v30`, 'a-line') + path(`M210 ${170 + i * 20}h-30M430 ${170 + i * 20}h30`, 'a-line'); for (let i = 0; i < 6; i += 1) for (let j = 0; j < 4; j += 1) s += rect(262 + i * 20, 202 + j * 22, 14, 14, 'a-fill2', ` fill-opacity="${f2(0.2 + ((i * 3 + j * 5) % 7) / 9)}"`); s += circ(320, 240, 190, 'a-ring a-dim a-dash'); s += rect(60, 380, 260, 36, 'a-paper') + path('M60 380H320V416H60Z', 'a-line') + rect(72, 394, 150, 5, 'a-ink a-dim') + rect(320, 430, 260, 36, 'a-wash1') + rect(332, 444, 190, 5, 'a-ink a-dim'); return s; },
  agora: () => { let s = ''; [[60, 70, 300, 'a-paper', 0], [200, 160, 340, 'a-wash1', 1], [60, 250, 260, 'a-paper', 0], [250, 340, 330, 'a-fill4 a-alpha', 1]].forEach(([x, y, w, c], i) => { s += rect(x, y, w, 62, c) + path(`M${x} ${y}h${w}v62h-${w}Z`, 'a-line') + lines(x + 18, y + 18, w - 60, 3, i + 3, 'a-ink a-dim', 12) + circ(x + (i % 2 ? w - 22 : 22), y + 70, 4, 'a-fill2'); }); s += rect(440, 60, 140, 70, 'a-paper') + path('M440 60H580V130H440Z', 'a-line') + path('M490 100v-14a14 14 0 0 1 28 0v14', 'a-line a-thick') + rect(480, 100, 48, 28, 'a-ink'); return s; },
  hito: () => { let s = ''; const bars = [[60, 70, 200, 'a-fill6'], [160, 120, 240, 'a-fill6 a-alpha'], [260, 170, 150, 'a-fill1 a-alpha'], [330, 220, 200, 'a-fill1 a-alpha'], [60, 270, 120, 'a-fill6']]; s += path('M60 50V330M160 50V330M260 50V330M360 50V330M460 50V330M560 50V330', 'a-grid'); bars.forEach(([x, y, w, c]) => { s += rect(x, y, w, 26, c) + path(`M${x} ${y}h${w}v26h-${w}Z`, 'a-line'); }); s += path('M260 96V170M410 196V220', 'a-line a-st2 a-dash') + path('M560 160l16 16-16 16-16-16Z', 'a-fill3') + path('M560 192V330', 'a-hair a-dash') + circ(120, 400, 46, 'a-ring a-dim') + path('M120 354A46 46 0 1 1 78 420', 'a-line a-st1 a-thick') + label(120, 408, '75 %', 'a-label', 'middle'); return s; },
  buzon: () => { let s = ''; for (let i = 0; i < 5; i += 1) { const y = 60 + i * 74; s += rect(60, y, 380, 62, i === 1 ? 'a-wash1' : 'a-paper') + path(`M60 ${y}h380v62h-380Z`, 'a-line') + circ(88, y + 31, 14, ['a-fill1', 'a-fill2', 'a-fill3', 'a-fill4', 'a-fill5'][i]) + rect(116, y + 16, 140, 7, 'a-ink') + rect(116, y + 34, 250, 5, 'a-ink a-dim') + (i < 2 ? circ(414, y + 31, 4, 'a-fill2') : ''); } s += path('M480 80H580V200H480Z', 'a-line') + path('M480 80L530 140L580 80', 'a-line') + path('M480 200L520 150M580 200L540 150', 'a-hair') + path('M480 250H580M480 290H560M480 330H540', 'a-line a-dim'); return s; },
  vinilo: () => { let s = circ(280, 250, 190, 'a-paper2'); for (let i = 0; i < 18; i += 1) s += circ(280, 250, 180 - i * 8, 'a-groove'); s += circ(280, 250, 190, 'a-ring') + circ(280, 250, 60, 'a-fill1') + circ(280, 250, 6, 'a-paper') + path('M520 60C540 160 500 220 430 290', 'a-line a-thick') + circ(520, 60, 14, 'a-knob') + rect(412, 284, 36, 18, 'a-fill2', ' transform="rotate(-42 430 293)"') + path('M120 420H520', 'a-hair'); let w = ''; for (let i = 0; i < 52; i += 1) { const h = 4 + Math.abs(Math.sin(i * 0.5) * 16) + Math.abs(Math.sin(i * 1.9) * 6); w += `M${120 + i * 7.7} ${440 - h}V${440 + h}`; } return s + path(w, 'a-line a-st1', ' stroke-width="2"'); },
  brujula: () => { let s = circ(320, 240, 190, 'a-paper') + circ(320, 240, 190, 'a-ring') + circ(320, 240, 130, 'a-hair') + circ(320, 240, 70, 'a-hair'); let t = ''; for (let i = 0; i < 72; i += 1) { const a = (i / 72) * Math.PI * 2, l = i % 6 === 0 ? 20 : 8; t += `M${f(320 + Math.cos(a) * (190 - l))} ${f(240 + Math.sin(a) * (190 - l))}L${f(320 + Math.cos(a) * 190)} ${f(240 + Math.sin(a) * 190)}`; } s += path(t, 'a-hair') + path('M320 80L340 240L320 400L300 240Z', 'a-line') + path('M320 80L340 240L300 240Z', 'a-fill2') + circ(320, 240, 6, 'a-paper') + label(320, 62, 'N', 'a-num', 'middle'); s += rect(60, 40, 120, 26, 'a-paper') + path('M60 40H180V66H60Z', 'a-line') + rect(190, 40, 120, 26, 'a-paper2') + path('M190 40H310V66H190Z', 'a-line'); return s + path('M60 430C160 380 220 440 330 380S500 330 580 400', 'a-line a-st1 a-thick a-dash'); },
  nodalix: () => { let s = rect(40, 40, 560, 340, 'a-paper2') + path('M40 40H600V380H40Z', 'a-line') + path('M40 70H600', 'a-hair') + rect(60, 100, 300, 200, 'a-paper') + path('M60 100H360V300H60Z', 'a-line') + path('M60 126H360', 'a-hair') + circ(76, 113, 4, 'a-fill2') + circ(90, 113, 4, 'a-fill3') + lines(80, 146, 240, 8, 3) + rect(300, 160, 270, 180, 'a-paper') + path('M300 160H570V340H300Z', 'a-line') + path('M300 186H570', 'a-hair') + rect(320, 210, 100, 100, 'a-fill1 a-alpha'); s += rect(180, 400, 280, 56, 'a-paper') + path('M180 400H460V456H180Z', 'a-line'); ['a-fill1', 'a-fill2', 'a-fill3', 'a-fill4', 'a-fill5', 'a-fill6'].forEach((c, i) => { s += circ(210 + i * 44, 428, 14, c); }); [0, 1, 2].forEach((i) => { s += circ(300 + i * 22, 56, 4, i === 0 ? 'a-ink' : 'a-ink a-dim'); }); return s; },
  default: () => circ(320, 240, 150, 'a-ring') + circ(320, 240, 100, 'a-ring a-dim') + path('M60 240H580', 'a-hair'),
};

export function appFigure(id, portraits = []) {
  if (id === 'launcher') {
    const n = portraits.length;
    let s = circ(320, 240, 190, 'a-ring a-dim') + circ(320, 240, 120, 'a-ring a-dim') + circ(320, 240, 56, 'a-fill1') + path('M320 214v32M304 232l16 16 16-16', 'a-line', ' stroke="var(--art-paper)" stroke-width="3"');
    portraits.forEach((p, i) => { const ring = i < 8 ? 120 : 190, count = i < 8 ? 8 : n - 8, k = i < 8 ? i : i - 8, a = (k / count) * Math.PI * 2 - Math.PI / 2 + (i < 8 ? 0 : 0.2); const x = 320 + Math.cos(a) * ring, y = 240 + Math.sin(a) * ring; s += `<clipPath id="orbit-medal-${i}"><circle cx="${f(x)}" cy="${f(y)}" r="27"/></clipPath><circle class="a-medal-bg" cx="${f(x)}" cy="${f(y)}" r="27"/><image href="${p.href}" x="${f(x - 27)}" y="${f(y - 27)}" width="54" height="54" preserveAspectRatio="xMidYMid slice" clip-path="url(#orbit-medal-${i})" aria-hidden="true"/><circle class="a-ring a-medal" cx="${f(x)}" cy="${f(y)}" r="27"/>`; });
    return frame(s, id, 'Ilustración: los iconos de las aplicaciones de Nodalia alrededor de un instalador');
  }
  const body = (motifs[id] || motifs.default)();
  return frame(body, id, `Ilustración original relacionada con ${id}`);
}
