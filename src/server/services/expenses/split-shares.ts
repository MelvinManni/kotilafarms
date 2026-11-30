// Every Set's share of each shared bill, keyed by the group id
import "server-only";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import type { Executor } from "@/db";
import { expenses, sets } from "@/db/schema";
import type { ExpenseSplit } from "@/types/expense";

export async function splitShares(db: Executor, groupIds: string[]): Promise<Map<string, ExpenseSplit>> {
  const out = new Map<string, ExpenseSplit>();
  if (!groupIds.length) return out;
  const rows = await db
    .select({ group: expenses.splitGroupId, number: sets.number, amount: expenses.amount })
    .from(expenses)
    .innerJoin(sets, eq(sets.id, expenses.setId))
    .where(and(inArray(expenses.splitGroupId, groupIds), isNull(expenses.deletedAt)))
    .orderBy(asc(sets.number));
  for (const r of rows) {
    const split = out.get(r.group!) ?? { sets: [], total: 0 };
    split.sets.push(r.number);
    split.total += r.amount;
    out.set(r.group!, split);
  }
  return out;
}
