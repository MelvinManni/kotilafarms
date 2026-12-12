// Label, control, then one line of hint or error
import type { ReactNode } from "react";
import { FieldLabel } from "@/components/kotila/fields/field-label";
import { FieldMessage } from "@/components/kotila/fields/field-message";
import { Hint } from "@/components/kotila/hint";

type FieldProps = {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  optional?: boolean;
  htmlFor?: string;
  labelId?: string;
  messageId?: string;
  aside?: ReactNode;
  // One plain line explaining the field, behind an info icon
  info?: string;
  children: ReactNode;
};

export function Field({ label, hint, error, required, optional, htmlFor, labelId, messageId, aside, info, children }: FieldProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {label || aside ? (
        <div className="flex items-center justify-between gap-3">
          {label ? (
            <span className="flex min-w-0 items-center gap-1">
              <FieldLabel htmlFor={htmlFor} id={labelId} required={required} optional={optional}>
                {label}
              </FieldLabel>
              {info ? <Hint message={info} label={typeof label === "string" ? `About ${label.toLowerCase()}` : undefined} /> : null}
            </span>
          ) : null}
          {aside}
        </div>
      ) : null}
      {children}
      <FieldMessage error={error} hint={hint} id={messageId} />
    </div>
  );
}
