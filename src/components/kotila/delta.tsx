// Change against a comparison; goodWhen maps direction to good or bad
import type { ReactNode } from "react";
import { Tooltip } from "@/components/kotila/tooltip";
import { cn } from "@/utils/cn";

type DeltaProps = {
  direction?: "up" | "down" | "flat";
  goodWhen?: "up" | "down";
  tone?: "good" | "bad";
  tooltip?: string;
  children: ReactNode;
};

const ARROWS = { up: "▲", down: "▼", flat: "–" } as const;

export function Delta({ direction = "up", goodWhen, tone, tooltip, children }: DeltaProps) {
  const resolved = tone ?? (goodWhen ? (goodWhen === direction ? "good" : "bad") : "bad");
  const chip = (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-full px-2 text-caption font-medium tabular-nums whitespace-nowrap",
        direction === "flat" && "bg-secondary text-fg-secondary",
        direction !== "flat" && resolved === "good" && "bg-success-bg text-success-fg",
        direction !== "flat" && resolved === "bad" && "bg-danger-bg text-danger",
      )}
    >
      {ARROWS[direction]} {children}
    </span>
  );
  if (!tooltip) return chip;
  return (
    <Tooltip label={tooltip}>
      <span tabIndex={0} className="inline-flex rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/15">
        {chip}
      </span>
    </Tooltip>
  );
}
