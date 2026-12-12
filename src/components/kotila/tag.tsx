// Small pill label; tone carries meaning; `quiet` is the table form: grey chip, coloured dot
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/utils/cn";

export type TagTone = "neutral" | "success" | "warning" | "alert" | "deep" | "closed";

// Tinted fill with text of the same hue
const TONES: Record<TagTone, string> = {
  neutral: "bg-secondary text-foreground",
  success: "bg-success-bg text-success-fg",
  warning: "bg-warning-bg text-warning-fg",
  alert: "bg-danger-bg text-danger",
  deep: "bg-info-bg text-info-fg",
  closed: "bg-secondary text-fg-secondary",
};

// The dot that carries the colour on a quiet chip
const DOTS: Record<TagTone, string> = {
  neutral: "bg-fg-disabled",
  success: "bg-success-mark",
  warning: "bg-warning-mark",
  alert: "bg-danger",
  deep: "bg-info-fg",
  closed: "bg-fg-disabled",
};

type TagProps = { tone?: TagTone; dot?: boolean; quiet?: boolean; title?: string; children: ReactNode };

export function Tag({ tone = "neutral", dot, quiet, title, children }: TagProps) {
  return (
    <Badge title={title} className={cn("h-6 gap-1.5 rounded-full border-0 px-2.5 py-0 text-label font-medium", quiet ? "bg-secondary text-foreground" : TONES[tone])}>
      {dot || quiet ? <span className={cn("size-1.5 rounded-full", quiet ? DOTS[tone] : "bg-current")} aria-hidden /> : null}
      {children}
    </Badge>
  );
}
