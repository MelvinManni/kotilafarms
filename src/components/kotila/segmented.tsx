"use client";
// Segmented control for a short either/or choice (bags or kg, water level)
import { useId } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ChoiceLabel } from "@/components/kotila/choice-label";
import { useControlled } from "@/hooks/use-controlled";
import { toOption, type Option } from "@/types/option";

type SegmentedProps = {
  label?: string;
  // Names the group when there is no visible label
  ariaLabel?: string;
  options: Option[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  optional?: boolean;
};

export function Segmented({ label, ariaLabel, options, value, defaultValue, onChange, optional }: SegmentedProps) {
  const labelId = useId();
  const [current, setCurrent] = useControlled<string | undefined>(value, defaultValue, (v) => v !== undefined && onChange?.(v));
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {label ? <ChoiceLabel id={labelId} label={label} optional={optional} /> : null}
      <ToggleGroup
        value={current ? [current] : []}
        onValueChange={(next) => next[0] !== undefined && setCurrent(next[0])}
        aria-labelledby={label ? labelId : undefined}
        aria-label={label ? undefined : ariaLabel}
        spacing={1}
        className="grid w-full auto-cols-fr grid-flow-col gap-0.5 rounded-full bg-secondary p-1"
      >
        {options.map(toOption).map((opt) => (
          <ToggleGroupItem
            key={opt.value}
            value={opt.value}
            className="h-auto min-h-11 rounded-full border-0 bg-transparent px-3.5 text-label font-medium text-fg-secondary hover-fine:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-pressed:bg-background data-pressed:text-foreground data-pressed:shadow-soft-sm data-pressed:hover-fine:bg-background data-pressed:hover-fine:text-foreground"
          >
            {opt.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
