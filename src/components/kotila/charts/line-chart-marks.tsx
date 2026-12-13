// The drawn part of a line chart: x labels, the lines (ink on top), dots when sparse, the shown point and end labels
import { formatValue } from "@/components/kotila/charts/chart-format";
import { AXIS_TEXT, CHART_TEXT, TONE_FILL, TONE_STROKE, type ChartTone } from "@/components/kotila/charts/chart-theme";
import type { LineLayout } from "@/components/kotila/charts/line-chart-layout";
import { cn } from "@/utils/cn";

type LineChartMarksProps = { layout: LineLayout; tones: ChartTone[]; dashed: boolean[]; active: number | null; xLabel: string };

// Past this many points a line gets no dots, only its end
const DOTS_UP_TO = 16;

export function LineChartMarks({ layout, tones, dashed, active, xLabel }: LineChartMarksProps) {
  const { lines, labels, top, bottom, x } = layout;
  const shown = lines.flat().find((p) => p.index === active);
  // Drawn last so the first series (ink) sits on top
  const order = lines.map((_, i) => i).reverse();
  return (
    <g>
      {layout.xTicks.map((tick, i) => (
        <text key={tick} x={x(tick)} y={bottom + 10} dy="0.8em" textAnchor="middle" className={AXIS_TEXT}>
          {i === 0 ? `${xLabel} ${formatValue(tick, "plain")}` : formatValue(tick, "plain")}
        </text>
      ))}
      {shown ? <line x1={shown.px} x2={shown.px} y1={top} y2={bottom} strokeWidth={1} strokeDasharray="3 4" className="stroke-border-strong" /> : null}
      {order.map((s) => {
        const points = lines[s]!;
        const last = points.at(-1);
        return (
          <g key={s}>
            {points.length > 1 ? (
              <polyline points={points.map((p) => `${p.px},${p.py}`).join(" ")} fill="none" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dashed[s] ? "7 6" : undefined} className={TONE_STROKE[tones[s]!]} />
            ) : null}
            {points.length <= DOTS_UP_TO
              ? points.slice(0, -1).map((p) => <circle key={p.index} cx={p.px} cy={p.py} r={3.5} strokeWidth={2} className={cn("fill-background", TONE_STROKE[tones[s]!])} />)
              : null}
            {last ? <circle cx={last.px} cy={last.py} r={4.5} className={TONE_FILL[tones[s]!]} /> : null}
          </g>
        );
      })}
      {shown ? <circle cx={shown.px} cy={shown.py} r={6.5} strokeWidth={3} className={cn("fill-background", TONE_STROKE[tones[shown.series]!])} /> : null}
      {labels.map((label) => (
        <text key={label.series} x={label.x} y={label.y} dy="0.35em" fontWeight={500} className={cn("fill-foreground", CHART_TEXT)}>
          {label.text}
        </text>
      ))}
    </g>
  );
}
