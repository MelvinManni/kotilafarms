// Change a sale: amounts must still agree and not be overpaid; the Set, its live birds and the buyer are checked again; late changes need a reason
import "server-only";
import { and, eq, isNull, sql, sum } from "drizzle-orm";
import type { Executor, Tx } from "@/db";
import { buyers, salePayments, sales, sets } from "@/db/schema";
import { recordChange } from "@/server/audit";
import { conflict, notFound, unprocessable } from "@/server/errors";
import { setTotals } from "@/server/services/sets/aggregates";
import type { SaleEdit } from "@/schemas/sale";
import type { SessionUser } from "@/types/session";
import { liveBirds } from "@/utils/metrics/birds";
import { saleAmountsAgree } from "@/utils/metrics/sale-amounts";

type Sale = typeof sales.$inferSelect;

// Changing any of these after the day needs a reason
const NEEDS_REASON = ["birds", "pricePerBird", "total", "paidAtSale", "deposit", "setId", "buyerId", "date"] as const;
const ON_SET = ["setId", "birds", "date"] as const;

export async function editSale(db: Executor, id: string, input: SaleEdit, actor: SessionUser, today: string) {
  return db.transaction(async (tx) => {
    const [before] = await tx.select().from(sales).where(and(eq(sales.id, id), isNull(sales.deletedAt)));
    if (!before) throw notFound("That sale");
    if (before.version !== input.baseVersion) throw conflict("Someone changed this sale since you opened it. Reload, then try again.");
    const { baseVersion, reason, ...changes } = input;
    const after = { ...before, ...changes };
    const changed = (keys: readonly (keyof typeof changes)[]) => keys.some((k) => changes[k] !== undefined && changes[k] !== before[k]);
    if (!saleAmountsAgree(after.birds, after.pricePerBird, after.total)) throw unprocessable("Birds × price per bird doesn't match the total.");
    const [paidLater] = await tx.select({ n: sum(salePayments.amount).mapWith(Number) }).from(salePayments).where(and(eq(salePayments.saleId, id), isNull(salePayments.deletedAt)));
    if (after.deposit + after.paidAtSale + (paidLater?.n ?? 0) > after.total) throw unprocessable("More is paid than the sale total.");
    if (changed(["buyerId"])) await requireBuyer(tx, after.buyerId);
    if (changed(ON_SET)) await checkSet(tx, before, after);
    if (before.date < today && changed(NEEDS_REASON) && !reason?.trim()) throw unprocessable("Say why you're changing this sale after the day.");
    await tx.update(sales).set({ ...changes, version: sql`${sales.version} + 1` }).where(eq(sales.id, id));
    await recordChange(tx, { table: "sales", rowId: id, before, after: changes, reason: reason ?? null, userId: actor.id });
  });
}

async function requireBuyer(tx: Tx, buyerId: string) {
  const [buyer] = await tx.select({ id: buyers.id }).from(buyers).where(and(eq(buyers.id, buyerId), isNull(buyers.deletedAt)));
  if (!buyer) throw unprocessable("That buyer wasn't found. Choose another.");
}

// The Set must exist, the sale can't be before it started, and its birds must still be on the books
async function checkSet(tx: Tx, before: Sale, after: Sale) {
  const [set] = await tx.select().from(sets).where(and(eq(sets.id, after.setId), isNull(sets.deletedAt)));
  if (!set) throw unprocessable("That Set wasn't found. Choose another.");
  if (after.date < set.startDate) throw unprocessable(`Set ${set.number} started on ${set.startDate}, after this sale.`);
  const totals = (await setTotals(tx, [set.id])).get(set.id)!;
  // This sale's own birds don't count against it when it stays on the same Set
  const soldByOthers = totals.sold - (before.setId === set.id ? before.birds : 0);
  const live = liveBirds(set.intake, totals.deaths, soldByOthers);
  if (after.birds > live) throw unprocessable(`Set ${set.number} has only ${live} live ${live === 1 ? "bird" : "birds"} on the books before this sale.`);
}
