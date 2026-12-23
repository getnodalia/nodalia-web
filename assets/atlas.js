// Nodalia web: navigation, search, and the few interactions the pages offer.
// Everything here enhances markup that already works without JavaScript; nothing hides content it cannot show again.
const doc = document;
const root = doc.documentElement;
const $ = (selector, scope = doc) => scope.querySelector(selector);
const $$ = (selector, scope = doc) => [...scope.querySelectorAll(selector)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.dataset.atlas = '';
window.__nodaliaMotion = true;

// One colour on screen at a time: the page takes the hue of the section in the middle of the window.
const body = doc.body;
const home = [...body.classList].find((name) => name.startsWith('accent-'));
const zones = $$('main [data-hue]');
let hue = home;
let borrowed = '';  // the hue of a family someone is pointing at in the hero
const paint = () => {
  const next = borrowed || hue;
  if (!next || body.classList.contains(next)) return;
  body.classList.remove(...[...body.classList].filter((name) => name.startsWith('accent-')));
  body.classList.add(next);
  const colour = getComputedStyle(body).getPropertyValue('--bg').trim();
  $$('meta[name="theme-color"]').forEach((meta) => { meta.content = colour; });
};
let ticking = false;
const onScroll = () => {
  ticking = false;
  const middle = innerHeight * 0.5;
  const zone = zones.find((element) => { const { top, bottom } = element.getBoundingClientRect(); return top <= middle && bottom > middle; });
  if (zone) hue = `accent-${zone.dataset.hue}`;
  paint();
};
if (zones.length) {
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  onScroll();
}

// The group photo: heads near the pointer look up, and pointing at a family makes its members step forward.
const hero = $('.hero');
if (hero) {
  const crowd = $$('.crowd li', hero);
  const stage = $('.hero-crowd', hero);
  if (!reduce && matchMedia('(hover: hover)').matches) {
    let frame = 0;
    const lift = (x, y) => {
      frame = 0;
      const reach = stage.clientWidth * 0.17;
      for (const li of crowd) {
        const box = li.getBoundingClientRect();
        const near = x === null ? 0 : Math.max(0, 1 - Math.hypot(x - (box.left + box.width / 2), y - (box.top + box.height / 2)) / reach);
        li.style.setProperty('--lift', (near * 6).toFixed(1));
      }
    };
    stage.addEventListener('pointermove', (event) => { if (!frame) frame = requestAnimationFrame(() => lift(event.clientX, event.clientY)); });
    stage.addEventListener('pointerleave', () => { cancelAnimationFrame(frame); lift(null); });
  }
  $$('a[data-family]', hero).forEach((link) => {
    const call = () => {
      const members = crowd.filter((li) => li.dataset.f === link.dataset.family);
      if (members.length) hero.dataset.calling = '';
      crowd.forEach((li) => li.classList.toggle('is-called', members.includes(li)));
      borrowed = `accent-${link.dataset.familyHue}`;
      paint();
    };
    const dismiss = () => { delete hero.dataset.calling; borrowed = ''; paint(); };
    link.addEventListener('pointerenter', (event) => { if (event.pointerType !== 'touch') call(); });
    link.addEventListener('pointerleave', dismiss);
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) call(); });
    link.addEventListener('blur', dismiss);
  });
}

// A family stands up from behind its line the first time it comes on screen.
const troupes = $$('.troupe');
if (!reduce && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting) {
      seen.unobserve(target);
      target.classList.add('is-in');
      setTimeout(() => target.classList.add('is-settled'), 1400);
    }
  }, { threshold: 0.12 });
  troupes.forEach((troupe) => { [...troupe.children].forEach((li, i) => li.style.setProperty('--n', i)); seen.observe(troupe); });
} else {
  root.classList.remove('js');
}

// What do you need: the person who answers steps up beside the list.
const needs = $$('.need-list a');
if (needs.length) {
  const people = $$('.need-stage figure');
  const answer = (link) => {
    needs.forEach((other) => other.classList.toggle('is-on', other === link));
    people.forEach((figure) => figure.classList.toggle('is-on', figure.dataset.need === link.dataset.need));
  };
  needs.forEach((link) => ['pointerenter', 'focus'].forEach((name) => link.addEventListener(name, () => answer(link))));
  answer(needs[0]);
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
  const list = () => {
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
    list();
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
      list();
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
