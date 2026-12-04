// Theme switch: light and dark follow the system until a choice is made, then the choice is kept.
const root = document.documentElement;
const resolved = () => root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const sync = (button) => button.setAttribute('aria-pressed', String(resolved() === 'dark'));
for (const button of document.querySelectorAll('[data-theme-toggle]')) {
  sync(button);
  button.addEventListener('click', () => {
    const next = resolved() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('nodalia-theme', next); } catch { /* private mode: the choice just isn't kept */ }
    sync(button);
  });
}

// Menus (language, navigation) close with Escape, on a click outside, and when a link is followed on the same page.
const menus = [...document.querySelectorAll('.menu, .lang')];
const closeMenus = (except = null) => { for (const menu of menus) if (menu !== except) menu.open = false; };
document.addEventListener('click', (event) => closeMenus(event.target.closest?.('.menu a, .lang a') ? null : event.target.closest?.('.menu, .lang')));
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const open = menus.find((menu) => menu.open);
  if (open) { open.open = false; open.querySelector('summary')?.focus(); }
});
