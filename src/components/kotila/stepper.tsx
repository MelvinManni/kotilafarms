"use client";
// Big − / + counter for deaths and other counts; 72px targets
import { useId, type ReactNode } from "react";
import { useControlled } from "@/hooks/use-controlled";
import { Icon } from "@/svgs/icon";
import { count } from "@/utils/format/count";
import { cn } from "@/utils/cn";

type StepperProps = {
  label?: string;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  hint?: string;
  alertAbove?: number;
  size?: "md" | "lg";
  aside?: ReactNode;
};

const buttonClasses =
  "flex size-18 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-background text-foreground outline-none hover-fine:bg-muted focus-visible:ring-3 focus-visible:ring-ring/15 active:scale-96 disabled:pointer-events-none disabled:border-transparent disabled:bg-surface-disabled disabled:text-fg-disabled";

export function Stepper({ label, value, defaultValue = 0, onChange, min = 0, max, step = 1, unit, hint, alertAbove, size = "lg", aside }: StepperProps) {
  const labelId = useId();
  const [current, setCurrent] = useControlled(value, defaultValue, onChange);
  const isAlert = alertAbove !== undefined && current > alertAbove;
  const md = size === "md";
  const lower = () => setCurrent(Math.max(min, current - step));
  const raise = () => setCurrent(max === undefined ? current + step : Math.min(max, current + step));
  return (
    <div className="flex flex-col gap-2.5">
      {label ? (
        <div className="flex items-baseline justify-between gap-3">
          <span id={labelId} className="text-label font-medium text-foreground">{label}</span>
          {aside}
        </div>
      ) : null}
      <div role="group" aria-labelledby={label ? labelId : undefined} className="flex items-stretch gap-2.5">
        <button type="button" aria-label={`Decrease ${label ?? ""}`.trim()} disabled={current <= min} onClick={lower} className={cn(buttonClasses, md && "size-14 rounded-lg")}>
          <Icon name="minus" size={28} strokeWidth={2.6} />
        </button>
        <output
          aria-live="polite"
          className={cn(
            "flex h-18 min-w-0 grow items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle text-title-3 font-bold text-foreground tabular-nums",
            md && "h-14 rounded-lg text-title-5",
            isAlert && "border-danger-border bg-danger-bg text-danger",
          )}
        >
          {count(current)}
          {unit ? <span className="text-label font-medium text-fg-secondary">{unit}</span> : null}
        </output>
        <button type="button" aria-label={`Increase ${label ?? ""}`.trim()} disabled={max !== undefined && current >= max} onClick={raise} className={cn(buttonClasses, "border-primary bg-primary text-primary-foreground hover-fine:bg-primary/90", md && "size-14 rounded-lg")}>
          <Icon name="plus" size={28} strokeWidth={2.6} />
        </button>
      </div>
      {hint ? <div className="font-reading text-caption text-fg-secondary">{hint}</div> : null}
    </div>
  );
}
