// Line chart geometry in viewBox units: both axes, every point's position and end labels pushed apart
import { axisTicks, linearScale, xTicks } from "@/components/kotila/charts/chart-axis";
import type { ChartTone } from "@/components/kotila/charts/chart-theme";

export type LineSeries = { id: string; label: string; points: { x: number; y: number }[]; dashed?: boolean; tone?: ChartTone };

// x, y are the data; px, py the position in the viewBox
export type PlotPoint = { index: number; series: number; point: number; x: number; y: number; px: number; py: number };
export type EndLabel = { series: number; text: string; x: number; y: number };

export type LineLayout = {
  left: number; right: number; top: number; bottom: number;
  xTicks: number[]; x: (value: number) => number; yTicks: number[]; y: (value: number) => number;
  lines: PlotPoint[][]; labels: EndLabel[]; empty: boolean;
};

export const LINE_CHART_WIDTH = 720;
const LEFT = 96;
// The space right of the plot holds the end labels
const RIGHT = 616;
const LABEL_GAP = 28;
const NEAR_X = 100;

// Labels close together move apart in the same top-to-bottom order, then back up if they ran off the bottom
export function spreadLabels(labels: EndLabel[], top: number, bottom: number, gap = LABEL_GAP): EndLabel[] {
  const placed = [...labels].sort((a, b) => a.y - b.y).map((label) => ({ ...label }));
  const near = (a: EndLabel, b: EndLabel) => Math.abs(a.x - b.x) < NEAR_X;
  placed.forEach((label, i) => {
    label.y = Math.max(label.y, top);
    for (const other of placed.slice(0, i)) if (near(label, other) && label.y - other.y < gap) label.y = other.y + gap;
  });
  for (let i = placed.length - 1; i >= 0; i--) {
    let limit = bottom;
    for (const other of placed.slice(i + 1)) if (near(placed[i]!, other)) limit = Math.min(limit, other.y - gap);
    placed[i]!.y = Math.min(placed[i]!.y, limit);
  }
  return placed;
}

export function lineLayout(series: LineSeries[], height: number, maxX?: number, maxY?: number): LineLayout {
  const top = 16;
  const bottom = height - 34;
  const all = series.flatMap((s) => s.points);
  const xMax = Math.max(1, maxX ?? 0, ...all.map((p) => p.x));
  const yLow = Math.min(0, ...all.map((p) => p.y));
  const yHigh = Math.max(maxY ?? 0, ...all.map((p) => p.y));
  // Only zeros: a zero baseline and no made-up scale above it (no "100%" over a Set with no deaths)
  const yTicks = yLow === 0 && yHigh === 0 ? [0] : axisTicks(yLow, yHigh, 4);
  const x = linearScale(xMax, LEFT, RIGHT);
  const y = linearScale(yTicks.at(-1)!, bottom, top, yTicks[0]);
  let index = 0;
  const lines = series.map((s, si) => s.points.map((p, pi): PlotPoint => ({ index: index++, series: si, point: pi, x: p.x, y: p.y, px: x(p.x), py: y(p.y) })));
  const ends = lines.flatMap((points, si) => {
    const last = points.at(-1);
    return last ? [{ series: si, text: series[si]!.label, x: last.px + 10, y: last.py }] : [];
  });
  return { left: LEFT, right: RIGHT, top, bottom, xTicks: xTicks(xMax), x, yTicks, y, lines, labels: spreadLabels(ends, top, bottom), empty: all.length === 0 };
}
