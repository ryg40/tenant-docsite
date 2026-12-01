// The order of the sites: on the home page and in the header. Both read it from here.

/** Parse SITE_ORDER at request time: registry names separated by commas. Empty or unset gives an empty list. */
function configuredOrder(): string[] {
  const raw = process.env.SITE_ORDER;
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** The sites in the order of SITE_ORDER, then the rest by registry name. Empty SITE_ORDER sorts by registry name. Returns a new array. */
export function orderSites<T extends {name: string}>(rows: readonly T[]): T[] {
  const first = configuredOrder();
  const rank = (name: string) => {
    const i = first.indexOf(name);
    return i < 0 ? first.length : i;
  };
  return [...rows].sort((a, b) => rank(a.name) - rank(b.name) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}
