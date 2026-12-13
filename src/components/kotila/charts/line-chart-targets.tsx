// Invisible circle over each point for hover, taps and focus; one tab stop, arrow keys move between points
import { useRef, useState, type KeyboardEvent } from "react";
import type { useChartHover } from "@/hooks/use-chart-hover";
import { stepPoint } from "@/components/kotila/charts/line-chart-keys";
import { LINE_CHART_WIDTH, type LineLayout, type PlotPoint } from "@/components/kotila/charts/line-chart-layout";

type LineChartTargetsProps = {
  layout: LineLayout;
  height: number;
  describe: (point: PlotPoint) => string;
  bind: ReturnType<typeof useChartHover>["bind"];
};

const HIT_RADIUS = 18;

export function LineChartTargets({ layout, height, describe, bind }: LineChartTargetsProps) {
  const [stop, setStop] = useState(0);
  const refs = useRef<(SVGCircleElement | null)[]>([]);
  const points = layout.lines.flat();
  const tabStop = Math.min(stop, points.length - 1);
  const move = (event: KeyboardEvent, from: PlotPoint) => {
    const next = stepPoint(layout.lines, from, event.key);
    if (!next) return;
    event.preventDefault();
    setStop(next.index);
    refs.current[next.index]?.focus();
  };
  return (
    <svg viewBox={`0 0 ${LINE_CHART_WIDTH} ${height}`} className="absolute inset-0 size-full">
      {points.map((point) => {
        const handlers = bind(point.index);
        return (
          <circle
            key={point.index}
            ref={(el) => {
              refs.current[point.index] = el;
            }}
            cx={point.px}
            cy={point.py}
            r={HIT_RADIUS}
            role="img"
            tabIndex={point.index === tabStop ? 0 : -1}
            aria-label={describe(point)}
            strokeWidth={2}
            className="fill-transparent stroke-transparent outline-none focus-visible:stroke-foreground"
            {...handlers}
            onFocus={() => {
              setStop(point.index);
              handlers.onFocus();
            }}
            onKeyDown={(event) => {
              handlers.onKeyDown(event);
              move(event, point);
            }}
          />
        );
      })}
    </svg>
  );
}
