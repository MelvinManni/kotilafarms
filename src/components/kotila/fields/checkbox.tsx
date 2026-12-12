"use client";
// 22px checkbox with a green tick; the whole row is tappable
import { useId, type ReactNode } from "react";
import { Checkbox as CheckboxBase } from "@/components/ui/checkbox";

type CheckboxProps = {
  label: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
};

export function Checkbox({ label, checked, defaultChecked, onChange }: CheckboxProps) {
  const id = useId();
  return (
    <label htmlFor={id} className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-label font-medium text-foreground">
      <CheckboxBase
        id={id}
        checked={checked}
        defaultChecked={defaultChecked}
        onCheckedChange={(next) => onChange?.(next)}
        className="size-5 rounded-sm border border-input bg-background focus-visible:ring-3 focus-visible:ring-ring/15 data-checked:border-foreground data-checked:bg-foreground data-checked:text-background"
      />
      <span>{label}</span>
    </label>
  );
}
