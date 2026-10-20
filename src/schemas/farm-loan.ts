// Loans the farm took and the payments made on them (owners only; never queued offline)
import * as z from "zod/mini";
import { LOAN_FREQUENCIES } from "@/constants/loan-frequencies";
import { text, whole } from "@/schemas/checks";
import { farmDateSchema } from "@/schemas/set";

const naira = (what: string) => z.number({ error: `Enter ${what}.` }).check(whole("Whole naira only."), z.positive(`Enter ${what}.`));

export const farmLoanCreateSchema = z
  .object({
    clientId: z.uuid(),
    lender: text(120, { length: 2, message: "Who lent the money?" }),
    amount: naira("the amount borrowed"),
    receivedOn: farmDateSchema,
    // A ratio: 0.24 = 24% a year
    annualRate: z.number({ error: "Enter the interest a year." }).check(z.gte(0, "Interest can't be below 0%."), z.lte(5, "Interest can't be above 500% a year.")),
    frequency: z.enum(LOAN_FREQUENCIES, { error: "How often is it repaid?" }),
    installment: naira("each repayment"),
    installments: z.number({ error: "How many repayments?" }).check(whole("Whole repayments only."), z.positive("How many repayments?"), z.lte(600, "That's more than 600 repayments.")),
    firstDueOn: farmDateSchema,
    note: z.optional(z.nullable(text(300))),
  })
  .check(
    z.refine((v) => v.firstDueOn >= v.receivedOn, { message: "The first repayment can't be before the money came in.", path: ["firstDueOn"] }),
    z.refine((v) => v.installment * v.installments >= v.amount, { message: "The repayments add up to less than was borrowed.", path: ["installment"] }),
  );

export const farmLoanPaymentCreateSchema = z.object({
  clientId: z.uuid(),
  date: farmDateSchema,
  amount: naira("the amount paid"),
  note: z.optional(z.nullable(text(300))),
});

// Removing a loan or a payment entered by mistake
export const removeWithReasonSchema = z.object({ reason: text(300, { length: 3, message: "Say why it's being removed." }) });

export type FarmLoanCreate = z.output<typeof farmLoanCreateSchema>;
export type FarmLoanPaymentCreate = z.output<typeof farmLoanPaymentCreateSchema>;
export type RemoveWithReason = z.output<typeof removeWithReasonSchema>;
