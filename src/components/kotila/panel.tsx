// Flat white card with a hairline; `headline` titles state a finding, `deep` is the ink banner for the growth chart
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Hint } from "@/components/kotila/hint";
import { PanelAction } from "@/components/kotila/panel-action";
import { isActionObject, type ActionProp } from "@/types/action";
import { cn } from "@/utils/cn";

type PanelProps = {
  title?: ReactNode;
  subtitle?: ReactNode;
  headline?: boolean;
  action?: ActionProp;
  variant?: "sunken" | "raised" | "deep";
  flush?: boolean;
  ariaLabel?: string;
  // One plain line explaining the panel, behind an info icon by the title
  info?: string;
  className?: string;
  children?: ReactNode;
};

export function Panel({ title, subtitle, headline, action, variant, flush, ariaLabel, info, className, children }: PanelProps) {
  const deep = variant === "deep";
  const label = ariaLabel ?? (typeof title === "string" ? title : undefined);
  const actionNode = isActionObject(action) ? <PanelAction action={action} onDeep={deep} /> : action;
  return (
    <Card
      role={label ? "region" : undefined}
      aria-label={label}
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-card p-4 text-foreground shadow-none ring-0 sm:p-5",
        variant === "sunken" && "rounded-2xl border-border-soft bg-surface-subtle",
        variant === "raised" && "rounded-lg",
        deep && "rounded-2xl border-transparent bg-foreground p-5 text-background sm:p-6",
        flush && "gap-0 overflow-hidden p-0",
        className,
      )}
    >
      {title || actionNode ? (
        <div className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-3", flush && "px-4 pt-4 pb-3 sm:px-5")}>
          <div className="flex min-w-0 grow shrink basis-64 flex-col gap-1">
            {title ? (
              <div className="flex items-center gap-1.5">
                <h2 className={cn("m-0 font-sans font-bold text-balance", headline ? "text-title-5" : "text-title-6")}>{title}</h2>
                {info ? <Hint message={info} label={typeof title === "string" ? `About ${title.toLowerCase()}` : undefined} className={deep ? "text-background/70 hover-fine:text-background" : undefined} /> : null}
              </div>
            ) : null}
            {subtitle ? <p className={cn("m-0 font-reading text-body-dense", deep ? "text-background/70" : "text-fg-secondary")}>{subtitle}</p> : null}
          </div>
          {actionNode}
        </div>
      ) : null}
      {children}
    </Card>
  );
}
