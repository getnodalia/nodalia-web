// Nodalia web: navigation, search, and the few interactions the pages offer.
// Everything here enhances markup that already works without JavaScript; nothing hides content it cannot show again.
const doc = document;
const root = doc.documentElement;
const $ = (selector, scope = doc) => scope.querySelector(selector);
const $$ = (selector, scope = doc) => [...scope.querySelectorAll(selector)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.dataset.atlas = '';
window.__nodaliaMotion = true;

// Scroll progress and the bar's state.
const bar = $('[data-topbar]');
const progress = $('.scroll-progress');
let ticking = false;
const onScroll = () => {
  ticking = false;
  const max = root.scrollHeight - innerHeight;
  if (progress) progress.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : '0');
  if (bar) bar.dataset.scrolled = scrollY > 8 ? 'true' : 'false';
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

// Reveal on entry.
if (!reduce && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('is-in'); seen.unobserve(entry.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('[data-reveal]').forEach((element) => seen.observe(element));
} else {
  root.classList.remove('js');
}

// Mega menu: opens on click, closes on Escape, on an outside click and when focus leaves it.
const trigger = $('[data-mega-trigger]');
const mega = $('#mega');
if (trigger && mega) {
  const close = (focus = false) => { mega.hidden = true; trigger.setAttribute('aria-expanded', 'false'); if (focus) trigger.focus(); };
  const open = () => { mega.hidden = false; trigger.setAttribute('aria-expanded', 'true'); };
  trigger.addEventListener('click', (event) => { event.preventDefault(); mega.hidden ? open() : close(); });
  doc.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !mega.hidden) close(true); });
  doc.addEventListener('click', (event) => { if (!mega.hidden && !mega.contains(event.target) && !trigger.contains(event.target)) close(); });
  mega.addEventListener('focusout', (event) => { if (!mega.hidden && event.relatedTarget && !mega.contains(event.relatedTarget) && event.relatedTarget !== trigger) close(); });
}
$$('details.lang').forEach((lang) => {
  doc.addEventListener('click', (event) => { if (lang.open && !lang.contains(event.target)) lang.open = false; });
  doc.addEventListener('keydown', (event) => { if (event.key === 'Escape') lang.open = false; });
});

// Small-screen menu.
const drawer = $('#drawer');
if (drawer && typeof drawer.showModal === 'function') {
  $$('[data-menu-open]').forEach((button) => button.addEventListener('click', (event) => { event.preventDefault(); drawer.showModal(); }));
  $$('[data-menu-close]').forEach((button) => button.addEventListener('click', () => drawer.close()));
  $$('a', drawer).forEach((link) => link.addEventListener('click', () => drawer.close()));
  matchMedia('(min-width: 1025px)').addEventListener('change', (query) => { if (query.matches && drawer.open) drawer.close(); });
}

// Search palette: a plain list of entries rendered by the page, filtered here.
const search = $('#search');
if (search && typeof search.showModal === 'function') {
  const input = $('#search-q', search);
  const hits = $('.search-hits', search);
  const none = $('.search-empty', search);
  const hint = $('.search-hint', search);
  const fold = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const entries = $$('.search-source li', search).map((li) => {
    const link = $('a', li);
    return { link, kind: li.dataset.k, name: fold($('b', link).textContent), text: fold(`${li.dataset.w} ${link.textContent}`), html: link.cloneNode(true) };
  });
  let results = [];
  let current = -1;
  const score = (entry, terms) => {
    let total = 0;
    for (const term of terms) {
      if (entry.name === term) total += 12;
      else if (entry.name.startsWith(term)) total += 9;
      else if (entry.name.includes(term)) total += 6;
      else if (entry.text.includes(term)) total += 2;
      else return 0;
    }
    return total + (entry.kind === 'app' ? 1 : 0);
  };
  const paint = () => {
    hits.replaceChildren(...results.map((entry, i) => {
      const li = doc.createElement('li');
      li.setAttribute('role', 'option');
      li.id = `hit-${i}`;
      li.setAttribute('aria-selected', String(i === current));
      const link = entry.html.cloneNode(true);
      link.tabIndex = -1;
      li.append(link);
      return li;
    }));
    input.setAttribute('aria-activedescendant', current >= 0 ? `hit-${current}` : '');
  };
  const run = () => {
    const terms = fold(input.value).split(/\s+/).filter(Boolean);
    results = terms.length ? entries.map((entry) => [score(entry, terms), entry]).filter(([value]) => value > 0).sort((a, b) => b[0] - a[0]).slice(0, 8).map(([, entry]) => entry)
      : entries.filter((entry) => entry.kind === 'family').slice(0, 8);
    current = results.length && terms.length ? 0 : -1;
    none.hidden = results.length > 0;
    hint.hidden = terms.length > 0;
    paint();
  };
  const openSearch = () => { if (!search.open) { search.showModal(); input.value = ''; run(); } input.focus(); };
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', 'search-hits');
  hits.id = 'search-hits';
  input.addEventListener('input', run);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!results.length) return;
      current = (current + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
      paint();
      $(`#hit-${current}`, hits)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' && results[current]) {
      event.preventDefault();
      location.href = results[current].link.href;
    }
  });
  $$('[data-search-open]').forEach((button) => button.addEventListener('click', (event) => { event.preventDefault(); if (drawer?.open) drawer.close(); openSearch(); }));
  $$('[data-search-close]', search).forEach((button) => button.addEventListener('click', () => search.close()));
  search.addEventListener('click', (event) => { if (event.target === search) search.close(); });
  doc.addEventListener('keydown', (event) => {
    const typing = /^(input|textarea|select)$/i.test(event.target.tagName) || event.target.isContentEditable;
    if ((event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey)) { event.preventDefault(); openSearch(); }
    else if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey) { event.preventDefault(); openSearch(); }
  });
}

