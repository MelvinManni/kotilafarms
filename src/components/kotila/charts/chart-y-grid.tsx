// Horizontal grid lines with their value on the left; the zero line is the darker baseline
import { formatTick, type ChartFormat } from "@/components/kotila/charts/chart-format";
import { AXIS_TEXT } from "@/components/kotila/charts/chart-theme";

type ChartYGridProps = { ticks: number[]; y: (value: number) => number; left: number; right: number; format: ChartFormat };

export function ChartYGrid({ ticks, y, left, right, format }: ChartYGridProps) {
  const step = (ticks[1] ?? 1) - (ticks[0] ?? 0);
  return (
    <g>
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={left} x2={right} y1={y(tick)} y2={y(tick)} strokeWidth={1} className={tick === 0 ? "stroke-border-strong" : "stroke-border"} />
          <text x={left - 10} y={y(tick)} dy="0.35em" textAnchor="end" className={AXIS_TEXT}>
            {formatTick(tick, format, step)}
          </text>
        </g>
      ))}
    </g>
  );
}
