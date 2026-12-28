# Nodalia web: design system ("The cast")

The getnodalia.com direction. Every Nodalia app wears the portrait of someone who opened the way in its craft: Cervantes
for the word processor, Eiffel for drafting, Turing for the code editor. The site puts that cast on stage: large black and
white cut-outs with a white paper edge, on one flat colour, next to poster-size type. It is the web's own language; NDL
lives in the apps.

## Principles

1. **One hue on screen.** A page takes the hue of its app or family and builds everything from it. Two hues never meet in
   the same view; a section that changes hue changes the whole page as it arrives.
2. **The faces are the imagery.** No illustrations, stock pictures or decorative shapes. The other pictures are real
   screenshots in `assets/screens/<app>/`.
3. **Flat and solid.** No gradients, shadows, glows or outlines around cards. Black is the only second material: the
   counter the cast stands behind, buttons and 4px rules.
4. **Honest state.** Each app shows its real status and the version read from GitHub Releases. No invented numbers,
   testimonials or promises.
5. **Complete without JavaScript or motion.** Menu, search and drawer fall back to `/aplicaciones/`.
6. **Plain writing.** Headings stand alone, with no small label above them. No arrows on buttons, no em dashes and no
   middle dots between items: `punctuate` in `scripts/i18n.mjs` writes lists from the data with commas in every language.

## Colour

`scripts/palette.mjs` holds one line per hue (hue angle, lightness, chroma, in OKLCH) and derives the page, a lighter band,
the sheets, the text and the accent for day and night. It writes `assets/css/05-hues.css`; never edit that file by hand.

- `.accent-<hue>` on `<body>` or on a section sets the palette; `data-hue` on a section makes the page follow it on scroll.
- By day the page is the saturated colour with near-black ink. By night it is the same hue, deep, with white ink.
- `--counter` (#0B0D13) is the black of the counter and the footer in both themes.
- `npm test` checks 4.5:1 for every text role on every background of every hue, that `05-hues.css` is up to date and that
  `theme-color` matches each page.

The theme follows the system, can be switched in the header and is stored in `localStorage`; the boot script sets it before
paint.

## Typography (self-hosted, SIL OFL)

- **Nodalia Arco ExtraBold** for display type. The build sizes headlines from the 1.250 advances without distorting the letterforms.
- **Nodalia Arco** Regular for reading and SemiBold for navigation. Arco Mono Medium sets code. Regional system families supply the remaining scripts.

`fit(text)` in `scripts/type-metrics.mjs` measures the text at build time and returns the size and width that fill its
`.fit-box` on a desktop and, in two lines, on a phone. It works without JavaScript and in every language.

## Layout

Radii 8, 12 and 20. Home: the title, the group photo behind
the counter with a button per family, then the reasons, the families, Nodalix OS, community and contact. Product page: a
poster (name across the page, portrait over it), how it works, features, data sheet, downloads and screenshots.

`rows` in `scripts/cast.mjs` is the group photo, back row first; `scale` evens out the size of the heads. The front figure
of each pair is drawn later so nobody hides a neighbour's face.

## Motion

Only what answers the person: pointing at a family makes its members step forward and lends the page its hue; the cast
rises once when the page opens. `prefers-reduced-motion` turns both off. No reveal on scroll.

## Accessibility

WCAG 2.2 AA target: visible focus, 44px touch targets in navigation, skip link, `dialog` for search and drawer, RTL through
logical properties. `npm run test:layout` checks sideways scroll, titles and menus from 320 to 1920px in Spanish, Arabic
and German.

## Adding an app

1. Its entry in `data/apps.json` (with `accent`, a hue of `palette.mjs`) and its id in a family of `scripts/site-data.mjs`.
2. Its figure: a cut-out of the portrait of the person its icon draws, greyscale, with a white edge, as `assets/figures/<id>-320.webp` and
   `<id>-760.webp`; then its row in `scripts/cast.mjs` (`cast`, and a place in `rows`).
3. Screenshots in `assets/screens/<id>/`.
4. `npm test`. It fails when a figure, a hue or a translation in `i18n/<code>.json` is missing.
