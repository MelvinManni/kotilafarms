// A vet visit: which Set or the whole farm, the vet's name, and optional reason, findings and cost
import * as z from "zod/mini";
import { text, whole } from "@/schemas/checks";
import { removeWithReasonSchema } from "@/schemas/farm-loan";
import { farmDateSchema } from "@/schemas/set";

type Attribution = { setId?: string | null; overhead?: boolean };

export const vetVisitCreateSchema = z
  .object({
    clientId: z.uuid(),
    setId: z.optional(z.nullable(z.uuid())),
    overhead: z._default(z.boolean(), false),
    date: farmDateSchema,
    vetName: text(80, { length: 2, message: "Who was the vet?" }),
    reason: z.optional(z.nullable(text(300))),
    findings: z.optional(z.nullable(text(1000))),
    cost: z.optional(z.nullable(z.number().check(whole("Whole naira only."), z.gte(0)))),
    enteredOfflineAt: z.optional(z.iso.datetime()),
  })
  // One Set or the whole farm, never neither, never both
  .check(z.refine<Attribution>((v) => Boolean(v.setId) !== Boolean(v.overhead), { message: "Choose the Set they came for, or the whole farm.", path: ["setId"] }));

// Removing needs a reason, the same rule as removing a loan
export const vetVisitRemoveSchema = removeWithReasonSchema;

export type VetVisitCreateInput = z.input<typeof vetVisitCreateSchema>;
export type VetVisitCreate = z.output<typeof vetVisitCreateSchema>;
