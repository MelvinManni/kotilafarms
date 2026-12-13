"use client";
// Disclosure that hides optional fields a form doesn't need right away
import { useState, type ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { Icon } from "@/svgs/icon";

type MoreDetailsProps = {
  label?: string;
  summary?: string;
  defaultOpen?: boolean;
  // A field inside has an error: opens itself so it can be seen
  hasError?: boolean;
  children: ReactNode;
};

export function MoreDetails({ label = "More details", summary, defaultOpen = false, hasError = false, children }: MoreDetailsProps) {
  const [open, setOpen] = useState(defaultOpen || hasError);
  const [errorSeen, setErrorSeen] = useState(hasError);
  // Open once when an error appears; closing it again stays possible
  if (hasError !== errorSeen) {
    setErrorSeen(hasError);
    if (hasError) setOpen(true);
  }
  return (
    <Collapsible.Root open={open} onOpenChange={setOpen} className="flex flex-col gap-2">
      <Collapsible.Trigger className="group inline-flex min-h-11 items-center gap-1.5 self-start rounded-full px-3 font-sans text-label font-medium text-fg-secondary outline-none hover-fine:bg-secondary/70 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px">
        <Icon name="chevron-down" size={16} strokeWidth={2.4} className="shrink-0 transition-transform duration-150 group-data-panel-open:rotate-180" />
        {label}
        {summary ? <span className="font-reading text-caption text-fg-secondary">{summary}</span> : null}
      </Collapsible.Trigger>
      <Collapsible.Panel className="animate-in fade-in duration-200">{children}</Collapsible.Panel>
    </Collapsible.Root>
  );
}
