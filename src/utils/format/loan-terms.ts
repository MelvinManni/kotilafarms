// "₦94,560 a month for 12 months at 24% a year"
import { FREQUENCY_PER, type LoanFrequency } from "@/constants/loan-frequencies";
import { naira } from "@/utils/format/naira";

const PERIOD: Record<LoanFrequency, [string, string]> = { weekly: ["week", "weeks"], monthly: ["month", "months"], quarterly: ["quarter", "quarters"] };

export function repaymentLine(l: { installment: number; installments: number; frequency: LoanFrequency }): string {
  const [one, many] = PERIOD[l.frequency];
  return `${naira(l.installment)} ${FREQUENCY_PER[l.frequency]} for ${l.installments} ${l.installments === 1 ? one : many}`;
}

// 0.24 → "24%", 0.245 → "24.5%"
export function yearlyRate(rate: number): string {
  return `${Number((rate * 100).toFixed(2))}%`;
}

export function loanTermsLine(l: { installment: number; installments: number; frequency: LoanFrequency; annualRate: number }): string {
  return `${repaymentLine(l)} at ${yearlyRate(l.annualRate)} a year`;
}
