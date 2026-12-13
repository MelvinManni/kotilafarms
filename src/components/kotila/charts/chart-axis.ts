// Chart scales: a value to a position on a straight axis, a category to its slot on a band axis
import { niceTicks } from "@/utils/metrics/series/nice-ticks";

export type BandScale = { at: (index: number) => number; width: number; step: number };

// Maps domainMin..domainMax onto rangeStart..rangeEnd (the range may run backwards, as y does)
export function linearScale(domainMax: number, rangeStart: number, rangeEnd: number, domainMin = 0): (value: number) => number {
  const span = domainMax - domainMin || 1;
  return (value) => rangeStart + ((value - domainMin) / span) * (rangeEnd - rangeStart);
}

// Splits the range into equal slots; padding is the share of each slot left empty, split on both sides
export function bandScale(count: number, rangeStart: number, rangeEnd: number, padding: number): BandScale {
  if (count <= 0) return { at: () => rangeStart, width: 0, step: 0 };
  const step = (rangeEnd - rangeStart) / count;
  const width = step * (1 - Math.min(Math.max(padding, 0), 1));
  return { at: (index) => rangeStart + index * step + (step - width) / 2, width, step };
}

// Round ticks that cover min..max and always include 0, for axes that may dip below zero
export function axisTicks(min: number, max: number, count = 4): number[] {
  const low = Math.min(0, min);
  const high = Math.max(0, max);
  if (low === 0) return niceTicks(high, count);
  const step = niceTicks(high - low, count)[1]!;
  const first = Math.floor(low / step);
  const last = Math.ceil(high / step);
  return Array.from({ length: last - first + 1 }, (_, i) => Math.round((first + i) * step * 1e6) / 1e6);
}

// Ticks for a numeric x axis (whole days or weeks) that stop at the last value instead of running past it
export function xTicks(max: number, count = 6): number[] {
  if (max <= 0) return [0];
  // Never a fraction of a day
  const step = Math.max(1, niceTicks(max, count)[1]!);
  return Array.from({ length: Math.floor(max / step + 1e-9) + 1 }, (_, i) => Math.round(i * step * 1e6) / 1e6);
}
