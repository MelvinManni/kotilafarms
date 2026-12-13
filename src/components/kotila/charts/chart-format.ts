// Chart labels: full values for tooltips and bar labels, short ones for axis ticks
import { count, MINUS } from "@/utils/format/count";
import { decimal } from "@/utils/format/decimal";
import { naira } from "@/utils/format/naira";
import { pct } from "@/utils/format/percent";

export type ChartFormat = "naira" | "plain" | "percent";

// Decimal places a tick step needs, at most two: 0.25 → 2, 2.5 → 1, 5 → 0
function placesFor(step: number): number {
  const text = String(Math.round(Math.abs(step) * 100) / 100);
  return Math.min(2, text.split(".")[1]?.length ?? 0);
}

function trimmed(n: number): string {
  return String(Math.round(n * 100) / 100);
}

// ₦2.5M, ₦750K, ₦900: an axis tick never needs every naira
export function shortNaira(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? MINUS : "";
  if (abs >= 1_000_000) return `${sign}₦${trimmed(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}₦${trimmed(abs / 1_000)}K`;
  return naira(n);
}

// Bar value labels: ₦3.6M, ₦569K, ₦6,440, short enough to sit over a bar
export function labelNaira(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? MINUS : "";
  if (abs >= 1_000_000) return `${sign}₦${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 100_000) return `${sign}₦${Math.round(abs / 1_000)}K`;
  return naira(n);
}

export function formatLabel(value: number | null, format: ChartFormat): string {
  return format === "naira" && value !== null ? labelNaira(value) : formatValue(value, format);
}

// Unknown is "—", never 0
export function formatValue(value: number | null | undefined, format: ChartFormat): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (format === "naira") return naira(value);
  if (format === "percent") return pct(value, 1);
  return Number.isInteger(value) ? count(value) : decimal(value, 2);
}

export function formatTick(value: number, format: ChartFormat, step: number): string {
  if (format === "naira") return shortNaira(value);
  if (format === "percent") return pct(value, placesFor(step * 100));
  return placesFor(step) === 0 ? count(value) : decimal(value, placesFor(step));
}
