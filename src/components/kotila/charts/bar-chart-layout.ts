// Bar chart geometry in viewBox units: value ticks, one box per bar and which category labels show
import { axisTicks, bandScale, linearScale } from "@/components/kotila/charts/chart-axis";
import type { ChartTone } from "@/components/kotila/charts/chart-theme";

export type BarSeries = { id: string; label: string; values: (number | null)[]; tone?: ChartTone };

export type BarBox = { index: number; series: number; category: number; value: number | null; x: number; width: number; top: number; height: number };

// "narrow" labels hide on small charts, "always" labels never show (every other one past 8 categories)
export type CategoryLabel = { text: string; x: number; hide: "never" | "narrow" | "always" };

export type BarLayout = {
  left: number; right: number; top: number; bottom: number; zero: number;
  ticks: number[]; y: (value: number) => number; bars: BarBox[]; labels: CategoryLabel[]; empty: boolean;
  // Value labels only draw on bars this wide or wider, so they don't run into each other
  labelsFit: boolean;
};

export const BAR_CHART_WIDTH = 720;
const LEFT = 96;
const RIGHT = 712;
const MAX_BAR = 56;
const MIN_BAR = 2;
const GAP = 3;
const LABEL_ROOM = 40;

function labelHide(index: number, total: number): CategoryLabel["hide"] {
  if (index % 2 === 0) return "never";
  if (total > 8) return "always";
  return total > 4 ? "narrow" : "never";
}

export function barLayout(categories: string[], series: BarSeries[], height: number, valueLabels: boolean): BarLayout {
  const top = valueLabels ? 44 : 16;
  const bottom = height - 34;
  const known = series.flatMap((s) => s.values.slice(0, categories.length)).filter((v): v is number => v !== null && Number.isFinite(v));
  // Zeros are real figures; only no categories or nothing known is "No data yet"
  const empty = categories.length === 0 || known.length === 0;
  // Only zeros: a zero baseline and no made-up scale above it
  const ticks = known.some((v) => v !== 0) ? axisTicks(Math.min(0, ...known), Math.max(0, ...known), 4) : [0];
  const y = linearScale(ticks.at(-1)!, bottom, top, ticks[0]);
  const zero = y(0);
  const band = bandScale(categories.length, LEFT, RIGHT, 0.3);
  const count = Math.max(1, series.length);
  const width = Math.min(MAX_BAR, (band.width - GAP * (count - 1)) / count);
  const group = width * count + GAP * (count - 1);
  // Category by category, so focus moves left to right
  const bars = categories.flatMap((_, c) =>
    series.map((s, si): BarBox => {
      const value = s.values[c] ?? null;
      // A real value never vanishes; 0 and unknown draw nothing
      const size = value === null || value === 0 ? 0 : Math.max(MIN_BAR, Math.abs(y(value) - zero));
      return { index: c * count + si, series: si, category: c, value, x: band.at(c) + (band.width - group) / 2 + si * (width + GAP), width, top: value !== null && value < 0 ? zero : zero - size, height: size };
    }),
  );
  const labels = categories.map((text, c) => ({ text, x: band.at(c) + band.width / 2, hide: labelHide(c, categories.length) }));
  return { left: LEFT, right: RIGHT, top, bottom, zero, ticks, y, bars, labels, empty, labelsFit: width >= LABEL_ROOM };
}
