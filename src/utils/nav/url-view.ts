// The view a section opens on from ?view=, and a query string with one param changed

// An unknown or missing view opens the section's first view
export function pickView<V extends string>(views: readonly V[], raw: string | null | undefined, fallback: V): V {
  return raw && (views as readonly string[]).includes(raw) ? (raw as V) : fallback;
}

// Sets or removes (null) params and keeps the rest: "?set=4" + { view: "owed" } → "?set=4&view=owed"
export function searchWith(search: string, changes: Record<string, string | null>): string {
  const params = new URLSearchParams(search);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) params.delete(key);
    else params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}
