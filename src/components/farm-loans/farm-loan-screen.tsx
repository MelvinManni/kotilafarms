"use client";
// /finance/loans/:id (owners): one farm loan's terms, where it stands, every repayment and every payment
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FarmLoanPaymentSheet } from "@/components/farm-loans/farm-loan-payment-sheet";
import { LoanPaymentsList } from "@/components/farm-loans/loan-payments-list";
import { LoanSchedule } from "@/components/farm-loans/loan-schedule";
import { Button } from "@/components/kotila/button";
import { Figure } from "@/components/kotila/figure";
import { Notice } from "@/components/kotila/notice";
import { Panel } from "@/components/kotila/panel";
import { RemoveWithReasonSheet } from "@/components/kotila/remove-with-reason-sheet";
import { PageHeader } from "@/components/layout/page-header";
import { useFarmLoans, useRemoveFarmLoan, useRemoveFarmLoanPayment } from "@/hooks/queries/use-farm-loans";
import { useOnline } from "@/hooks/use-online";
import type { FarmLoanPaymentRow } from "@/types/farm-loan";
import { longDate, shortDate } from "@/utils/format/dates";
import { loanTermsLine } from "@/utils/format/loan-terms";
import { naira } from "@/utils/format/naira";

type Open = { kind: "pay" | "remove-loan" } | { kind: "remove-payment"; payment: FarmLoanPaymentRow } | null;

export function FarmLoanScreen({ id }: { id: string }) {
  const router = useRouter();
  const online = useOnline();
  const data = useFarmLoans();
  const removeLoan = useRemoveFarmLoan();
  const removePayment = useRemoveFarmLoanPayment();
  const [open, setOpen] = useState<Open>(null);
  if (data.isError) return <Notice tone="alert" action={{ label: "Back to farm loans", href: "/finance/loans" }}>{data.error.message}</Notice>;
  if (!data.data) return <p className="text-body text-ink-muted max-lg:text-on-deep-muted">Opening the loan…</p>;
  const loan = data.data.loans.find((l) => l.id === id);
  if (!loan) return <Notice tone="alert" action={{ label: "Back to farm loans", href: "/finance/loans" }}>That loan wasn&apos;t found. It may have been removed.</Notice>;
  const p = loan.position;
  const close = () => setOpen(null);
  return (
    <>
      <PageHeader
        crumb="Farm loans"
        eyebrow={`received ${longDate(loan.receivedOn)}`}
        title={`Loan from ${loan.lender}`}
        actions={
          <>
            <Button href="/finance/loans" icon="finance">All farm loans</Button>
            <Button icon="x" onClick={() => setOpen({ kind: "remove-loan" })} disabled={!online}>Remove loan</Button>
            <Button variant="primary" icon="naira" onClick={() => setOpen({ kind: "pay" })} disabled={!online || p.paidOff}>Record a payment</Button>
          </>
        }
      />
      {online ? null : <Notice compact>You are offline. You can read this page, but changes need a connection.</Notice>}
      {p.missed.count ? (
        <Notice tone="alert" title={`${naira(p.missed.amount)} missed`}>
          {p.missed.count === 1 ? "One repayment is" : `${p.missed.count} repayments are`} past due, the oldest since {shortDate(p.missed.oldest!)}. Owners were emailed the morning after. Record the payment once it&apos;s made.
        </Notice>
      ) : p.paidOff ? <Notice tone="success" title="Paid off">Every repayment is in.</Notice> : null}
      <Panel title="Where it stands" subtitle={loanTermsLine(loan)}>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Figure label="Borrowed" value={naira(loan.amount)} />
          <Figure label="Total to repay" value={naira(p.total)} sub={`${naira(p.interestCost)} interest and charges`} />
          <Figure label="Paid so far" value={naira(p.paid)} sub={loan.payments.length === 1 ? "1 payment" : `${loan.payments.length} payments`} />
          <Figure label="Left to pay" value={naira(p.left)} sub={p.next ? `Next: ${naira(p.next.owed)} on ${shortDate(p.next.dueOn, false)}` : undefined} tone={p.missed.count ? "alert" : undefined} />
        </div>
        {loan.note ? <p className="m-0 text-body text-ink-2">{loan.note}</p> : null}
      </Panel>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Repayment schedule" subtitle="Payments settle the oldest repayment first.">
          <LoanSchedule installments={p.installments} />
        </Panel>
        <Panel title="Payments made" action={online && !p.paidOff ? { label: "Record a payment", onClick: () => setOpen({ kind: "pay" }) } : undefined}>
          <LoanPaymentsList payments={loan.payments} onRemove={online ? (payment) => setOpen({ kind: "remove-payment", payment }) : undefined} />
        </Panel>
      </div>
      {open?.kind === "pay" ? <FarmLoanPaymentSheet loan={loan} onClose={close} /> : null}
      {open?.kind === "remove-loan" ? (
        <RemoveWithReasonSheet title="Remove this loan?" description={`The ${naira(loan.amount)} loan from ${loan.lender} and its payments leave every total, and no more emails are sent about it. It stays in the activity log.`}
          confirm="Remove loan" pending={removeLoan.isPending} error={removeLoan.error} onClose={close}
          onRemove={(reason) => removeLoan.mutate({ id: loan.id, reason }, { onSuccess: () => router.push("/finance/loans") })} />
      ) : null}
      {open?.kind === "remove-payment" ? (
        <RemoveWithReasonSheet title="Remove this payment?" description={`${naira(open.payment.amount)} paid on ${shortDate(open.payment.date)}. The schedule is worked out again without it.`}
          confirm="Remove payment" pending={removePayment.isPending} error={removePayment.error} onClose={close}
          onRemove={(reason) => removePayment.mutate({ id: open.payment.id, reason }, { onSuccess: close })} />
      ) : null}
    </>
  );
}
