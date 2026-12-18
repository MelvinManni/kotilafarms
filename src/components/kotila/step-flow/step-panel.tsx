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

  // Measure the step with its 4px inset; the wrapper animates to that height (auto until the first measurement)
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    setHeight(el.getBoundingClientRect().height);
    const watcher = new ResizeObserver(([entry]) => entry && setHeight(entry.borderBoxSize?.[0]?.blockSize ?? entry.target.getBoundingClientRect().height));
    watcher.observe(el, { box: "border-box" });
    return () => watcher.disconnect();
  }, [step]);

  // Focus the new step's first field (inside `data-step-focus` when the step marks where its fields start), or its heading (give headings tabIndex={-1})
  useEffect(() => {
    const scope = inner.current?.querySelector<HTMLElement>("[data-step-focus]") ?? inner.current;
    const target = scope?.querySelector<HTMLElement>(FOCUSABLE) ?? inner.current?.querySelector<HTMLElement>(FOCUSABLE);
    target?.focus({ preventScroll: true });
  }, [step]);

  // The clip box reaches 4px past the content on every side (-m-1 outside, p-1 inside), so focus rings aren't cut
  // shrink-0: a clipping flex child would squash to fit the sheet and hide the rest; at full height the sheet scrolls instead
  return (
    <div
      className={cn("-m-1 h-(--step-height) shrink-0 overflow-hidden transition-height duration-300 ease-in-out-strong", className)}
      style={{ "--step-height": height === null ? "auto" : `${height}px` } as CSSProperties}
    >
      <div
        key={step}
        ref={inner}
        className={cn("p-1 animate-in fade-in duration-250 ease-out-strong motion-reduce:animate-none", direction === "forward" ? "slide-in-from-right-4" : "slide-in-from-left-4")}
      >
        {children}
      </div>
    </div>
  );
}
