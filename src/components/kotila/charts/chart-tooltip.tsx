// Dark tooltip over a chart mark, placed in percent of the chart box and kept inside it; the mark's aria-label carries the same text
import type { CSSProperties } from "react";
import { cn } from "@/utils/cn";

export type TooltipLine = { label: string; value: string; strong?: boolean };

// x and y are percent of the chart box, which must be a size container (`@container`)
type ChartTooltipProps = { x: number; y: number; title: string; lines: TooltipLine[] };

export function ChartTooltip({ x, y, title, lines }: ChartTooltipProps) {
  const place = y < 50 ? "mt-3" : "-mt-2 -translate-y-full";
  return (
    <div
      aria-hidden
      className={cn(
        // Centred on the mark, then clamped so the box never runs past either side of the chart
        "pointer-events-none absolute top-(--tip-y) left-0 z-10 w-max max-w-64 translate-x-[clamp(0px,calc(var(--tip-x)*1cqw_-_50%),calc(100cqw_-_100%))] rounded-sm bg-overlay-ink px-2 py-1.5 font-reading text-caption font-medium text-white",
        place,
      )}
      style={{ "--tip-x": x, "--tip-y": `${y}%` } as CSSProperties}
    >
      <p className="m-0 text-white/70">{title}</p>
      <ul className="m-0 list-none p-0">
        {lines.map((line, i) => (
          <li key={`${line.label}-${i}`} className={cn("flex gap-3", line.strong && "font-bold")}>
            <span>{line.label}</span>
            <span className="ml-auto tabular-nums">{line.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
