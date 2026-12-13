// Names each chart series beside a swatch of its grey: a square for bars, a short line for lines
import type { ChartSwatch } from "@/components/kotila/charts/chart-theme";
import { cn } from "@/utils/cn";

type ChartLegendProps = { items: { label: string; swatch: ChartSwatch }[]; shape?: "square" | "line" };

const SQUARE: Record<ChartSwatch, string> = {
  ink: "bg-foreground",
  "grey-2": "bg-chart-3",
  "grey-3": "bg-chart-1",
  dashed: "bg-foreground",
  "dashed-grey-2": "bg-chart-3",
  "dashed-grey-3": "bg-chart-1",
};

const LINE: Record<ChartSwatch, string> = {
  ink: "border-foreground",
  "grey-2": "border-chart-3",
  "grey-3": "border-chart-1",
  dashed: "border-dashed border-foreground",
  "dashed-grey-2": "border-dashed border-chart-3",
  "dashed-grey-3": "border-dashed border-chart-1",
};

export function ChartLegend({ items, shape = "square" }: ChartLegendProps) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 font-reading text-caption text-fg-secondary">
      {items.map((item, i) => (
        <li key={`${item.label}-${i}`} className="inline-flex items-center gap-2">
          <span aria-hidden className={cn(shape === "square" ? "size-2.5 rounded-xs" : "w-5 border-t-2", shape === "square" ? SQUARE[item.swatch] : LINE[item.swatch])} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
