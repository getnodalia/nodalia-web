# Nodalia web: design system ("Atlas")

The getnodalia.com direction. It is the web's own language, not NDL pasted onto a page: NDL lives in the apps; the site is an
editorial atlas of the workshop, printed on the colours of the Nodalia mark: aqua by day, deep indigo by night. Both themes are designed, never inverted.
Tokens live in `assets/css/00-tokens.css`; pages never use raw values.

## Principles

1. **Editorial, not SaaS.** Serif display type, hairline rules, numbered figures and captions. No cards-on-gradient, no glows, no stock mockups.
2. **Honest imagery.** Every picture is either a real screenshot (self-hosted, `assets/screens/<app>/`) or a procedural plate captioned as an illustration ("Ilustración", "Visualización conceptual"). Nothing simulates a running app.
3. **Honest state.** Each app shows its real status (`early`, `active`, `soon`) and the version read from GitHub Releases. No invented metrics, testimonials or benchmarks. Community numbers come from data (licence counts, repositories).
4. **Complete without JavaScript or motion.** Mega menu, search and drawer fall back to `/aplicaciones/`; reveal animations exist only when JS runs and `prefers-reduced-motion` is not set. No scroll hijacking.
5. **Apps keep their identity.** The logo, the app icons (portraits of historical figures) and each app's accent stay untouched. The site's own accent ("signal": violet by day, aqua by night) coexists with them through `[class*="accent-"]`.

## Colour

| Role | Day | Night |
|---|---|---|
| `--bg` / `--bg-2` / `--surface` | #A3E3E6 / #C4EEF0 / #F4F8FB | #17133B / #201A4D / #2A2360 |
| `--deep` (footer) | #100C2B | #100C2B |
| `--ink` / `--text` / `--muted` | #0B0D13 / #1D2733 / #2E3A48 | #F4F5F9 / #D0D1E6 / #B9BAD6 |
| `--signal` (text, rules) | #3A22B5 | #8ADBE0 |
| Figure pigments `--p1…p6` | deep, calm | luminous |

Colour is flat and covers whole sections: no gradients, no tinted greys, and no cream or paper white as a page. White is only for
sheets (cards, plates, tables) laid on the colour. Each theme has one hue: bands are a lighter step
of the page, never a second colour, and the other colour of the mark appears only as the accent (links, rules, figures).
`.is-dark` puts one section of a day page on the night palette: Nodalix OS and the footer.
On the home page the band colour marks a change of subject; it does not alternate on every section. Changing `--bg` also means
changing the `theme-color` metas in `scripts/build.mjs`; `npm test` checks that they match and that text keeps 4.5:1.

Theme follows the system, can be switched in the header and is stored in `localStorage`; the boot script sets it before paint.

## Typography (self-hosted, SIL OFL, Latin subset)

- **Fraunces** (variable, optical size): display and headings.
- **Inter** (variable): interface and body text.
- **IBM Plex Mono** 400/500: labels, figure captions, versions, status.
Licences: `assets/fonts/OFL-*.txt`. Non-Latin locales use system fallbacks.

## Layout

Max width 1360px, gutters `clamp(20px,4vw,56px)`, 64px bar. Radii are deliberately small (2/4/8). Rules and numerals (I–VIII, 01–07) organise content instead of boxes.

## Information architecture

- Eight families, each with its own page and distinct composition on the home: Oficina, Creatividad, Ingeniería, Empresa, Desarrollo e inteligencia, Sistema y vida digital, Domótica, Aprendizaje (`scripts/site-data.mjs`, `families`).
- `/aplicaciones/` catalogue with filters (family, system, availability); `/estado/` status table; global search (Ctrl/⌘+K) over names, categories, functions and competitor-category keywords (`intents`), never using other brands as ours.
- Product pages share one architecture (hero, flow, features, spec, downloads, install via Launcher, gallery, FAQ, source links) with three art variants (`pv-a/b/c`) chosen by family.

## Art library

Procedural SVG in `scripts/art-*.mjs`: `art-core` (primitives, theme-aware), `art-families` (one plate per family), `art-hero` (hero and story plates: potential flow around an aerofoil, Bézier, morphing shapes), `art-apps` (per-app figures). Plates carry `a-*` classes so both themes recolour them from tokens.

## Motion

CSS, WAAPI and IntersectionObserver in `assets/atlas.js`: reveal on scroll, sticky "story" steps, theme comparator, need picker, search palette, mega menu. All honour `prefers-reduced-motion` and leave content visible.

## Accessibility

WCAG 2.2 AA target: visible focus rings, 44px touch targets in navigation, skip link, `dialog` for search and drawer, 4.5:1 text contrast in both themes, RTL via logical properties (Arabic, Hebrew). Verified at 320, 390, 768, 1024, 1440, 1920 and 2560px.

## Adding an app

Add its entry to `data/apps.json`, its id to a family in `scripts/site-data.mjs`, screenshots under `assets/screens/<id>/`, and run `npm test`. Strings are Spanish templates; `i18n/<code>.json` hold the other 29 locales and `npm test` fails if one is missing (`scripts/i18n-tool.mjs` helps batch translation).
