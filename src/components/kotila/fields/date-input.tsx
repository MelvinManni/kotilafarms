"use client";
// Farm day picker inside a Field: a button that opens a calendar; value is YYYY-MM-DD
import { useId, useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/kotila/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Field } from "@/components/kotila/fields/field";
import { inputClasses } from "@/components/kotila/fields/input-classes";
import { Icon } from "@/svgs/icon";
import { cn } from "@/utils/cn";
import { fromLocalDate, toLocalDate } from "@/utils/dates/local-date";
import { farmDay } from "@/utils/format/dates";

type DateInputProps = {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  info?: string;
  required?: boolean;
  optional?: boolean;
  // Earliest and latest days that can be picked (YYYY-MM-DD)
  min?: string;
  max?: string;
  placeholder?: string;
  // Filters can be emptied again
  clearable?: boolean;
};

export function DateInput({ label, value, onChange, hint, error, info, required, optional, min, max, placeholder = "Pick a day", clearable }: DateInputProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const [open, setOpen] = useState(false);
  const picked = value ? toLocalDate(value) : undefined;
  const pick = (day: Date | undefined) => {
    onChange(day ? fromLocalDate(day) : "");
    setOpen(false);
  };
  const disabled = [...(min ? [{ before: toLocalDate(min) }] : []), ...(max ? [{ after: toLocalDate(max) }] : [])];
  return (
    <Field label={label} info={info} hint={hint} error={error} required={required} optional={optional} htmlFor={id} messageId={messageId}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={cn(inputClasses, "flex cursor-pointer items-center justify-between gap-3 text-left outline-none data-popup-open:border-green-600 data-popup-open:bg-surface data-popup-open:shadow-focus", !value && "text-ink-faint")}
        >
          <span className="truncate">{value ? `${farmDay(value)} ${value.slice(0, 4)}` : placeholder}</span>
          <Icon name="calendar" size={20} className="shrink-0 text-ink-muted" />
        </PopoverTrigger>
        <PopoverContent align="start" sideOffset={6} className="w-auto rounded-lg border border-line bg-surface p-2 shadow-raise ring-0">
          <Calendar
            mode="single"
            selected={picked}
            defaultMonth={picked ?? (max ? toLocalDate(max) : undefined)}
            onSelect={pick}
            disabled={disabled}
            required={!clearable}
            weekStartsOn={0}
            className="p-1 [--cell-size:--spacing(10)]"
          />
          {clearable && value ? (
            <Button variant="quiet" full onClick={() => pick(undefined)}>
              Clear the day
            </Button>
          ) : null}
        </PopoverContent>
      </Popover>
    </Field>
  );
}
