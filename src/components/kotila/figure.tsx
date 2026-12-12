// A labelled figure; ink unless the number needs action
import type { ReactNode } from "react";
import { Hint } from "@/components/kotila/hint";
import { TruncatedText } from "@/components/kotila/truncated-text";
import { cn } from "@/utils/cn";

type FigureProps = {
  label?: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  delta?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  tone?: "alert" | "owed" | "ondeep" | "standard";
  // One plain line explaining how the figure is worked out
  info?: string;
};

// A step smaller on phones, so big naira figures fit two to a row
const VALUE_SIZE = {
  sm: "text-body font-bold",
  md: "text-title-6 font-bold sm:text-title-5",
  lg: "text-title-5 font-bold sm:text-title-4",
  xl: "text-title-4 font-bold sm:text-title-3",
};

const VALUE_TONE = { alert: "text-danger", owed: "text-warning-fg", ondeep: "text-background", standard: "text-warning-mark" };

export function Figure({ label, value, sub, delta, size = "md", tone, info }: FigureProps) {
  // Labels on the deep panel (including the yellow standard figure) use the light muted text
  const muted = tone === "ondeep" || tone === "standard" ? "text-background/70" : "text-fg-secondary";
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      {label ? (
        <span className={cn("flex items-center gap-1 text-label font-medium", muted)}>
          {label}
          {info ? <Hint message={info} label={typeof label === "string" ? `About ${label.toLowerCase()}` : undefined} className={muted} /> : null}
        </span>
      ) : null}
      {/* Still too wide: cut with "…", the full figure in a tooltip */}
      <TruncatedText as="strong" className={cn("text-foreground tabular-nums", VALUE_SIZE[size], tone && VALUE_TONE[tone])}>{value}</TruncatedText>
      {sub || delta ? (
        <span className={cn("flex flex-wrap items-center gap-1.5 font-reading text-caption", muted)}>
          {delta}
          {sub}
        </span>
      ) : null}
    </div>
  );
}
