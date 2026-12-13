// A titled block of a report that never splits across printed pages
import type { ReactNode } from "react";
import { TYPE } from "@/lib/type-roles";
import { cn } from "@/utils/cn";

export function ReportSection({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 break-inside-avoid flex-col gap-2">
      <h2 className={cn(TYPE.heading, "m-0 text-foreground")}>{title}</h2>
      {note ? <p className={cn(TYPE.caption, "m-0")}>{note}</p> : null}
      {children}
    </section>
  );
}
