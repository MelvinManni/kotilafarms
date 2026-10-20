// Every loan the farm took: lender, amount, terms, next repayment, what's left and its status; select one to open it
import { LedgerTable } from "@/components/kotila/ledger-table";
import { Panel } from "@/components/kotila/panel";
import type { FarmLoanRow } from "@/types/farm-loan";
import { loanTag } from "@/utils/farm-loans/loan-tag";
import { naira } from "@/utils/format/naira";
import { shortDate } from "@/utils/format/dates";
import { repaymentLine, yearlyRate } from "@/utils/format/loan-terms";

const columns = [
  { key: "lender", label: "Lender" },
  { key: "amount", label: "Borrowed", align: "right" as const },
  { key: "repay", label: "Repayment" },
  { key: "next", label: "Next due" },
  { key: "left", label: "Left to pay", align: "right" as const },
  { key: "status", label: "Status" },
];

export function FarmLoansTable({ loans, onOpen }: { loans: FarmLoanRow[]; onOpen: (l: FarmLoanRow) => void }) {
  const rows = loans.map((l) => {
    const next = l.position.next;
    return {
      id: l.id,
      lender: { value: l.lender, sub: `Received ${shortDate(l.receivedOn)}` },
      amount: naira(l.amount),
      repay: { value: repaymentLine(l), sub: `${yearlyRate(l.annualRate)} interest a year` },
      next: next ? { value: shortDate(next.dueOn), sub: naira(next.owed) } : { value: "—", tone: "muted" as const },
      left: { value: naira(l.position.left), tone: l.position.missed.count ? ("alert" as const) : undefined },
      status: { tag: loanTag(l.position) },
    };
  });
  return (
    <Panel flush title="Loans the farm took" subtitle="Select a loan to see its schedule or record a payment." info="Payments settle the oldest repayment first. A repayment not covered by its due day counts as missed.">
      {rows.length ? (
        <LedgerTable caption="Loans the farm took" columns={columns} rows={rows} filters={[{ key: "status", label: "Status" }]} onRowClick={(r) => onOpen(loans.find((l) => l.id === r.id)!)} />
      ) : (
        <p className="m-0 px-6 pb-5 text-body text-ink-muted">No farm loans yet. Record a loan from a bank or lender, with how it&apos;s repaid.</p>
      )}
    </Panel>
  );
}
