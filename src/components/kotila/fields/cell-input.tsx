// Compact input for rows of a table form (vaccine schedule, breed curve); `caption` shows a small label on phones, where the column headings hide
import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { inputClasses } from "@/components/kotila/fields/input-classes";
import { cn } from "@/utils/cn";

type CellInputProps = Omit<ComponentProps<"input">, "aria-label"> & { label: string; numeric?: boolean; caption?: string };

export function CellInput({ label, numeric, caption, className, ...rest }: CellInputProps) {
  const input = <Input aria-label={label} inputMode={numeric ? "numeric" : undefined} type={numeric ? "number" : "text"} className={cn(inputClasses, "h-11 min-h-11 px-3 text-base", !caption && className)} {...rest} />;
  if (!caption) return input;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span aria-hidden className="text-caption font-semibold text-ink-muted sm:hidden">{caption}</span>
      {input}
    </div>
  );
}
