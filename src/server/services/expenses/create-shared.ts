// One bill shared by several Sets: one row per Set, split evenly, all in one group, saved once per clientId
import "server-only";
import { asc, eq } from "drizzle-orm";
import type { Tx } from "@/db";
import { expenses, sets } from "@/db/schema";
import { deriveUuid } from "@/server/derive-uuid";
import { insertExpense, type ExpenseValues, type InsertMeta } from "@/server/services/expenses/insert";
import { requireSets } from "@/server/services/sets/require-sets";
import type { SessionUser } from "@/types/session";
import { splitAmount } from "@/utils/metrics/split-amount";

type SharedInput = Omit<ExpenseValues, "splitGroupId"> & { setIds: string[] };

export async function createSharedExpense(tx: Tx, input: SharedInput, actor: SessionUser, meta: InsertMeta) {
  // Sent again: the same rows come back, in Set order
  const saved = await tx.select({ e: expenses }).from(expenses).innerJoin(sets, eq(sets.id, expenses.setId)).where(eq(expenses.splitGroupId, input.clientId)).orderBy(asc(sets.number));
  if (saved.length) return { expense: saved[0]!.e, created: false, rows: saved.map((r) => r.e) };
  const chosen = await requireSets(tx, input.setIds);
  const shares = splitAmount(input.amount, chosen.length);
  const { setIds, ...fields } = input;
  const rows = [];
  for (const [i, set] of chosen.entries()) {
    // Each row's id is derived from the group id and the Set, so a resend can't add a second row
    rows.push(await insertExpense(tx, { ...fields, clientId: deriveUuid(input.clientId, set.id), setId: set.id, overhead: false, amount: shares[i]!, splitGroupId: input.clientId }, actor, meta));
  }
  return { expense: rows[0]!, created: true, rows };
}
