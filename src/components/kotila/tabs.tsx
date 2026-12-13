"use client";
// Pill tabs for switching views inside a page, with optional counts; the row scrolls sideways on phones
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { toOption } from "@/types/option";
import { cn } from "@/utils/cn";

type TabItem = string | { value: string; label: string; count?: number };

type TabsProps = { items: TabItem[]; active?: string; onChange?: (value: string) => void; ariaLabel?: string };

export function Tabs({ items, active, onChange, ariaLabel }: TabsProps) {
  return (
    <TabsPrimitive.Root value={active} onValueChange={(v) => onChange?.(String(v))} className="min-w-0">
      <TabsPrimitive.List aria-label={ariaLabel} className="flex w-full gap-1 overflow-x-auto scrollbar-none py-0.5">
        {items.map((item) => {
          const opt = toOption(typeof item === "string" ? item : { value: item.value, label: item.label });
          const itemCount = typeof item === "string" ? undefined : item.count;
          return (
            <TabsPrimitive.Tab
              key={opt.value}
              value={opt.value}
              className={cn(
                "inline-flex h-11 flex-none items-center gap-2 rounded-full px-4 text-label font-medium whitespace-nowrap text-fg-secondary outline-none",
                "hover-fine:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/50",
                "data-active:bg-foreground data-active:text-background data-active:hover-fine:bg-foreground",
              )}
            >
              {opt.label}
              {itemCount !== undefined ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1.5 text-small font-medium tabular-nums in-data-active:bg-background/20 in-data-active:text-background">{itemCount}</span>
              ) : null}
            </TabsPrimitive.Tab>
          );
        })}
      </TabsPrimitive.List>
    </TabsPrimitive.Root>
  );
}
