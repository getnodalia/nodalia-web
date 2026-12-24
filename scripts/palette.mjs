// One colour per page. Every page takes the hue of its app or family and builds its whole palette from it:
// the page, a lighter step for bands, the sheets, the text and the accent. Nothing on a page has a second hue.
//   node scripts/palette.mjs     rewrites assets/css/05-hues.css; `npm test` fails when it is out of date.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const linear = (l, c, h) => {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const [L, M, S] = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map((v) => v ** 3);
  return [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
};
// The most colourful version of (l, c, h) that a screen can show, as hex.
export const oklch = (l, c, h) => {
  let chroma = c;
  let rgb = linear(l, chroma, h);
  while (chroma > 0 && rgb.some((v) => v < -0.0005 || v > 1.0005)) { chroma -= 0.002; rgb = linear(l, chroma, h); }
  return `#${rgb.map((v) => { const x = Math.min(1, Math.max(0, v)); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0'); }).join('')}`.toUpperCase();
};

// name: [hue, lightness of the day page, chroma of the day page]
export const hues = {
  aqua: [203, 0.85, 0.1],
  azure: [252, 0.77, 0.12], blue: [235, 0.8, 0.12], indigo: [272, 0.75, 0.12], periwinkle: [285, 0.77, 0.12], violet: [294, 0.76, 0.13], lilac: [306, 0.79, 0.12],
  fuchsia: [340, 0.79, 0.14], magenta: [358, 0.79, 0.13], plum: [350, 0.78, 0.11], rose: [12, 0.79, 0.13], scarlet: [27, 0.76, 0.145],
  terracotta: [42, 0.77, 0.12], copper: [54, 0.79, 0.125], bronze: [65, 0.76, 0.085], orange: [58, 0.8, 0.15], amber: [78, 0.85, 0.16], saffron: [84, 0.85, 0.165], gold: [94, 0.87, 0.16],
  lime: [124, 0.86, 0.17], leaf: [140, 0.83, 0.15], green: [150, 0.83, 0.14], emerald: [156, 0.81, 0.13], jade: [172, 0.82, 0.12], teal: [190, 0.81, 0.11],
  slate: [255, 0.82, 0.035],
};
export const DEFAULT_HUE = 'aqua';

export const palette = (name) => {
  const [h, l, c] = hues[name] ?? hues[DEFAULT_HUE];
  const quiet = Math.min(1, c / 0.1);  // slate stays grey all the way through
  return {
    light: {
      bg: oklch(l, c, h), 'bg-2': oklch(Math.min(0.93, l + 0.055), c * 0.62, h), surface: oklch(0.97, 0.018 * quiet, h), 'surface-2': oklch(0.935, 0.035 * quiet, h),
      text: oklch(0.24, 0.035 * quiet, h), muted: oklch(0.32, 0.05 * quiet, h), signal: oklch(0.36, 0.14 * quiet, h), wash: oklch(l - 0.07, c * 1.05, h),
    },
    dark: {
      bg: oklch(0.27, 0.085 * quiet, h), 'bg-2': oklch(0.325, 0.095 * quiet, h), surface: oklch(0.375, 0.09 * quiet, h), 'surface-2': oklch(0.42, 0.09 * quiet, h),
      text: oklch(0.92, 0.025 * quiet, h), muted: oklch(0.86, 0.045 * quiet, h), signal: oklch(0.86, 0.13 * quiet, h), wash: oklch(0.35, 0.11 * quiet, h),
    },
  };
};

export const hueCss = () => {
  const names = Object.keys(hues);
  const vars = (name) => { const { light, dark } = palette(name); return Object.keys(light).map((key) => `--${key}-l:${light[key]};--${key}-d:${dark[key]}`).join(';'); };
  const roles = Object.keys(palette(DEFAULT_HUE).light);
  const pick = (theme) => roles.map((key) => `--${key}:var(--${key}-${theme})`).join(';');
  return `/* Written by scripts/palette.mjs. Do not edit: change the hues there and run it again. */
:root,.accent-${DEFAULT_HUE}{${vars(DEFAULT_HUE)}}
${names.filter((name) => name !== DEFAULT_HUE).map((name) => `.accent-${name}{${vars(name)}}`).join('\n')}
/* The hue resolves on the page and on any element that carries its own. */
:root,[class*="accent-"]{${pick('l')}}
:root[data-theme=dark],:root[data-theme=dark] [class*="accent-"]{${pick('d')}}
@media (prefers-color-scheme:dark){:root:not([data-theme]),:root:not([data-theme]) [class*="accent-"]{${pick('d')}}}
`;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'css', '05-hues.css'), hueCss());
  console.log('assets/css/05-hues.css');
}
