// One line under a field: the error if there is one, otherwise the hint
import type { ReactNode } from "react";
import { Icon } from "@/svgs/icon";

export function FieldMessage({ error, hint, id }: { error?: ReactNode; hint?: ReactNode; id?: string }) {
  if (error) {
    return (
      <div id={id} role="alert" className="flex items-center gap-1.5 font-reading text-caption font-medium text-danger animate-in fade-in slide-in-from-top-1 duration-200 ease-out-strong">
        <Icon name="alert" size={14} />
        {error}
      </div>
    );
  }
  if (hint) return <div id={id} className="font-reading text-caption text-fg-secondary">{hint}</div>;
  return null;
}
