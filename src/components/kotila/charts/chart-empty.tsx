// Same frame as the chart with a quiet "No data yet" in place of an empty grid
import { AXIS_TEXT } from "@/components/kotila/charts/chart-theme";

export function ChartEmpty({ width, height, ariaLabel }: { width: number; height: number; ariaLabel: string }) {
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${ariaLabel}. No data yet.`} className="block h-auto w-full font-sans">
      <text x={width / 2} y={height / 2} dy="0.35em" textAnchor="middle" className={AXIS_TEXT}>
        No data yet
      </text>
    </svg>
  );
}
