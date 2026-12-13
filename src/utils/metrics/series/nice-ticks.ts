// Chart axis ticks: a round step (1, 2, 2.5 or 5 x a power of ten) that comfortably covers the highest value
const STEPS = [1, 2, 2.5, 5, 10];

// Floating-point noise from multiplying a decimal step never shows up in a tick label
function clean(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

export function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const rawStep = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const step = (STEPS.find((candidate) => candidate >= normalized) ?? 10) * magnitude;
  return Array.from({ length: count + 1 }, (_, i) => clean(i * step));
}

export function niceMax(max: number, count = 4): number {
  return niceTicks(max, count).at(-1)!;
}
