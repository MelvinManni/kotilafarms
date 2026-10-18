// One shareholder's figures: shares and ownership, money in, money out, net, loans still owed to them
import { Figure } from "@/components/kotila/figure";
import type { ShareholderDetail } from "@/types/capital";
import { count } from "@/utils/format/count";
import { naira } from "@/utils/format/naira";
import { pct } from "@/utils/format/percent";

export function ShareholderFigures({ d }: { d: ShareholderDetail }) {
  const s = d.shareholder;
  const open = d.loans.filter((l) => !l.repaidOn).length;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-xl border border-line bg-surface px-5 py-5 sm:px-6 lg:grid-cols-5">
      <Figure label="Shares" value={count(s.shares)} sub={s.removedOn ? "no longer counted" : `${pct(s.ownership, 2)} of the company`} info="Ownership comes from the share register. Money in or out does not change it." />
      <Figure label="Put in" value={naira(s.contributed)} />
      <Figure label="Taken out" value={naira(s.withdrawn)} />
      <Figure label="Net position" value={naira(s.net)} info="Money put in, less money taken out." />
      <Figure label="Loans owed to them" value={naira(d.loansOutstanding)} sub={open ? `${open} ${open === 1 ? "loan" : "loans"} not repaid` : "nothing owed"} tone={d.loansOutstanding ? "owed" : undefined} />
    </div>
  );
}
