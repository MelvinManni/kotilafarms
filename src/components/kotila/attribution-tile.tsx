// One tile in the Set-or-overhead picker: the name with a short line under it, and the classes picked tiles share
import type { ReactNode } from "react";

export const tileClasses =
  "flex min-h-14 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-md border-[1.5px] border-line-strong bg-surface px-4 py-2 text-left text-ink outline-none focus-visible:shadow-focus";
// A picked Set goes green; picked overhead goes dark
export const pickedSetClasses = "border-green-600 bg-green-50 inset-ring-[1.5px] inset-ring-green-600";
export const pickedOverheadClasses = "border-ink-2 bg-surface-sunken inset-ring-[1.5px] inset-ring-ink-2";
export const checkedSetClasses = "data-checked:border-green-600 data-checked:bg-green-50 data-checked:inset-ring-[1.5px] data-checked:inset-ring-green-600";
export const checkedOverheadClasses = "data-checked:border-ink-2 data-checked:bg-surface-sunken data-checked:inset-ring-[1.5px] data-checked:inset-ring-ink-2";

export function TileText({ label, meta }: { label: ReactNode; meta?: ReactNode }) {
  return (
    <>
      <strong className="text-[15px] leading-5 font-bold">{label}</strong>
      {meta ? <span className="text-caption font-medium text-ink-muted">{meta}</span> : null}
    </>
  );
}
