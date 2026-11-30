// Share one bill evenly in whole naira; the first shares carry any naira left over
export function splitAmount(amount: number, parts: number): number[] {
  if (parts < 1 || amount < 0) return [];
  const base = Math.floor(amount / parts);
  const extra = amount - base * parts;
  return Array.from({ length: parts }, (_, i) => base + (i < extra ? 1 : 0));
}
