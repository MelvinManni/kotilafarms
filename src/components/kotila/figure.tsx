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
  sm: "text-[17px] leading-6 font-bold",
  md: "text-[21px] leading-7 font-extrabold tracking-[-0.01em] sm:text-figure",
  lg: "text-[28px] leading-9 font-extrabold tracking-[-0.02em] sm:text-[34px] sm:leading-10",
  xl: "text-[30px] leading-9 font-extrabold tracking-[-0.02em] sm:text-figure-xl",
};

const VALUE_TONE = { alert: "text-alert", owed: "text-owed", ondeep: "text-on-deep", standard: "text-yellow-500" };

export function Figure({ label, value, sub, delta, size = "md", tone, info }: FigureProps) {
  // Labels on the deep panel (including the yellow standard figure) use the light muted text
  const muted = tone === "ondeep" || tone === "standard" ? "text-on-deep-muted" : "text-ink-muted";
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      {label ? (
        <span className={cn("flex items-center gap-1 text-caption font-medium", muted)}>
          {label}
          {info ? <Hint message={info} label={typeof label === "string" ? `About ${label.toLowerCase()}` : undefined} className={muted} /> : null}
        </span>
      ) : null}
      {/* Still too wide: cut with "…", the full figure in a tooltip */}
      <TruncatedText as="strong" className={cn("text-ink tabular-nums", VALUE_SIZE[size], tone && VALUE_TONE[tone])}>{value}</TruncatedText>
      {sub || delta ? (
        <span className={cn("flex flex-wrap items-center gap-1.5 text-caption font-medium", muted)}>
          {delta}
          {sub}
        </span>
      ) : null}
    </div>
  );
}
