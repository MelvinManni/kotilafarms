// Add an expense: once per clientId; two or more Sets can share one bill evenly
import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { isSectionedKey, SECTION_OF_KEY, SECTIONED_COPY } from "@/constants/expense-categories";
import type { Executor } from "@/db";
import { expenseCategories, expenses } from "@/db/schema";
import { unprocessable } from "@/server/errors";
import { createSharedExpense } from "@/server/services/expenses/create-shared";
import { insertExpense, type InsertMeta } from "@/server/services/expenses/insert";
import { requireSets } from "@/server/services/sets/require-sets";
import type { ExpenseCreate } from "@/schemas/expense";
import type { SessionUser } from "@/types/session";

// `manual`: typed on the expense form (or its outbox copy), so feed and health categories are refused
export type CreateMeta = { deviceId?: string | null; manual?: boolean };

export async function createExpense(db: Executor, input: ExpenseCreate, actor: SessionUser, meta: CreateMeta = {}) {
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(expenses).where(eq(expenses.clientId, input.clientId));
    if (existing) return { expense: existing, created: false };
    const [category] = await tx.select().from(expenseCategories).where(and(eq(expenseCategories.id, input.categoryId), isNull(expenseCategories.deletedAt)));
    if (!category) throw unprocessable("Choose a category.");
    if (meta.manual && isSectionedKey(category.key)) throw unprocessable(SECTIONED_COPY[SECTION_OF_KEY[category.key]]);
    if (input.capitalItem && !category.isCapitalEligible) throw unprocessable(`${category.name} can't be a capital item.`);
    const { enteredOfflineAt, setIds, ...rest } = input;
    // A blank description is saved as the category name
    const fields = { ...rest, description: rest.description?.trim() || category.name };
    const send: InsertMeta = { deviceId: meta.deviceId, enteredOfflineAt };
    if (setIds?.length) return createSharedExpense(tx, { ...fields, setIds }, actor, send);
    if (fields.setId) await requireSets(tx, [fields.setId]);
    const expense = await insertExpense(tx, fields, actor, send);
    return { expense, created: true };
  });
}