// The story: one figure that becomes the next as each step reaches the middle of the screen.
const story = $('[data-story]');
if (story) {
  const shapes = JSON.parse(story.dataset.shapes);
  const path = $('.story-path', story);
  const svg = $('.story-svg', story);
  const steps = $$('.story-step', story);
  const closed = (i) => i !== 1 && i !== 3;
  const toPath = (points, close) => `M${points.map(([x, y]) => `${x} ${y}`).join('L')}${close ? 'Z' : ''}`;
  let shown = 0;
  let frame = 0;
  const set = (points, close) => path.setAttribute('d', toPath(points, close));
  const go = (to) => {
    if (to === shown) return;
    const from = shapes[shown];
    const target = shapes[to];
    const previous = shown;
    shown = to;
    svg.dataset.active = String(to);
    steps.forEach((step, i) => step.classList.toggle('is-active', i === to));
    cancelAnimationFrame(frame);
    if (reduce) { set(target, closed(to)); return; }
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 820);
      const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      set(from.map(([x, y], i) => [(x + (target[i][0] - x) * k).toFixed(1), (y + (target[i][1] - y) * k).toFixed(1)]), t === 1 ? closed(to) : closed(previous) && closed(to));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };
  steps[0]?.classList.add('is-active');
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) go(steps.indexOf(entry.target));
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    steps.forEach((step) => watch.observe(step));
  }
}

// Light/dark comparison of real screenshots.
$$('[data-compare]').forEach((box) => {
  const tabs = $$('.compare-tab', box);
  const frames = $$('.compare-frame', box);
  tabs.forEach((tab) => tab.addEventListener('click', () => {
    tabs.forEach((other) => other.setAttribute('aria-selected', String(other === tab)));
    frames.forEach((frame) => { frame.hidden = frame.dataset.app !== tab.dataset.app; });
  }));
  tabs.forEach((tab, i) => tab.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const next = tabs[(i + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    next.click();
  }));
  frames.forEach((frame) => $('.cmp-range', frame)?.addEventListener('input', (event) => frame.style.setProperty('--pos', `${event.target.value}%`)));
});

// Catalogue filters.
const filters = $('[data-filters]');
if (filters) {
  const cards = $$('.cat-card');
  const count = $('[data-count]');
  const empty = $('.cat-none');
  const fold = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const apply = () => {
    const data = new FormData(filters);
    const terms = fold(String(data.get('q') || '')).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const card of cards) {
      const haystack = fold(card.dataset.w);
      const ok = terms.every((term) => haystack.includes(term))
        && (!data.get('f') || card.dataset.f === data.get('f'))
        && (!data.get('s') || card.dataset.s === data.get('s'))
        && (!data.get('os') || card.dataset.os.split(' ').includes(data.get('os')));
      card.hidden = !ok;
      if (ok) shown += 1;
    }
    if (count) count.textContent = String(shown);
    if (empty) empty.hidden = shown > 0;
  };
  filters.addEventListener('input', apply);
  filters.addEventListener('change', apply);
  filters.addEventListener('reset', () => setTimeout(apply));
  const wanted = new URLSearchParams(location.search).get('q');
  if (wanted) { filters.elements.q.value = wanted; apply(); }
}
