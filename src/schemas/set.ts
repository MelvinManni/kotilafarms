// Starting a Set and changing its stage, shared by the form and the API
import * as z from "zod/mini";
import { text, whole } from "@/schemas/checks";

export const farmDateSchema = z.iso.date({ error: "Choose a date." });

export const setCreateSchema = z.object({
  clientId: z.uuid(),
  name: z.optional(text(60)),
  pen: z.optional(z.nullable(text(40))),
  startDate: farmDateSchema,
  intake: z.number({ error: "How many day-olds arrived?" }).check(whole(), z.positive("How many day-olds arrived?")),
  dayOldSupplier: z.optional(z.nullable(text(120))),
  // Optional: with no price (or 0) no day-olds expense is saved
  dayOldUnitCost: z.optional(z.nullable(z.number({ error: "Enter the price per day-old." }).check(whole("Whole naira only."), z.gte(0, "Enter the price per day-old.")))),
});

export const setStatusSchema = z.object({
  status: z.enum(["brooding", "growing", "selling", "closed"]),
  closedOn: z.optional(farmDateSchema),
});

// Highest Set number allowed; keeps the number sequence far from its limit
export const MAX_SET_NUMBER = 9999;

export const setNumberSchema = z.object({
  number: z
    .number({ error: "Enter the Set number." })
    .check(whole(), z.gte(1, "A Set number can't be below 1."), z.lte(MAX_SET_NUMBER, `A Set number can't be above ${MAX_SET_NUMBER}.`)),
});

export type SetCreateInput = z.infer<typeof setCreateSchema>;
export type SetStatusInput = z.infer<typeof setStatusSchema>;
export type SetNumberInput = z.infer<typeof setNumberSchema>;
