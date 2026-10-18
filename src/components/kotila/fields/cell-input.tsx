// Compact input for rows of a table form (vaccine schedule, breed curve); label is for screen readers
import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { inputClasses } from "@/components/kotila/fields/input-classes";
import { cn } from "@/utils/cn";

type CellInputProps = Omit<ComponentProps<"input">, "aria-label"> & { label: string; numeric?: boolean };

export function CellInput({ label, numeric, className, ...rest }: CellInputProps) {
  return <Input aria-label={label} inputMode={numeric ? "numeric" : undefined} type={numeric ? "number" : "text"} className={cn(inputClasses, "h-11 min-h-11 px-3 text-base", className)} {...rest} />;
}
