"use client";
// Dropdown inside a Field; options are text or value + label
import { useId } from "react";
import { Select as SelectRoot, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/kotila/fields/field";
import { inputClasses } from "@/components/kotila/fields/input-classes";
import { toOption, type Option } from "@/types/option";
import { cn } from "@/utils/cn";

type SelectProps = {
  label?: string;
  options: Option[];
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  onChange?: (value: string) => void;
  hint?: string;
  error?: string;
  // One plain line behind an info icon by the label
  info?: string;
  required?: boolean;
  optional?: boolean;
};

export function Select({ info, label, options, value, defaultValue, placeholder, onChange, hint, error, required, optional }: SelectProps) {
  const labelId = useId();
  const messageId = `${labelId}-message`;
  const items = options.map(toOption);
  return (
    <Field label={label} info={info} hint={hint} error={error} required={required} optional={optional} labelId={labelId} messageId={messageId}>
      <SelectRoot
        items={items}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => onChange?.(String(next ?? ""))}
      >
        <SelectTrigger
          aria-labelledby={label ? labelId : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={cn(inputClasses, "w-full justify-between pr-3 text-left data-placeholder:text-muted-foreground [&_svg:not([class*='size-'])]:size-4")}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="rounded-xl bg-popover p-1 shadow-float ring-0">
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value} className="min-h-11 rounded-lg px-2 text-label text-foreground data-highlighted:bg-surface-hover md:min-h-9">
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </SelectRoot>
    </Field>
  );
}
