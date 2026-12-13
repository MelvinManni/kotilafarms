// Invisible column over each bar that takes hover, taps and keyboard focus; it names the bar for screen readers
import type { useChartHover } from "@/hooks/use-chart-hover";
import type { BarBox, BarLayout } from "@/components/kotila/charts/bar-chart-layout";
import { BAR_CHART_WIDTH } from "@/components/kotila/charts/bar-chart-layout";

type BarChartTargetsProps = {
  layout: BarLayout;
  height: number;
  describe: (bar: BarBox) => string;
  bind: ReturnType<typeof useChartHover>["bind"];
};

export function BarChartTargets({ layout, height, describe, bind }: BarChartTargetsProps) {
  const { bars, top, bottom } = layout;
  return (
    <svg viewBox={`0 0 ${BAR_CHART_WIDTH} ${height}`} className="absolute inset-0 size-full">
      {bars.map((bar) => (
        <g key={bar.index} role="img" tabIndex={0} aria-label={describe(bar)} className="group outline-none" {...bind(bar.index)}>
          <rect x={bar.x - 3} y={top} width={bar.width + 6} height={bottom - top} rx={3} strokeWidth={2} className="fill-transparent stroke-transparent group-focus-visible:stroke-foreground" />
        </g>
      ))}
    </svg>
  );
}
