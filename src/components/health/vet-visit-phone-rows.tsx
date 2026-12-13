"use client";
// Vet visits on a phone: one tappable row each with the vet, the day, the cost and who it was for
import { Tag } from "@/components/kotila/tag";
import type { VetVisitRow } from "@/types/health";
import { farmDay } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";
import { vetVisitPlace } from "@/utils/health/vet-visit-rows";

export function VetVisitPhoneRows({ rows, onOpen }: { rows: VetVisitRow[]; onOpen: (v: VetVisitRow) => void }) {
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {rows.map((v) => (
        <li key={v.id} className="border-t border-border-soft first:border-t-0">
          <button type="button" onClick={() => onOpen(v)} className="flex min-h-14 w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-5 py-3.5 text-left outline-none hover-fine:bg-row-hover focus-visible:bg-row-hover">
            <span className="flex min-w-0 grow flex-col gap-1">
              <strong className="truncate text-body font-medium text-foreground">{v.vetName}</strong>
              <span className="truncate text-caption text-fg-secondary">{farmDay(v.date)}{v.reason ? ` · ${v.reason}` : ""}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1">
              <strong className="text-body font-bold tabular-nums">{v.cost ? naira(v.cost) : "No cost"}</strong>
              <Tag tone={v.overhead ? "neutral" : "success"}>{vetVisitPlace(v)}</Tag>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
