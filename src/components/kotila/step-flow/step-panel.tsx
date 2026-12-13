"use client";
// The one mounted step: slides 16px in the direction of travel with a fade, while the panel height follows the content
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Direction } from "@/components/kotila/step-flow/step-state";
import { cn } from "@/utils/cn";

const FOCUSABLE = "input, select, textarea, button, [tabindex]";

type StepPanelProps = { step: string; direction: Direction; children: ReactNode; className?: string };

export function StepPanel({ step, direction, children, className }: StepPanelProps) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);

  // Measure the step's content; the wrapper animates to that height (auto until the first measurement)
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    setHeight(el.getBoundingClientRect().height);
    const watcher = new ResizeObserver(([entry]) => entry && setHeight(entry.contentRect.height));
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [step]);

  // Focus the new step's first field (inside `data-step-focus` when the step marks where its fields start), or its heading (give headings tabIndex={-1})
  useEffect(() => {
    const scope = inner.current?.querySelector<HTMLElement>("[data-step-focus]") ?? inner.current;
    const target = scope?.querySelector<HTMLElement>(FOCUSABLE) ?? inner.current?.querySelector<HTMLElement>(FOCUSABLE);
    target?.focus({ preventScroll: true });
  }, [step]);

  return (
    <div
      className={cn("h-(--step-height) overflow-hidden transition-height duration-300 ease-in-out-strong", className)}
      style={{ "--step-height": height === null ? "auto" : `${height}px` } as CSSProperties}
    >
      <div
        key={step}
        ref={inner}
        className={cn("animate-in fade-in duration-250 ease-out-strong motion-reduce:animate-none", direction === "forward" ? "slide-in-from-right-4" : "slide-in-from-left-4")}
      >
        {children}
      </div>
    </div>
  );
}
