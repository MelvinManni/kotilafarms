// Farm loan terms: when each repayment falls due, and the even repayment that clears a loan at its yearly rate
import type { LoanFrequency } from "@/constants/loan-frequencies";
import { addDays } from "@/utils/dates/add-days";
import { addMonths } from "@/utils/dates/add-months";

export const PERIODS_PER_YEAR: Record<LoanFrequency, number> = { weekly: 52, monthly: 12, quarterly: 4 };

// Repayment k counts from the first due day, so a short month never drifts later ones
export function dueDates(firstDueOn: string, frequency: LoanFrequency, count: number): string[] {
  return Array.from({ length: count }, (_, k) =>
    frequency === "weekly" ? addDays(firstDueOn, 7 * k) : addMonths(firstDueOn, frequency === "quarterly" ? 3 * k : k),
  );
}

// Even repayment = P × r ÷ (1 − (1 + r)^−n), r the rate per period; rounded up to whole naira
export function evenRepayment(principal: number, annualRate: number, frequency: LoanFrequency, count: number): number {
  if (principal <= 0 || count <= 0) return 0;
  const r = annualRate / PERIODS_PER_YEAR[frequency];
  if (r === 0) return Math.ceil(principal / count);
  return Math.ceil((principal * r) / (1 - (1 + r) ** -count));
}
