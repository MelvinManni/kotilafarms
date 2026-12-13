// One tile in the Set-or-overhead picker: the name with a short line under it, and the classes picked tiles share
import type { ReactNode } from "react";

export const tileClasses =
  "flex min-h-14 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border border-border bg-background px-4 py-2 text-left text-foreground outline-none hover-fine:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";
// A picked Set gets the green accent; picked overhead goes ink
export const pickedSetClasses = "border-brand bg-brand-soft shadow-selected hover-fine:bg-brand-soft";
export const pickedOverheadClasses = "border-foreground bg-surface-subtle shadow-selected hover-fine:bg-surface-subtle";
export const checkedSetClasses = "data-checked:border-brand data-checked:bg-brand-soft data-checked:shadow-selected data-checked:hover-fine:bg-brand-soft";
export const checkedOverheadClasses = "data-checked:border-foreground data-checked:bg-surface-subtle data-checked:shadow-selected data-checked:hover-fine:bg-surface-subtle";

export function TileText({ label, meta }: { label: ReactNode; meta?: ReactNode }) {
  return (
    <>
      <strong className="text-label font-medium">{label}</strong>
      {meta ? <span className="font-reading text-caption text-fg-secondary">{meta}</span> : null}
    </>
  );
}
