"use client";
// Three big picks as tiles; the chosen one fills with ink, like AttributionField
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@/components/ui/radio-group";
import { Icon } from "@/svgs/icon";
import type { IconName } from "@/svgs/icon-paths";
import { cn } from "@/utils/cn";

export type ChoiceTileOption<V extends string> = {
  value: V;
  label: string;
  hint?: string;
  icon?: IconName;
};

type ChoiceTilesProps<V extends string> = {
  options: ChoiceTileOption<V>[];
  value?: V;
  onChange: (value: V) => void;
  // A click, Space or Enter on a tile, even the chosen one; arrow keys only move the choice
  onPick?: (value: V) => void;
  // 3 tiles side by side from `sm:` up; 1 always stacks (a short list with long hints)
  columns?: 1 | 3;
  ariaLabel: string;
};

// Pure so it can be unit-tested without rendering: the grid goes from 1 column on a phone to `columns` from `sm:` up
export function choiceTilesGridClass(columns: 1 | 3): string {
  return cn("grid grid-cols-1 gap-3", columns === 3 && "sm:grid-cols-3");
}

export function ChoiceTiles<V extends string>({ options, value, onChange, onPick, columns = 3, ariaLabel }: ChoiceTilesProps<V>) {
  return (
    <RadioGroup value={value ?? null} onValueChange={(next) => onChange(next as V)} aria-label={ariaLabel} className={choiceTilesGridClass(columns)}>
      {options.map((opt) => (
        <Radio.Root
          key={opt.value}
          value={opt.value}
          render={<button type="button" />}
          nativeButton
          onClick={() => onPick?.(opt.value)}
          onKeyDown={(event) => event.key === "Enter" && onPick?.(opt.value)}
          className="group/tile flex min-h-16 flex-col items-start gap-1 rounded-2xl border border-border bg-background p-4 text-left text-foreground outline-none hover-fine:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:bg-foreground data-checked:text-background data-checked:hover-fine:bg-foreground"
        >
          {opt.icon ? <Icon name={opt.icon} size={24} strokeWidth={2} /> : null}
          <span className="text-title-5 font-medium">{opt.label}</span>
          {opt.hint ? <span className="font-reading text-caption text-fg-secondary group-data-checked/tile:text-background/70">{opt.hint}</span> : null}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
