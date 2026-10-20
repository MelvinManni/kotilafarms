// A farm loan's repayments in order: number, due day, amount, what's still owed and the status
import { Tag } from "@/components/kotila/tag";
import { INSTALLMENT_STATUS } from "@/constants/installment-status";
import type { Installment } from "@/types/farm-loan";
import { shortDate } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";

export function LoanSchedule({ installments }: { installments: Installment[] }) {
  return (
    <ol className="m-0 flex list-none flex-col p-0" aria-label="Repayment schedule">
      {installments.map((i) => {
        const s = INSTALLMENT_STATUS[i.status];
        return (
          <li key={i.no} className="flex items-center gap-3 border-t border-line-soft py-2.5 text-body first:border-t-0">
            <span className="w-8 shrink-0 text-caption font-semibold text-ink-muted">{i.no}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-ink">{shortDate(i.dueOn)}</span>
              {i.owed > 0 && i.paid > 0 ? <span className="block text-caption text-ink-muted">{naira(i.owed)} still owed</span> : null}
            </span>
            <span className="shrink-0 font-semibold text-ink tabular-nums">{naira(i.amount)}</span>
            <span className="w-22 shrink-0 text-right"><Tag tone={s.tone}>{s.label}</Tag></span>
          </li>
        );
      })}
    </ol>
  );
}
