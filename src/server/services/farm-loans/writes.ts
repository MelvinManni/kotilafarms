// Owner writes on farm loans: record a loan, record a payment, remove either with a reason — once per clientId, audited
import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { Executor, Tx } from "@/db";
import { farmLoanPayments, farmLoans } from "@/db/schema";
import { recordChange, recordCreate } from "@/server/audit";
import { notFound, unprocessable } from "@/server/errors";
import type { FarmLoanCreate, FarmLoanPaymentCreate } from "@/schemas/farm-loan";
import type { SessionUser } from "@/types/session";
import { naira } from "@/utils/format/naira";

async function liveLoan(db: Executor, id: string) {
  const [row] = await db.select().from(farmLoans).where(and(eq(farmLoans.id, id), isNull(farmLoans.deletedAt)));
  if (!row) throw notFound("That loan");
  return row;
}

export async function addFarmLoan(db: Executor, input: FarmLoanCreate, actor: SessionUser, today: string) {
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(farmLoans).where(eq(farmLoans.clientId, input.clientId));
    if (existing) return existing;
    if (input.receivedOn > today) throw unprocessable("The money can't come in after today.");
    const [row] = await tx.insert(farmLoans).values({ ...input, note: input.note ?? null, createdBy: actor.id }).returning();
    await recordCreate(tx, "farm_loans", row!.id, { userId: actor.id });
    return row!;
  });
}

export async function addFarmLoanPayment(db: Executor, loanId: string, input: FarmLoanPaymentCreate, actor: SessionUser, today: string) {
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(farmLoanPayments).where(eq(farmLoanPayments.clientId, input.clientId));
    if (existing) return existing;
    // Lock the loan so two payments at once can't both pass the balance check
    const [loan] = await tx.select().from(farmLoans).where(and(eq(farmLoans.id, loanId), isNull(farmLoans.deletedAt))).for("update");
    if (!loan) throw notFound("That loan");
    if (input.date > today) throw unprocessable("The date can't be in the future.");
    if (input.date < loan.receivedOn) throw unprocessable("The payment can't be before the money came in.");
    const [{ paid }] = (await tx
      .select({ paid: sql<number>`coalesce(sum(${farmLoanPayments.amount}), 0)::bigint`.mapWith(Number) })
      .from(farmLoanPayments)
      .where(and(eq(farmLoanPayments.loanId, loanId), isNull(farmLoanPayments.deletedAt)))) as [{ paid: number }];
    const left = loan.installment * loan.installments - paid;
    if (input.amount > left) throw unprocessable(left > 0 ? `That's more than is left to pay (${naira(left)}).` : "This loan is already paid off.");
    const [row] = await tx.insert(farmLoanPayments).values({ ...input, loanId, note: input.note ?? null, createdBy: actor.id }).returning();
    await recordCreate(tx, "farm_loan_payments", row!.id, { userId: actor.id });
    return row!;
  });
}

async function softDelete(tx: Tx, table: typeof farmLoans | typeof farmLoanPayments, name: string, id: string, reason: string, actor: SessionUser) {
  const deletedAt = new Date();
  await tx.update(table).set({ deletedAt, version: sql`${table.version} + 1` }).where(eq(table.id, id));
  await recordChange(tx, { table: name, rowId: id, before: { deletedAt: null }, after: { deletedAt: deletedAt.toISOString() }, reason, userId: actor.id });
}

export async function removeFarmLoan(db: Executor, id: string, reason: string, actor: SessionUser) {
  return db.transaction(async (tx) => {
    await liveLoan(tx, id);
    await softDelete(tx, farmLoans, "farm_loans", id, reason, actor);
  });
}

export async function removeFarmLoanPayment(db: Executor, id: string, reason: string, actor: SessionUser) {
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(farmLoanPayments).where(and(eq(farmLoanPayments.id, id), isNull(farmLoanPayments.deletedAt)));
    if (!row) throw notFound("That payment");
    await softDelete(tx, farmLoanPayments, "farm_loan_payments", id, reason, actor);
  });
}
