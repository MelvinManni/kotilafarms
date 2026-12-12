// Full-width message: icon, a title that states the fact, one line, at most one action
import type { ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, type ButtonVariant } from "@/components/kotila/button";
import { Icon } from "@/svgs/icon";
import type { IconName } from "@/svgs/icon-paths";
import { isActionObject, type ActionObject, type ActionProp } from "@/types/action";
import { cn } from "@/utils/cn";

type NoticeTone = "neutral" | "warning" | "alert" | "success" | "owed";

const TONES: Record<NoticeTone, { box: string; icon: string; title: string; text: string; glyph: IconName }> = {
  neutral: { box: "border-border bg-card", icon: "bg-secondary text-foreground", title: "text-foreground", text: "text-fg-secondary", glyph: "info" },
  warning: { box: "border-warning-border bg-warning-bg", icon: "bg-warning-border text-warning-fg", title: "text-warning-fg", text: "text-warning-fg", glyph: "alert" },
  alert: { box: "border-danger-border bg-danger-bg", icon: "bg-danger-border text-danger", title: "text-danger", text: "text-danger", glyph: "alert" },
  success: { box: "border-success-border bg-success-bg", icon: "bg-success-border text-success-fg", title: "text-success-fg", text: "text-success-fg", glyph: "check" },
  owed: { box: "border-warning-border bg-warning-bg", icon: "bg-warning-border text-warning-fg", title: "text-warning-fg", text: "text-warning-fg", glyph: "naira" },
};

type NoticeProps = {
  tone?: NoticeTone;
  icon?: IconName;
  title?: ReactNode;
  compact?: boolean;
  action?: ActionProp<ActionObject & { variant?: ButtonVariant }>;
  children?: ReactNode;
};

export function Notice({ tone = "neutral", icon, title, compact, action, children }: NoticeProps) {
  const t = TONES[tone];
  const actionNode = isActionObject(action) ? (
    <Button variant={action.variant ?? (tone === "owed" ? "owed" : "secondary")} href={action.href} onClick={action.onClick}>
      {action.label}
    </Button>
  ) : (
    action
  );
  return (
    <Alert
      role={tone === "alert" ? "alert" : "status"}
      className={cn("flex flex-wrap items-start gap-3.5 rounded-lg border px-4 py-3.5 sm:flex-nowrap", compact && "rounded-lg px-3 py-2.5", t.box)}
    >
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", compact && "size-7", t.icon)}>
        <Icon name={icon ?? t.glyph} size={compact ? 16 : 20} strokeWidth={2.2} />
      </span>
      <div className="flex min-w-0 flex-1 basis-0 flex-col gap-1">
        {title ? <strong className={cn("text-label font-bold", t.title)}>{title}</strong> : null}
        {children ? <div className={cn("font-reading text-body-dense text-pretty", t.text, compact && "pt-0.5")}>{children}</div> : null}
      </div>
      {/* On phones the action drops under the text so the words keep their width */}
      {actionNode ? <div className="shrink-0 self-center max-sm:basis-full max-sm:pl-13.5 max-sm:*:w-full">{actionNode}</div> : null}
    </Alert>
  );
}
