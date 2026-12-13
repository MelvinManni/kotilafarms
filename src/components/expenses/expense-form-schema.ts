// The expense sheet's values: attribution is "overhead", one Set id, or several Set ids sharing the bill
import * as z from "zod/mini";
import { OVERHEAD } from "@/constants/attribution";
import { text, whole } from "@/schemas/checks";
import { farmDateSchema } from "@/schemas/set";

export const expenseFormSchema = z.object({
  amount: z.number({ error: "Enter the amount." }).check(whole("Whole naira only."), z.positive("Enter the amount.")),
  categoryId: z.string().check(z.minLength(1, "Choose a category.")),
  // Optional: a blank one is saved as the category name
  description: text(200),
  attribution: z.array(z.string()).check(z.minLength(1, "Choose a Set or farm overhead before saving.")),
  date: farmDateSchema,
  capitalItem: z.boolean(),
  receiptKey: z.nullable(z.string()),
  reason: z.string(),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

// ["overhead"], [one Set id] or [two or more Set ids] → the API's setId + overhead (+ setIds) fields
export const attributionToApi = (attribution: string[]) =>
  attribution[0] === OVERHEAD ? { setId: null, overhead: true } : attribution.length > 1 ? { setId: null, overhead: false, setIds: attribution } : { setId: attribution[0] ?? null, overhead: false };
