// Two payloads say the same thing, whatever order the keys are in and whatever version they were based on
const canonical = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== "object") return value;
  const obj = value as Record<string, unknown>;
  return Object.fromEntries(Object.keys(obj).sort().map((k) => [k, canonical(obj[k])]));
};

// How an entry travels, not what it says
const TRAVEL = new Set(["baseVersion", "amends", "follows"]);

const content = (value: unknown): unknown =>
  value && typeof value === "object" && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).filter(([k]) => !TRAVEL.has(k))) : value;

export const samePayload = (a: unknown, b: unknown): boolean => JSON.stringify(canonical(content(a))) === JSON.stringify(canonical(content(b)));
