// Field label with a red * when required, or an "Optional" chip
import type { ReactNode } from "react";

type FieldLabelProps = {
  children: ReactNode;
  htmlFor?: string;
  id?: string;
  required?: boolean;
  optional?: boolean;
};

export function FieldLabel({ children, htmlFor, id, required, optional }: FieldLabelProps) {
  const Tag = htmlFor ? "label" : "span";
  return (
    <Tag htmlFor={htmlFor} id={id} className="inline-flex items-center gap-1.5 text-label font-medium text-foreground">
      {children}
      {required ? (
        <span className="text-caption text-required" aria-hidden>
          *
        </span>
      ) : null}
      {optional ? <span className="rounded-full bg-secondary px-1.5 py-0.5 font-reading text-caption font-normal text-fg-secondary">Optional</span> : null}
    </Tag>
  );
}
