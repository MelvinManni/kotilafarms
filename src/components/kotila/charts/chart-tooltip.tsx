// Dark tooltip over a chart mark, placed in percent of the chart box; the mark's aria-label carries the same text
import type { CSSProperties } from "react";
import { cn } from "@/utils/cn";

export type TooltipLine = { label: string; value: string; strong?: boolean };

type ChartTooltipProps = { x: number; y: number; title: string; lines: TooltipLine[] };

export function ChartTooltip({ x, y, title, lines }: ChartTooltipProps) {
  const align = x < 18 ? "-translate-x-3" : x > 82 ? "-translate-x-[calc(100%-0.75rem)]" : "-translate-x-1/2";
  const place = y < 50 ? "mt-3" : "-mt-2 -translate-y-full";
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute top-(--tip-y) left-(--tip-x) z-10 w-max max-w-64 rounded-sm bg-overlay-ink px-2 py-1.5 font-reading text-caption font-medium text-white", align, place)}
      style={{ "--tip-x": `${x}%`, "--tip-y": `${y}%` } as CSSProperties}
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
