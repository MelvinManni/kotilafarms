"use client";
// Lines in greys over a numeric x (day of age, week): ink first, end labels, and a tooltip on hover, tap or focus
import { useChartHover } from "@/hooks/use-chart-hover";
import { ChartEmpty } from "@/components/kotila/charts/chart-empty";
import { formatValue, type ChartFormat } from "@/components/kotila/charts/chart-format";
import { ChartLegend } from "@/components/kotila/charts/chart-legend";
import { lineDashed, seriesTone, swatchFor } from "@/components/kotila/charts/chart-theme";
import { ChartTooltip } from "@/components/kotila/charts/chart-tooltip";
import { ChartYGrid } from "@/components/kotila/charts/chart-y-grid";
import { LINE_CHART_WIDTH, lineLayout, type LineSeries, type PlotPoint } from "@/components/kotila/charts/line-chart-layout";
import { LineChartMarks } from "@/components/kotila/charts/line-chart-marks";
import { LineChartTargets } from "@/components/kotila/charts/line-chart-targets";

type LineChartProps = {
  series: LineSeries[];
  // A short noun for x, e.g. "Day": the first tick reads "Day 0", a tooltip "Day 12"
  xLabel: string;
  yFormat: ChartFormat;
  ariaLabel: string;
  maxX?: number;
  maxY?: number;
  height?: 200 | 260;
  legend?: boolean;
};

export function LineChart({ series, xLabel, yFormat, ariaLabel, maxX, maxY, height = 260, legend = series.length > 1 }: LineChartProps) {
  const { active, bind } = useChartHover();
  const layout = lineLayout(series, height, maxX, maxY);
  const tones = series.map((s, i) => seriesTone(i, s.tone));
  const dashed = series.map((s, i) => lineDashed(i, s.dashed));
  const title = (x: number) => `${xLabel} ${formatValue(x, "plain")}`;
  const describe = (p: PlotPoint) => `${series[p.series]!.label}, ${title(p.x)}: ${formatValue(p.y, yFormat)}`;
  const shown = layout.lines.flat().find((p) => p.index === active);
  return (
    <div className="flex flex-col gap-3">
      {legend ? <ChartLegend shape="line" items={series.map((s, i) => ({ label: s.label, swatch: swatchFor(tones[i]!, dashed[i]) }))} /> : null}
      <div className="relative @container">
        {layout.empty ? (
          <ChartEmpty width={LINE_CHART_WIDTH} height={height} ariaLabel={ariaLabel} />
        ) : (
          <>
            <svg viewBox={`0 0 ${LINE_CHART_WIDTH} ${height}`} role="img" aria-label={ariaLabel} className="block h-auto w-full font-sans">
              <ChartYGrid ticks={layout.yTicks} y={layout.y} left={layout.left} right={layout.right} format={yFormat} />
              <LineChartMarks layout={layout} tones={tones} dashed={dashed} active={active} xLabel={xLabel} />
            </svg>
            <LineChartTargets layout={layout} height={height} describe={describe} bind={bind} />
            {shown ? (
              <ChartTooltip
                x={(shown.px / LINE_CHART_WIDTH) * 100}
                y={(shown.py / height) * 100}
                title={title(shown.x)}
                lines={layout.lines.flatMap((points, s) => {
                  const same = points.find((p) => p.x === shown.x);
                  return same ? [{ label: series[s]!.label, value: formatValue(same.y, yFormat), strong: series.length > 1 && s === shown.series }] : [];
                })}
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
