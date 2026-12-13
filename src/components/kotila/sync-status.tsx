"use client";
// Connection and sync state: always words plus colour, with a tooltip saying what to do
import { Tooltip } from "@/components/kotila/tooltip";
import { Icon } from "@/svgs/icon";
import type { SyncState } from "@/types/sync-state";
import { SYNC_TIPS, syncText } from "@/utils/format/sync-text";
import { cn } from "@/utils/cn";

type SyncStatusProps = {
  state: SyncState;
  pending?: number;
  lastSynced?: string;
  variant?: "pill" | "block";
  tooltip?: string;
  tooltipOpen?: boolean;
  tooltipPlacement?: "above" | "below";
  onClick?: () => void;
  // Icon only, no label text (still read by screen readers); for the collapsed rail
  compact?: boolean;
};

const TONES: Record<SyncState, { box: string; dot: string }> = {
  synced: { box: "bg-success-bg text-success-fg", dot: "bg-success-mark" },
  syncing: { box: "bg-secondary text-foreground", dot: "" },
  offline: { box: "bg-warning-bg text-warning-fg", dot: "bg-warning-mark" },
  conflict: { box: "bg-danger-bg text-danger", dot: "bg-danger" },
  rejected: { box: "bg-danger-bg text-danger", dot: "bg-danger" },
};

export function SyncStatus({ state, pending = 0, lastSynced, variant = "pill", tooltip, tooltipOpen, tooltipPlacement, onClick, compact }: SyncStatusProps) {
  const text = syncText(state, pending, lastSynced);
  const tip = tooltip ?? SYNC_TIPS[state];
  const block = variant === "block";
  let marker = <span className={cn("size-2 rounded-full", TONES[state].dot)} aria-hidden />;
  if (state === "syncing") marker = <Icon name="sync" size={16} className="animate-spin-slow motion-reduce:animate-none" />;
  else if (state === "synced" && block) marker = <Icon name="check" size={16} strokeWidth={2.6} />;
  return (
    <Tooltip label={compact ? `${text} · ${tip}` : tip} placement={tooltipPlacement} open={tooltipOpen}>
      <button
        type="button"
        aria-label={`${text}. ${tip}`}
        onClick={onClick}
        className={cn(
          "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-transparent text-label font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          compact ? "size-11 justify-center p-0" : "pr-3.5 pl-3",
          TONES[state].box,
          block && !compact && "min-h-11 w-full px-3",
        )}
      >
        {marker}
        <span className={compact ? "sr-only" : undefined}>{text}</span>
      </button>
    </Tooltip>
  );
}
