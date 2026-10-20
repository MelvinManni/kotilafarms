// Headline figures across every farm loan: left to pay, missed, due in the next 30 days
import { Figure } from "@/components/kotila/figure";
import { Panel } from "@/components/kotila/panel";
import type { FarmLoansPayload } from "@/types/farm-loan";
import { naira } from "@/utils/format/naira";

export function FarmLoansFigures({ totals: t, open }: { totals: FarmLoansPayload["totals"]; open: number }) {
  return (
    <Panel>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Figure label="Left to repay" value={naira(t.left)} sub={open === 1 ? "on 1 loan" : `on ${open} loans`} info="Every repayment still to make, interest included." />
        <Figure label="Missed" value={naira(t.missedAmount)} sub={t.missedCount === 1 ? "1 repayment" : `${t.missedCount} repayments`} tone={t.missedCount ? "alert" : undefined} />
        <Figure label="Due in 30 days" value={naira(t.dueIn30Days)} sub="not counting missed" />
        <Figure label="Borrowed" value={naira(t.borrowed)} sub="on loans not paid off" />
      </div>
    </Panel>
  );
}
