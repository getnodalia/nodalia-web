// The pages are rebuilt every half hour with the latest GitHub releases inside them. While a page
// is that fresh, the browser has nothing to ask GitHub, so a visitor on a shared network never
// spends the 60 anonymous API requests an hour GitHub allows per address. If the rebuild falls
// behind, the page asks GitHub as before.
export const FRESH_FOR = 3 * 60 * 60 * 1000;

export function builtRecently(doc = globalThis.document, now = Date.now()) {
  try {
    const built = Date.parse(doc?.querySelector?.('meta[name="nodalia-built-at"]')?.content);
    const age = now - built;
    return Number.isFinite(age) && age >= 0 && age < FRESH_FOR;
  } catch {
    return false;
  }
}
