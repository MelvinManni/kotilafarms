// Farm loans page data: terms, the repayment schedule with each repayment's status, and the payments made
import type { LoanFrequency } from "@/constants/loan-frequencies";

export type InstallmentStatus = "paid" | "paid_late" | "part_paid" | "due_today" | "missed" | "upcoming";

// paid: how much of this repayment is covered by payments so far; owed = amount − paid
export type Installment = { no: number; dueOn: string; amount: number; paid: number; owed: number; status: InstallmentStatus };

export type LoanPosition = {
  installments: Installment[];
  total: number;
  paid: number;
  left: number;
  // Total to repay − amount borrowed
  interestCost: number;
  missed: { count: number; amount: number; oldest: string | null };
  next: Installment | null;
  paidOff: boolean;
};

export type FarmLoanPaymentRow = { id: string; date: string; amount: number; note: string | null; recordedBy: string };

export type FarmLoanRow = {
  id: string;
  version: number;
  lender: string;
  amount: number;
  receivedOn: string;
  annualRate: number;
  frequency: LoanFrequency;
  installment: number;
  installments: number;
  firstDueOn: string;
  note: string | null;
  // The farm day it was recorded in the app
  enteredOn: string;
  position: LoanPosition;
  payments: FarmLoanPaymentRow[];
};

export type FarmLoansPayload = {
  loans: FarmLoanRow[];
  totals: { borrowed: number; left: number; missedAmount: number; missedCount: number; dueIn30Days: number };
};
