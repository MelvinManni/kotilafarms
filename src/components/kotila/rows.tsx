// Label–value pairs down a panel; a total row gets a heavy ink rule
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

type Row = { label: ReactNode; value: ReactNode; sub?: ReactNode; total?: boolean; tone?: "alert" | "owed" };

export function Rows({ items }: { items: Row[] }) {
  return (
    <div className="flex flex-col">
      {items.map((row, i) => (
        <div
          key={i}
          className={cn(
            "flex items-baseline justify-between gap-4 border-t border-border-soft py-2.5 text-body-dense text-foreground first:border-t-0",
            row.total && "mt-0.5 border-t border-foreground pt-3 first:border-t",
          )}
        >
          <span className={cn(row.total && "font-bold")}>
            {row.label}
            {row.sub ? <span className="block font-reading text-caption text-fg-secondary">{row.sub}</span> : null}
          </span>
          <span
            className={cn(
              "text-right text-body-dense font-medium text-foreground tabular-nums",
              row.total && "text-body font-bold",
              row.tone === "alert" && "text-danger",
              row.tone === "owed" && "text-warning-fg",
            )}
          >
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}
