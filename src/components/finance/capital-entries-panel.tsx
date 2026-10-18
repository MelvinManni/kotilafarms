// Every naira a shareholder put in or took out, newest first; select one for who entered it and any changes
import { LedgerTable } from "@/components/kotila/ledger-table";
import { Panel } from "@/components/kotila/panel";
import type { CapitalEntryRow } from "@/types/capital";
import { naira } from "@/utils/format/naira";
import { shortDate } from "@/utils/format/dates";

const columns = [
  { key: "date", label: "Date" },
  { key: "kind", label: "Money" },
  { key: "amount", label: "Amount", align: "right" as const },
  { key: "note", label: "Note" },
  { key: "by", label: "Entered by" },
];

type Props = { name: string; entries: CapitalEntryRow[]; onOpen: (e: CapitalEntryRow) => void; onAdd?: () => void };

export function CapitalEntriesPanel({ name, entries, onOpen, onAdd }: Props) {
  const rows = entries.map((e) => ({
    id: e.id,
    date: shortDate(e.date),
    kind: { tag: e.amount < 0 ? { tone: "warning" as const, label: "Taken out" } : { tone: "success" as const, label: "Put in" } },
    amount: { value: naira(Math.abs(e.amount)), figure: true },
    note: e.note ?? { value: "No note", tone: "muted" as const },
    by: e.recordedBy,
  }));
  return (
    <Panel flush title="Money in and out" subtitle="Select a line to see who entered it and every change since." action={onAdd ? { label: "Record money", onClick: onAdd } : undefined}>
      {rows.length ? (
        <LedgerTable caption={`Money ${name} put in or took out`} columns={columns} rows={rows} filters={[{ key: "kind", label: "Money" }, { key: "by", label: "Entered by" }]} onRowClick={(r) => onOpen(entries.find((e) => e.id === r.id)!)} />
      ) : (
        <p className="m-0 px-6 pb-5 text-body text-ink-muted">Nothing yet. Record the money {name} puts into the company.</p>
      )}
    </Panel>
  );
}
