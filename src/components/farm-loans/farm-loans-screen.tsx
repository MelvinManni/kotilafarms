"use client";
// /finance/loans (owners): loans the farm took, what's left, what's missed, and recording a new one
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FarmLoanSheet } from "@/components/farm-loans/farm-loan-sheet";
import { FarmLoansFigures } from "@/components/farm-loans/farm-loans-figures";
import { FarmLoansTable } from "@/components/farm-loans/farm-loans-table";
import { FinanceTabs } from "@/components/finance/finance-tabs";
import { Button } from "@/components/kotila/button";
import { Notice } from "@/components/kotila/notice";
import { PageHeader } from "@/components/layout/page-header";
import { useFarmLoans } from "@/hooks/queries/use-farm-loans";
import { useOnline } from "@/hooks/use-online";
import { useCurrentUser } from "@/lib/auth/current-user";
import { shortDate } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";

export function FarmLoansScreen() {
  const role = useCurrentUser().role;
  const router = useRouter();
  const online = useOnline();
  const loans = useFarmLoans();
  const [adding, setAdding] = useState(false);
  const d = loans.data;
  const behind = d?.loans.filter((l) => l.position.missed.count) ?? [];
  return (
    <>
      <PageHeader eyebrow="Owners only" title="Farm loans" actions={<Button variant="primary" icon="plus" onClick={() => setAdding(true)} disabled={!online}>Record a loan</Button>} />
      <FinanceTabs active="farm-loans" role={role} />
      {loans.isError ? <Notice tone="alert">{loans.error.message}</Notice> : null}
      {behind.length ? (
        <Notice tone="alert" title={`${naira(d!.totals.missedAmount)} in missed repayments`}>
          {behind.map((l) => `${l.lender}: ${l.position.missed.count === 1 ? "1 repayment" : `${l.position.missed.count} repayments`} since ${shortDate(l.position.missed.oldest!, false)}`).join(". ")}. Owners get an email the morning after a repayment is missed.
        </Notice>
      ) : null}
      {d ? (
        <>
          {d.loans.length ? <FarmLoansFigures totals={d.totals} open={d.loans.filter((l) => !l.position.paidOff).length} /> : null}
          <FarmLoansTable loans={d.loans} onOpen={(l) => router.push(`/finance/loans/${l.id}`)} />
        </>
      ) : loans.isPending ? (
        <p className="text-body text-on-deep-muted lg:text-ink-muted">Opening farm loans…</p>
      ) : null}
      {adding ? <FarmLoanSheet onClose={() => setAdding(false)} /> : null}
    </>
  );
}
