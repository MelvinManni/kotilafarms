// Page title with an optional line above it (a link back to the parent page, then a note) and actions on the right
import type { ReactNode } from "react";
import { BackCrumb } from "@/components/layout/back-crumb";

type PageHeaderProps = {
  title: ReactNode;
  // The parent page on a nested page, e.g. "Sales ›"; it links back there
  crumb?: string;
  eyebrow?: ReactNode;
  actions?: ReactNode;
};

export function PageHeader({ title, crumb, eyebrow, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        {crumb || eyebrow ? (
          <span className="font-reading text-caption text-fg-secondary">
            {crumb ? <BackCrumb>{crumb}</BackCrumb> : null}
            {crumb && eyebrow ? " · " : null}
            {eyebrow}
          </span>
        ) : null}
        <h1 className="m-0 font-display text-page-title font-normal text-balance text-foreground">{title}</h1>
      </div>
      {/* Phones: two or more buttons stack full width, the main one (last) on top */}
      {actions ? <div className="flex flex-wrap items-center gap-3 max-sm:has-[>:nth-child(2)]:w-full max-sm:has-[>:nth-child(2)]:flex-col-reverse max-sm:has-[>:nth-child(2)]:items-stretch max-sm:has-[>:nth-child(2)]:gap-2 max-sm:has-[>:nth-child(2)]:*:w-full">{actions}</div> : null}
    </header>
  );
}
