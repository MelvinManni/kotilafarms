// Names for money, feed and health records in the activity log: "Emeka's contribution of ₦500,000 on 1 Oct"
import "server-only";
import { eq, inArray } from "drizzle-orm";
import type { Executor } from "@/db";
import { buyers, capitalEntries, cashReconciliations, expenseCategories, farmLoanPayments, farmLoans, feedPurchases, feedTypes, healthRecords, ingredientPurchases, otherSales, salePayments, sales, sets, setVaccines, shareholders } from "@/db/schema";
import { feedName } from "@/utils/format/feed-name";
import { naira } from "@/utils/format/naira";
import { shortDate } from "@/utils/format/dates";

export type Lookup = (db: Executor, ids: string[]) => Promise<[string, string][]>;

const day = (d: string) => shortDate(d, false);

export const MONEY_LOOKUPS: Record<string, Lookup> = {
  capital_entries: async (db, ids) =>
    (await db.select({ id: capitalEntries.id, name: shareholders.name, amount: capitalEntries.amount, date: capitalEntries.date }).from(capitalEntries).innerJoin(shareholders, eq(shareholders.id, capitalEntries.shareholderId)).where(inArray(capitalEntries.id, ids))).map((r) => [
      r.id,
      `${r.name}'s ${r.amount < 0 ? "withdrawal" : "contribution"} of ${naira(Math.abs(r.amount))} on ${day(r.date)}`,
    ]),
  farm_loans: async (db, ids) =>
    (await db.select({ id: farmLoans.id, lender: farmLoans.lender, amount: farmLoans.amount }).from(farmLoans).where(inArray(farmLoans.id, ids))).map((r) => [r.id, `the ${naira(r.amount)} loan from ${r.lender}`]),
  farm_loan_payments: async (db, ids) =>
    (await db.select({ id: farmLoanPayments.id, amount: farmLoanPayments.amount, date: farmLoanPayments.date, lender: farmLoans.lender }).from(farmLoanPayments).innerJoin(farmLoans, eq(farmLoans.id, farmLoanPayments.loanId)).where(inArray(farmLoanPayments.id, ids))).map((r) => [
      r.id,
      `a repayment of ${naira(r.amount)} to ${r.lender} on ${day(r.date)}`,
    ]),
  sale_payments: async (db, ids) =>
    (await db.select({ id: salePayments.id, amount: salePayments.amount, buyer: buyers.name }).from(salePayments).innerJoin(sales, eq(sales.id, salePayments.saleId)).innerJoin(buyers, eq(buyers.id, sales.buyerId)).where(inArray(salePayments.id, ids))).map((r) => [
      r.id,
      `a payment of ${naira(r.amount)} from ${r.buyer}`,
    ]),
  other_sales: async (db, ids) =>
    (await db.select({ id: otherSales.id, amount: otherSales.amount, n: sets.number }).from(otherSales).innerJoin(sets, eq(sets.id, otherSales.setId)).where(inArray(otherSales.id, ids))).map((r) => [r.id, `a manure sale of ${naira(r.amount)} from Set ${r.n}`]),
  cash_reconciliations: async (db, ids) =>
    (await db.select({ id: cashReconciliations.id, date: cashReconciliations.date }).from(cashReconciliations).where(inArray(cashReconciliations.id, ids))).map((r) => [r.id, `the cash count on ${day(r.date)}`]),
  feed_types: async (db, ids) => (await db.select({ id: feedTypes.id, kind: feedTypes.kind, brand: feedTypes.brand }).from(feedTypes).where(inArray(feedTypes.id, ids))).map((r) => [r.id, `the feed ${feedName(r)}`]),
  feed_purchases: async (db, ids) =>
    (await db.select({ id: feedPurchases.id, bags: feedPurchases.bags, kind: feedTypes.kind, brand: feedTypes.brand, total: feedPurchases.total }).from(feedPurchases).innerJoin(feedTypes, eq(feedTypes.id, feedPurchases.feedTypeId)).where(inArray(feedPurchases.id, ids))).map((r) => [
      r.id,
      `a buy of ${r.bags} bags of ${feedName(r)} (${naira(r.total)})`,
    ]),
  ingredient_purchases: async (db, ids) =>
    (await db.select({ id: ingredientPurchases.id, what: ingredientPurchases.ingredient, total: ingredientPurchases.total }).from(ingredientPurchases).where(inArray(ingredientPurchases.id, ids))).map((r) => [r.id, `a buy of ${r.what} (${naira(r.total)})`]),
  health_records: async (db, ids) =>
    (await db.select({ id: healthRecords.id, item: healthRecords.item, n: sets.number }).from(healthRecords).innerJoin(sets, eq(sets.id, healthRecords.setId)).where(inArray(healthRecords.id, ids))).map((r) => [r.id, `Set ${r.n}'s treatment with ${r.item}`]),
  set_vaccines: async (db, ids) =>
    (await db.select({ id: setVaccines.id, item: setVaccines.item, dose: setVaccines.doseNo, n: sets.number }).from(setVaccines).innerJoin(sets, eq(sets.id, setVaccines.setId)).where(inArray(setVaccines.id, ids))).map((r) => [
      r.id,
      `Set ${r.n}'s ${r.item} dose ${r.dose}`,
    ]),
  expense_categories: async (db, ids) => (await db.select({ id: expenseCategories.id, name: expenseCategories.name }).from(expenseCategories).where(inArray(expenseCategories.id, ids))).map((r) => [r.id, `the category ${r.name}`]),
};
