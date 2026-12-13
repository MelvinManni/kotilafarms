"use client";
// Grouped bars in greys for up to three series over categories (weeks, months, Sets); hover, tap or focus a bar for its values
import { useChartHover } from "@/hooks/use-chart-hover";
import { BAR_CHART_WIDTH, barLayout, type BarBox, type BarSeries } from "@/components/kotila/charts/bar-chart-layout";
import { BarChartMarks } from "@/components/kotila/charts/bar-chart-marks";
import { BarChartTargets } from "@/components/kotila/charts/bar-chart-targets";
import { ChartEmpty } from "@/components/kotila/charts/chart-empty";
import { formatValue, type ChartFormat } from "@/components/kotila/charts/chart-format";
import { ChartLegend } from "@/components/kotila/charts/chart-legend";
import { seriesTone } from "@/components/kotila/charts/chart-theme";
import { ChartTooltip } from "@/components/kotila/charts/chart-tooltip";
import { ChartYGrid } from "@/components/kotila/charts/chart-y-grid";

type BarChartProps = {
  categories: string[];
  series: BarSeries[];
  format?: ChartFormat;
  ariaLabel: string;
  valueLabels?: boolean;
  height?: 200 | 260;
  legend?: boolean;
};

export function BarChart({ categories, series, format = "plain", ariaLabel, valueLabels = false, height = 200, legend = series.length > 1 }: BarChartProps) {
  const { active, bind } = useChartHover();
  const layout = barLayout(categories, series, height, valueLabels);
  const tones = series.map((s, i) => seriesTone(i, s.tone));
  const describe = (bar: BarBox) => `${series[bar.series]!.label}, ${categories[bar.category]}: ${formatValue(bar.value, format)}`;
  const shown = layout.bars.find((bar) => bar.index === active);
  return (
    <div className="flex flex-col gap-3">
      {legend ? <ChartLegend items={series.map((s, i) => ({ label: s.label, swatch: tones[i]! }))} /> : null}
      <div className="relative @container">
        {layout.empty ? (
          <ChartEmpty width={BAR_CHART_WIDTH} height={height} ariaLabel={ariaLabel} />
        ) : (
          <>
            <svg viewBox={`0 0 ${BAR_CHART_WIDTH} ${height}`} role="img" aria-label={ariaLabel} className="block h-auto w-full font-sans">
              <ChartYGrid ticks={layout.ticks} y={layout.y} left={layout.left} right={layout.right} format={format} />
              <BarChartMarks layout={layout} tones={tones} active={active} valueLabels={valueLabels} format={format} />
            </svg>
            <BarChartTargets layout={layout} height={height} describe={describe} bind={bind} />
            {shown ? (
              <ChartTooltip
                x={((shown.x + shown.width / 2) / BAR_CHART_WIDTH) * 100}
                y={(shown.top / height) * 100}
                title={categories[shown.category]!}
                lines={series.map((s, i) => ({ label: s.label, value: formatValue(s.values[shown.category] ?? null, format), strong: series.length > 1 && i === shown.series }))}
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
