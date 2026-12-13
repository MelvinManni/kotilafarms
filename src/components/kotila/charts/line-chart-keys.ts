// Arrow keys between line chart points: left and right along a line, up and down to the nearest point on the next line
import type { PlotPoint } from "@/components/kotila/charts/line-chart-layout";

function nearestOn(points: PlotPoint[], x: number): PlotPoint | undefined {
  return points.reduce<PlotPoint | undefined>((best, p) => (best === undefined || Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best), undefined);
}

function otherLine(lines: PlotPoint[][], from: PlotPoint, direction: 1 | -1): PlotPoint | null {
  for (let s = from.series + direction; s >= 0 && s < lines.length; s += direction) {
    const found = nearestOn(lines[s]!, from.x);
    if (found) return found;
  }
  return null;
}

export function stepPoint(lines: PlotPoint[][], from: PlotPoint, key: string): PlotPoint | null {
  const line = lines[from.series] ?? [];
  if (key === "ArrowRight") return line[from.point + 1] ?? null;
  if (key === "ArrowLeft") return line[from.point - 1] ?? null;
  if (key === "Home") return line[0] ?? null;
  if (key === "End") return line.at(-1) ?? null;
  if (key === "ArrowDown") return otherLine(lines, from, 1);
  if (key === "ArrowUp") return otherLine(lines, from, -1);
  return null;
}
