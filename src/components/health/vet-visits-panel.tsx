"use client";
// Vet visits, newest first: a ledger on laptops and rows on phones; a row opens the visit
import { VetVisitPhoneRows } from "@/components/health/vet-visit-phone-rows";
import { LedgerTable } from "@/components/kotila/ledger-table";
import { Panel } from "@/components/kotila/panel";
import { Skeleton } from "@/components/ui/skeleton";
import type { VetVisitRow } from "@/types/health";
import { vetVisitRows } from "@/utils/health/vet-visit-rows";
import { vetVisitsSummary } from "@/utils/metrics/health-headlines";

const columns = [
  { key: "date", label: "Date", width: 110 },
  { key: "vet", label: "Vet" },
  { key: "set", label: "Set", width: 120 },
  { key: "cost", label: "Cost", align: "right" as const },
  { key: "by", label: "By" },
];

const FILTERS = [
  { key: "set", label: "Set" },
  { key: "by", label: "Entered by" },
];

// onRecord shows only on an empty panel; the page header holds the action otherwise
type VetVisitsPanelProps = { rows?: VetVisitRow[]; loading?: boolean; onRecord: () => void; onOpen: (visit: VetVisitRow) => void };

export function VetVisitsPanel({ rows = [], loading, onRecord, onOpen }: VetVisitsPanelProps) {
  const byId = new Map(rows.map((v) => [v.id, v]));
  const empty = !loading && rows.length === 0;
  return (
    <Panel flush title="Vet visits" subtitle={loading ? undefined : vetVisitsSummary(rows)} action={empty ? { label: "Record a vet visit", onClick: onRecord } : undefined}>
      {empty ? (
        <p className="m-0 px-4 pb-5 font-reading text-body-dense text-fg-secondary sm:px-5">No vet visits yet. Record one when the vet comes.</p>
      ) : (
        <LedgerTable
          dense
          caption="Vet visits, newest first"
          columns={columns}
          rows={vetVisitRows(rows)}
          filters={FILTERS}
          loading={loading}
          onRowClick={(r) => onOpen(byId.get(r.id!)!)}
          phone={(shown) =>
            loading ? (
              <div aria-hidden className="flex flex-col gap-2 px-4 pb-4 sm:px-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 rounded-lg bg-surface-selected" />)}</div>
            ) : (
              <VetVisitPhoneRows rows={shown.map((r) => byId.get(r.id!)!)} onOpen={onOpen} />
            )
          }
        />
      )}
    </Panel>
  );
}
