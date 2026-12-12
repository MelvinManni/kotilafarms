"use client";
// Filter button above a table; each filter lists the choices found in the rows, with how many
import { Checkbox } from "@/components/kotila/fields/checkbox";
import { Button, kotilaButtonVariants } from "@/components/kotila/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { FilterState } from "@/hooks/use-ledger-query";
import { Icon } from "@/svgs/icon";
import { cn } from "@/utils/cn";

type TableFilterPopoverProps = {
  filters: FilterState[];
  pickedCount: number;
  onToggle: (key: string, value: string) => void;
  onClear: () => void;
};

export function TableFilterPopover({ filters, pickedCount, onToggle, onClear }: TableFilterPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={pickedCount ? `Filter, ${pickedCount} picked` : "Filter"}
        className={cn(kotilaButtonVariants({ variant: "secondary" }), "shrink-0 px-4", pickedCount > 0 && "border-border-strong bg-surface-selected text-foreground")}
      >
        <Icon name="filter" size={18} strokeWidth={2.4} />
        <span>Filter</span>
        {pickedCount ? (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-surface-selected px-1.5 text-small font-medium text-foreground tabular-nums">{pickedCount}</span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="max-h-[min(70vh,480px)] w-72 gap-1 overflow-y-auto rounded-xl bg-popover p-1 text-foreground shadow-float ring-0">
        {filters.map((f) => (
          <fieldset key={f.key} className="m-0 flex flex-col border-0 p-0">
            <legend className="mb-1 px-2 text-caption font-bold text-fg-secondary">{f.label}</legend>
            {f.choices.map((c) => (
              <div key={c.value} className="flex min-h-9 items-center rounded-lg px-2 text-label hover-fine:bg-surface-hover">
                <Checkbox
                  checked={f.picked.includes(c.value)}
                  onChange={() => onToggle(f.key, c.value)}
                  label={
                    <>
                      {c.value} <span className="text-fg-secondary tabular-nums">({c.count})</span>
                    </>
                  }
                />
              </div>
            ))}
          </fieldset>
        ))}
        {pickedCount ? (
          <Button variant="quiet" onClick={onClear} className="self-start px-0 hover-fine:bg-transparent">
            Clear filters
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
