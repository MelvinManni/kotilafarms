"use client";
// Payments made on a farm loan, newest first; owners can remove one entered by mistake
import { IconButton } from "@/components/kotila/icon-button";
import type { FarmLoanPaymentRow } from "@/types/farm-loan";
import { shortDate } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";

type Props = { payments: FarmLoanPaymentRow[]; onRemove?: (p: FarmLoanPaymentRow) => void };

export function LoanPaymentsList({ payments, onRemove }: Props) {
  if (!payments.length) return <p className="m-0 text-body text-ink-muted">No payments yet. Record each one as it&apos;s made.</p>;
  return (
    <ul className="m-0 flex list-none flex-col p-0" aria-label="Payments made">
      {payments.map((p) => (
        <li key={p.id} className="flex items-center gap-3 border-t border-line-soft py-2 text-body first:border-t-0">
          <span className="min-w-0 flex-1">
            <span className="block text-ink">{shortDate(p.date)}</span>
            <span className="block truncate text-caption text-ink-muted">{p.note ? `${p.note} · ` : ""}by {p.recordedBy}</span>
          </span>
          <span className="shrink-0 font-semibold text-ink tabular-nums">{naira(p.amount)}</span>
          {onRemove ? <IconButton icon="x" variant="ghost" label={`Remove the ${naira(p.amount)} payment on ${shortDate(p.date)}`} tooltip="Remove payment" onClick={() => onRemove(p)} /> : null}
        </li>
      ))}
    </ul>
  );
}
