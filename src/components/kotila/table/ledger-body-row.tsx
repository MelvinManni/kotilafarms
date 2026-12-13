"use client";
// One ledger row; a tap opens it, but not a tap on a control inside it or the end of a drag
import { useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import { LedgerCell } from "@/components/kotila/ledger-cell";
import { FrozenColumnFade } from "@/components/kotila/table/frozen-column-fade";
import { ALIGN, EDGE, PINNED } from "@/components/kotila/table/ledger-classes";
import type { LedgerColumn, LedgerRow } from "@/types/ledger";
import { ROW_CLICK_IGNORE_SELECTOR, shouldActivateRow, type RowClickPoint } from "@/utils/table/row-click";
import { cn } from "@/utils/cn";

type LedgerBodyRowProps<R extends LedgerRow> = {
  row: R;
  columns: LedgerColumn[];
  dense?: boolean;
  faded: boolean;
  onOpen?: (row: R) => void;
};

const onControl = (target: EventTarget) => target instanceof Element && target.closest(ROW_CLICK_IGNORE_SELECTOR) !== null;

export function LedgerBodyRow<R extends LedgerRow>({ row, columns, dense, faded, onOpen }: LedgerBodyRowProps<R>) {
  const press = useRef<RowClickPoint | null>(null);
  const handlers = onOpen
    ? {
        tabIndex: 0,
        onPointerDown: (e: PointerEvent) => {
          press.current = onControl(e.target) ? null : { x: e.clientX, y: e.clientY };
        },
        onClick: (e: MouseEvent) => {
          if (onControl(e.target)) return;
          const start = press.current;
          press.current = null;
          if (shouldActivateRow(start, { x: e.clientX, y: e.clientY })) onOpen(row);
        },
        onKeyDown: (e: KeyboardEvent) => {
          if (e.key === "Enter" && e.target === e.currentTarget) onOpen(row);
        },
      }
    : {};
  return (
    <TableRow {...handlers} className={cn("bg-background border-b border-border-soft last:border-b-0 hover-fine:bg-surface-hover focus-visible:bg-surface-hover focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50 data-[selected=true]:bg-surface-selected data-[selected=true]:hover-fine:bg-surface-selected", onOpen && "cursor-pointer outline-none")}>
      {columns.map((c, i) => (
        <TableCell
          key={c.key}
          className={cn(
            "px-4 align-middle",
            // Figures never wrap
            c.align && c.align !== "left" && "whitespace-nowrap",
            dense ? "py-2.5" : "py-3",
            EDGE,
            ALIGN[c.align ?? "left"],
            i === 0 && cn(PINNED, "z-1 bg-inherit"),
          )}
        >
          {(c.align ?? "left") === "left" ? (
            // Table cells ignore max-width, so the box inside carries it; long text ends in "…"
            <div className={i === 0 ? "max-w-44 sm:max-w-64" : "max-w-72"}>
              <LedgerCell cell={row[c.key]} truncate />
            </div>
          ) : (
            <LedgerCell cell={row[c.key]} />
          )}
          {i === 0 && faded ? <FrozenColumnFade /> : null}
        </TableCell>
      ))}
    </TableRow>
  );
}
