// Label row for a group of choices (chips, segments), with "optional" and an aside
import type { ReactNode } from "react";

export function ChoiceLabel({ id, label, optional, aside }: { id: string; label: ReactNode; optional?: boolean; aside?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span id={id} className="inline-flex items-center gap-1.5 text-label font-medium text-foreground">
        {label}
        {optional ? <span className="rounded-full bg-secondary px-1.5 py-0.5 font-reading text-caption font-normal text-fg-secondary">Optional</span> : null}
      </span>
      {aside}
    </div>
  );
}
