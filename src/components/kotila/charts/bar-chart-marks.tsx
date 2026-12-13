// The drawn part of a bar chart: a soft column behind the shown bar, the bars, value labels and category labels
import type { BarLayout } from "@/components/kotila/charts/bar-chart-layout";
import { formatLabel, type ChartFormat } from "@/components/kotila/charts/chart-format";
import { AXIS_TEXT, CHART_TEXT, HIDE_BELOW_WIDE, HIDE_NARROW, TONE_FILL, type ChartTone } from "@/components/kotila/charts/chart-theme";
import { cn } from "@/utils/cn";

type BarChartMarksProps = { layout: BarLayout; tones: ChartTone[]; active: number | null; valueLabels: boolean; format: ChartFormat };

export function BarChartMarks({ layout, tones, active, valueLabels, format }: BarChartMarksProps) {
  const { bars, labels, top, bottom } = layout;
  return (
    <g>
      {bars.map((bar) =>
        bar.index === active ? <rect key={`hl-${bar.index}`} x={bar.x - 3} y={top} width={bar.width + 6} height={bottom - top} rx={3} className="fill-surface-hover" /> : null,
      )}
      {bars.map((bar) =>
        bar.height > 0 ? <rect key={`bar-${bar.index}`} x={bar.x} y={bar.top} width={bar.width} height={bar.height} rx={2} className={TONE_FILL[tones[bar.series]!]} /> : null,
      )}
      {valueLabels && layout.labelsFit
        ? bars.map((bar) => {
            const below = bar.value !== null && bar.value < 0;
            return (
              <text key={`val-${bar.index}`} x={bar.x + bar.width / 2} y={below ? bar.top + bar.height + 6 : bar.top - 6} dy={below ? "0.8em" : undefined} textAnchor="middle" fontWeight={500} className={cn("fill-foreground", CHART_TEXT, HIDE_BELOW_WIDE)}>
                {formatLabel(bar.value, format)}
              </text>
            );
          })
        : null}
      {labels.map((label, i) =>
        label.hide === "always" ? null : (
          <text key={`cat-${i}`} x={label.x} y={bottom + 10} dy="0.8em" textAnchor="middle" className={cn(AXIS_TEXT, label.hide === "narrow" && HIDE_NARROW)}>
            {label.text}
          </text>
        ),
      )}
    </g>
  );
}
