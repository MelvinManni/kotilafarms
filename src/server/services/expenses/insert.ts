// Insert one expense row with its audit row; a matching expense entered separately is flagged as a likely repeat
import "server-only";
import { and, eq, isNull, ne } from "drizzle-orm";
import type { Tx } from "@/db";
import { expenses } from "@/db/schema";
import { recordCreate } from "@/server/audit";
import type { ExpenseCreate } from "@/schemas/expense";
import type { SessionUser } from "@/types/session";

// The description is always filled in by here (create.ts falls back to the category name)
export type ExpenseValues = Omit<ExpenseCreate, "enteredOfflineAt" | "setIds" | "description"> & { description: string; splitGroupId?: string | null };
export type InsertMeta = { deviceId?: string | null; enteredOfflineAt?: string };

export async function insertExpense(tx: Tx, values: ExpenseValues, actor: SessionUser, meta: InsertMeta) {
  // Same day, category, amount and Set (or both overhead), entered separately: probably the same spend twice
  const [twin] = await tx
    .select({ id: expenses.id })
    .from(expenses)
    .where(
      and(
        isNull(expenses.deletedAt),
        eq(expenses.date, values.date),
        eq(expenses.categoryId, values.categoryId),
        eq(expenses.amount, values.amount),
        values.setId ? eq(expenses.setId, values.setId) : eq(expenses.overhead, true),
        ne(expenses.clientId, values.clientId),
      ),
    )
    .limit(1);
  const [expense] = await tx
    .insert(expenses)
    .values({ ...values, paidByUserId: values.paidByUserId ?? actor.id, createdBy: actor.id, possibleDuplicateOf: twin?.id ?? null })
    .returning();
  await recordCreate(tx, "expenses", expense!.id, { userId: actor.id, deviceId: meta.deviceId, enteredOfflineAt: meta.enteredOfflineAt ? new Date(meta.enteredOfflineAt) : null });
  return expense!;
}
