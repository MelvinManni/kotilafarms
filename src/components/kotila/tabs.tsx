"use client";
// Pill tabs for switching views inside a page, with optional counts; the row scrolls sideways on phones
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { useEffect, useRef } from "react";
import { toOption } from "@/types/option";
import { cn } from "@/utils/cn";
import { revealInScroller } from "@/utils/dom/reveal-in-scroller";

type TabItem = string | { value: string; label: string; count?: number };

type TabsProps = { items: TabItem[]; active?: string; onChange?: (value: string) => void; ariaLabel?: string };

export function Tabs({ items, active, onChange, ariaLabel }: TabsProps) {
  const list = useRef<HTMLDivElement>(null);
  // On a narrow screen the strip scrolls sideways: keep the picked tab in view (only the strip moves, never the page)
  useEffect(() => {
    const box = list.current;
    if (box) revealInScroller(box, box.querySelector("[data-active]"));
  }, [active]);
  return (
    <TabsPrimitive.Root value={active} onValueChange={(v) => onChange?.(String(v))} className="min-w-0">
      {/* -m-1 p-1 gives the 3px focus ring room inside the scroll box */}
      <TabsPrimitive.List ref={list} aria-label={ariaLabel} className="-m-1 flex gap-1 overflow-x-auto scrollbar-none p-1">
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
