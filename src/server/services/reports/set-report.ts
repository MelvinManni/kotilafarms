// Everything the Set report shows, for one Set or several added together (deaths by week for one Set only)
import "server-only";
import { and, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import type { Executor } from "@/db";
import { dailyLogs, expenseCategories, expenses, feedTypes, sales } from "@/db/schema";
import { pnlFor } from "@/server/services/finance/pnl";
import { saleRows } from "@/server/services/sales/rows";
import { deathsByDay, setTotals } from "@/server/services/sets/aggregates";
import { listWeights } from "@/server/services/weights";
import { eachQuery, queries } from "@/server/queries";
import type { SetReportPayload } from "@/types/report";
import { liveBirds } from "@/utils/metrics/birds";
import { setShareOf } from "@/utils/metrics/expense-share";
import { toKg } from "@/utils/metrics/feed-stock";
import { latestPerDay } from "@/utils/metrics/growth-summary";
import { groupByMonth } from "@/utils/metrics/series/group-by-month";
import { groupByWeek } from "@/utils/metrics/series/group-by-week";
import { monthWindow } from "@/utils/metrics/series/month-window";
import { setPerformance } from "@/utils/metrics/set-performance";

const LARGEST = 7;

// charts: false skips deaths by week and spend by month (Compare Sets draws its own and doesn't need them)
export async function setReportFor(db: Executor, setIds: string[], today: string, { charts = true }: { charts?: boolean } = {}): Promise<SetReportPayload> {
  const money = await pnlFor(db, setIds);
  const one = setIds.length === 1;
  const [totals, logs, spent, unpaid, weights, deathRows] = await queries(db, [
    () => setTotals(db, setIds),
    () => db.select({ qty: dailyLogs.feedQty, unit: dailyLogs.feedUnit, kgPerBag: feedTypes.kgPerBag }).from(dailyLogs).innerJoin(feedTypes, eq(feedTypes.id, dailyLogs.feedTypeId)).where(and(inArray(dailyLogs.setId, setIds), isNull(dailyLogs.deletedAt), isNotNull(dailyLogs.feedQty))),
    () => db.select({ date: expenses.date, description: expenses.description, category: expenseCategories.name, amount: expenses.amount, capital: expenses.capitalItem, spread: expenses.spreadOverSets }).from(expenses).innerJoin(expenseCategories, eq(expenseCategories.id, expenses.categoryId)).where(and(inArray(expenses.setId, setIds), isNull(expenses.deletedAt))).orderBy(desc(expenses.amount)),
    () => saleRows(db, [inArray(sales.setId, setIds)], today),
    () => eachQuery(db, setIds, (id) => listWeights(db, id)),
    () => (one && charts ? deathsByDay(db, setIds) : null),
  ]);
  const deaths = setIds.reduce((a, id) => a + totals.get(id)!.deaths, 0);
  const live = liveBirds(money.intake, deaths, money.birdsSold);
  const closed = money.sets.every((s) => s.status === "closed");
  // Weight at sale: the average of each Set's latest sample
  const latest = weights.map((w) => latestPerDay(w.samples).at(-1)).filter((s) => s !== undefined);
  const saleWeight = latest.length ? { averageGrams: Math.round(latest.reduce((a, s) => a + s.averageGrams, 0) / latest.length), day: Math.max(...latest.map((s) => s.ageDays)) } : null;
  const feedKg = logs.reduce((a, l) => a + toKg({ qty: l.qty!, unit: l.unit }, l.kgPerBag), 0);
  const feedSpend = money.byCategory.find((c) => c.label === "Feed")?.value ?? 0;
  const period = { from: money.sets.map((s) => s.startDate).sort()[0]!, to: closed ? money.sets.map((s) => s.closedOn!).sort().at(-1)! : null };
  const chartMonths = monthWindow(period.from, period.to ?? today, spent.map((e) => e.date));
  return {
    ...money,
    prepared: today,
    period,
    deaths,
    liveBirds: live,
    saleWeight,
    performance: { feedKg: Math.round(feedKg), feedSpend, ...setPerformance({ feedKg, birdsSold: money.birdsSold, liveBirds: live, averageGrams: saleWeight?.averageGrams ?? null, feedSpend, closed }) },
    growth: one ? { samples: latestPerDay(weights[0]!.samples).map((s) => ({ day: s.ageDays, grams: s.averageGrams })), standard: weights[0]!.standard } : null,
    deathsByWeek: deathRows ? groupByWeek(deathRows, money.sets[0]!.startDate, (l) => l.deaths) : null,
    spendByMonth: charts ? groupByMonth(spent, { months: chartMonths.months, today: chartMonths.today, value: setShareOf }).map(({ label, value }) => ({ label, value })) : [],
    spendCapped: charts && chartMonths.capped,
    largestExpenses: { rows: spent.slice(0, LARGEST).map(({ date, description, category, amount }) => ({ date, description, category, amount })).sort((a, b) => a.date.localeCompare(b.date)), of: spent.length },
    unpaid: { count: unpaid.filter((r) => r.balance > 0).length, total: unpaid.reduce((a, r) => a + Math.max(0, r.balance), 0) },
  };
}
