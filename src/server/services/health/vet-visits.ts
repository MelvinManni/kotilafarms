// Vet visits: saved once per clientId; a cost becomes a Vet visits expense on the same Set or farm overhead; owners remove with a reason
import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type { Executor, Tx } from "@/db";
import { expenses, sets, users, vetVisits } from "@/db/schema";
import { entryWho, recordChange, recordCreate, type EntryMeta } from "@/server/audit";
import { deriveUuid } from "@/server/derive-uuid";
import { notFound, unprocessable } from "@/server/errors";
import { categoryIdByKey } from "@/server/services/expenses/category-by-key";
import { insertExpense } from "@/server/services/expenses/insert";
import type { VetVisitCreate } from "@/schemas/vet-visit";
import type { VetVisitRow } from "@/types/health";
import type { SessionUser } from "@/types/session";

// Never after today; a visit to a Set also never before the Set started
async function checkDay(tx: Tx, input: VetVisitCreate, today: string) {
  if (!input.setId) {
    if (input.date > today) throw unprocessable("The date can't be in the future.");
    return;
  }
  const [set] = await tx.select().from(sets).where(and(eq(sets.id, input.setId), isNull(sets.deletedAt)));
  if (!set) throw notFound("That Set");
  if (input.date < set.startDate || input.date > today) throw unprocessable("Choose a day between the Set's start and today.");
}

export async function createVetVisit(db: Executor, input: VetVisitCreate, actor: SessionUser, today: string, meta: Pick<EntryMeta, "deviceId"> = {}) {
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(vetVisits).where(eq(vetVisits.clientId, input.clientId));
    if (existing) return { visit: existing, created: false };
    await checkDay(tx, input, today);
    const setId = input.setId ?? null;
    const from = { deviceId: meta.deviceId, enteredOfflineAt: input.enteredOfflineAt };
    // The expense id comes from the visit's, so a resend can never make a second one
    const expense = input.cost
      ? await insertExpense(tx, { clientId: deriveUuid(input.clientId, "expense"), date: input.date, categoryId: await categoryIdByKey(tx, "vet"), description: `Vet visit · ${input.vetName}`, amount: input.cost, setId, overhead: input.overhead, capitalItem: false }, actor, from)
      : null;
    const [visit] = await tx
      .insert(vetVisits)
      .values({ clientId: input.clientId, setId, overhead: input.overhead, date: input.date, vetName: input.vetName, reason: input.reason?.trim() || null, findings: input.findings?.trim() || null, cost: input.cost || null, expenseId: expense?.id ?? null, createdBy: actor.id })
      .returning();
    await recordCreate(tx, "vet_visits", visit!.id, entryWho(actor.id, from));
    return { visit: visit!, created: true };
  });
}

export async function listVetVisits(db: Executor, setId?: string): Promise<VetVisitRow[]> {
  const rows = await db
    .select({ v: vetVisits, setNumber: sets.number, byName: users.name })
    .from(vetVisits)
    .leftJoin(sets, eq(sets.id, vetVisits.setId))
    .innerJoin(users, eq(users.id, vetVisits.createdBy))
    .where(and(isNull(vetVisits.deletedAt), setId ? eq(vetVisits.setId, setId) : undefined))
    .orderBy(desc(vetVisits.date), desc(vetVisits.createdAt));
  return rows.map(({ v, setNumber, byName }) => ({
    id: v.id, setId: v.setId, setNumber, overhead: v.overhead, date: v.date, vetName: v.vetName, reason: v.reason, findings: v.findings, cost: v.cost,
    by: { id: v.createdBy, name: byName }, createdAt: v.createdAt.toISOString(),
  }));
}

// Owners only (checked in the route): the visit and its expense stay, marked removed, with the reason
export async function removeVetVisit(db: Executor, id: string, reason: string, actor: SessionUser) {
  return db.transaction(async (tx) => {
    const deletedAt = new Date();
    // Only a visit not yet removed changes, so two removals at once audit it once and the second gets 404
    const [before] = await tx
      .update(vetVisits)
      .set({ deletedAt, version: sql`${vetVisits.version} + 1` })
      .where(and(eq(vetVisits.id, id), isNull(vetVisits.deletedAt)))
      .returning({ expenseId: vetVisits.expenseId });
    if (!before) throw notFound("That vet visit");
    const removal = { before: { deletedAt: null }, after: { deletedAt: deletedAt.toISOString() }, reason, userId: actor.id };
    await recordChange(tx, { table: "vet_visits", rowId: id, ...removal });
    if (!before.expenseId) return;
    // Its expense may already have been removed on its own
    const [gone] = await tx
      .update(expenses)
      .set({ deletedAt, version: sql`${expenses.version} + 1` })
      .where(and(eq(expenses.id, before.expenseId), isNull(expenses.deletedAt)))
      .returning({ id: expenses.id });
    if (gone) await recordChange(tx, { table: "expenses", rowId: gone.id, ...removal });
  });
}
