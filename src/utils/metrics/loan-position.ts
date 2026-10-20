// Where a farm loan stands: payments fill repayments oldest first; a repayment past its day and not covered is missed
import type { LoanFrequency } from "@/constants/loan-frequencies";
import type { Installment, InstallmentStatus, LoanPosition } from "@/types/farm-loan";
import { dueDates } from "@/utils/metrics/loan-terms";

export type LoanTerms = { amount: number; frequency: LoanFrequency; installment: number; installments: number; firstDueOn: string };
export type LoanPayment = { date: string; amount: number };

function statusOf(dueOn: string, cumulative: number, paid: number, owed: number, paidByDue: number, today: string): InstallmentStatus {
  if (owed === 0) return paidByDue >= cumulative ? "paid" : "paid_late";
  if (dueOn < today) return "missed";
  if (dueOn === today) return "due_today";
  return paid > 0 ? "part_paid" : "upcoming";
}

export function loanPosition(terms: LoanTerms, payments: LoanPayment[], today: string): LoanPosition {
  const paidTotal = payments.reduce((a, p) => a + p.amount, 0);
  const paidBy = (day: string) => payments.filter((p) => p.date <= day).reduce((a, p) => a + p.amount, 0);
  const installments: Installment[] = dueDates(terms.firstDueOn, terms.frequency, terms.installments).map((dueOn, k) => {
    const before = k * terms.installment;
    const cumulative = before + terms.installment;
    const paid = Math.min(terms.installment, Math.max(0, paidTotal - before));
    const owed = terms.installment - paid;
    return { no: k + 1, dueOn, amount: terms.installment, paid, owed, status: statusOf(dueOn, cumulative, paid, owed, paidBy(dueOn), today) };
  });
  const total = terms.installment * terms.installments;
  const missed = installments.filter((i) => i.status === "missed");
  return {
    installments,
    total,
    paid: paidTotal,
    left: Math.max(0, total - paidTotal),
    interestCost: total - terms.amount,
    missed: { count: missed.length, amount: missed.reduce((a, i) => a + i.owed, 0), oldest: missed[0]?.dueOn ?? null },
    next: installments.find((i) => i.owed > 0 && i.status !== "missed") ?? null,
    paidOff: paidTotal >= total,
  };
}
