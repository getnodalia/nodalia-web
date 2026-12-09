# Nodalia web: design system ("Atlas")

The getnodalia.com direction. It is the web's own language, not NDL pasted onto a page: NDL lives in the apps; the site is an
editorial atlas of the workshop. Paper by day, a night observatory after dark. Both themes are designed, never inverted.
Tokens live in `assets/css/00-tokens.css`; pages never use raw values.

## Principles

1. **Editorial, not SaaS.** Serif display type, hairline rules, numbered figures and captions. No cards-on-gradient, no glows, no stock mockups.
2. **Honest imagery.** Every picture is either a real screenshot (self-hosted, `assets/screens/<app>/`) or a procedural plate captioned as an illustration ("Ilustración", "Visualización conceptual"). Nothing simulates a running app.
3. **Honest state.** Each app shows its real status (`early`, `active`, `soon`) and the version read from GitHub Releases. No invented metrics, testimonials or benchmarks. Community numbers come from data (licence counts, repositories).
4. **Complete without JavaScript or motion.** Mega menu, search and drawer fall back to `/aplicaciones/`; reveal animations exist only when JS runs and `prefers-reduced-motion` is not set. No scroll hijacking.
5. **Apps keep their identity.** The logo, the app icons (portraits of historical figures) and each app's accent stay untouched. The site's own accent ("signal", Nodalia teal) coexists with them through `[class*="accent-"]`.

## Colour

| Role | Day | Night |
|---|---|---|
| `--bg` / `--bg-2` / `--surface` | #F2EEE4 / #EAE5D8 / #FBF9F3 | #0B0C0F / #101216 / #14171C |
| `--ink` / `--text` / `--muted` | #16140F / #3A372E / #58554A | #EDE9DE / #BAB6A9 / #9C998B |
| `--signal` (text, rules) | #0A6A73 | #6EDBE4 |
| Figure pigments `--p1…p6` | deep, calm | luminous |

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
