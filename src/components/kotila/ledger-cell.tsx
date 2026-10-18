// One LedgerTable cell: a plain value, or value + sub-line, tone, tag, status or delta; `truncate` cuts long text with a tooltip
import type { ReactNode } from "react";
import { Delta } from "@/components/kotila/delta";
import { StatusChip } from "@/components/kotila/status-chip";
import { Tag } from "@/components/kotila/tag";
import { TruncatedText } from "@/components/kotila/truncated-text";
import type { Cell } from "@/types/ledger";
import { isCellObject } from "@/utils/table/cell-text";
import { cn } from "@/utils/cn";

export type { Cell, CellObject } from "@/types/ledger";

// Plain text gets "…" and a tooltip; anything else is drawn as given
const fit = (node: ReactNode, truncate?: boolean, className?: string) =>
  truncate && (typeof node === "string" || typeof node === "number") ? <TruncatedText className={className}>{node}</TruncatedText> : className ? <span className={className}>{node}</span> : node;

export function LedgerCell({ cell, truncate }: { cell: Cell; truncate?: boolean }) {
  if (!isCellObject(cell)) return <>{fit(cell, truncate)}</>;
  let main: ReactNode;
  if (cell.status) main = <StatusChip status={cell.status} day={cell.day} />;
  else if (cell.tag) main = <Tag tone={cell.tag.tone}>{cell.tag.label}</Tag>;
  else
    main = fit(
      cell.value,
      truncate,
      cn(
        "font-bold",
        cell.figure && "text-[22px] leading-7 font-extrabold whitespace-nowrap",
        cell.tone === "alert" && "text-alert",
        cell.tone === "owed" && "text-owed",
        cell.tone === "muted" && "font-medium text-ink-muted",
      ),
    );
  return (
    <div className="flex min-w-0 flex-col gap-0.5 in-[.text-right]:items-end">
      {main}
      {cell.delta ? (
        <span>
          <Delta direction={cell.delta.direction} tone={cell.delta.tone}>{cell.delta.label}</Delta>
        </span>
      ) : null}
      {cell.sub ? fit(cell.sub, truncate, "text-caption font-medium text-ink-muted") : null}
    </div>
  );
}
