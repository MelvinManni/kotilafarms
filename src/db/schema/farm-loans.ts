// Loans the farm took (bank, cooperative, anyone outside the register), their repayment terms, and each payment
import { sql } from "drizzle-orm";
import { check, index, integer, numeric, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { commonColumns } from "@/db/schema/_common";
import { farmDay, money } from "@/db/schema/_columns";
import type { LoanFrequency } from "@/constants/loan-frequencies";

export const farmLoans = pgTable(
  "farm_loans",
  {
    ...commonColumns("farm_loans"),
    lender: text().notNull(),
    amount: money().notNull(),
    receivedOn: farmDay().notNull(),
    // Per year, as a ratio: 0.24 = 24%
    annualRate: numeric({ precision: 6, scale: 4, mode: "number" }).notNull(),
    frequency: text().$type<LoanFrequency>().notNull(),
    // Each repayment, and how many there are
    installment: money().notNull(),
    installments: integer().notNull(),
    firstDueOn: farmDay().notNull(),
    note: text(),
  },
  (t) => [
    check("farm_loans_amount_positive", sql`${t.amount} > 0`),
    check("farm_loans_installment_positive", sql`${t.installment} > 0`),
    check("farm_loans_installments_range", sql`${t.installments} between 1 and 600`),
    check("farm_loans_rate_range", sql`${t.annualRate} >= 0 and ${t.annualRate} <= 5`),
    check("farm_loans_known_frequency", sql`${t.frequency} in ('weekly','monthly','quarterly')`),
    check("farm_loans_first_due_after_received", sql`${t.firstDueOn} >= ${t.receivedOn}`),
  ],
);

export const farmLoanPayments = pgTable(
  "farm_loan_payments",
  {
    ...commonColumns("farm_loan_payments"),
    loanId: uuid()
      .notNull()
      .references(() => farmLoans.id),
    date: farmDay().notNull(),
    amount: money().notNull(),
    note: text(),
  },
  (t) => [index("farm_loan_payments_loan").on(t.loanId), check("farm_loan_payments_positive", sql`${t.amount} > 0`)],
);
