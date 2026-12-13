// Reports Overview: Sets at a glance, deaths by week, money by month, growth and feed price (no money for recorders)
import "server-only";
import { and, count, desc, eq, gte, inArray, isNull, max } from "drizzle-orm";
import type { Executor } from "@/db";
import { expenses, feedPurchases, feedTypes, otherSales, sales, weightSamples } from "@/db/schema";
import { can } from "@/lib/auth/roles";
import { feedPrices } from "@/server/services/feed/stock";
import { deathsByDay } from "@/server/services/sets/aggregates";
import { growthSetFor } from "@/server/services/sets/growth-set";
import { listSets } from "@/server/services/sets/list";
import { queries } from "@/server/queries";
import type { OverviewFeedPrice, OverviewMonth, OverviewPayload, OverviewSetRow } from "@/types/overview";
import type { Role } from "@/types/role";
import type { SetSummary } from "@/types/sets";
import { addMonths } from "@/utils/dates/add-months";
import { feedName } from "@/utils/format/feed-name";
import { latestPerDay } from "@/utils/metrics/growth-summary";
import { overviewSummary } from "@/utils/metrics/overview-summary";
import { groupByMonth, monthKey } from "@/utils/metrics/series/group-by-month";
import { groupByWeek } from "@/utils/metrics/series/group-by-week";

// Running Sets drawn side by side in Deaths by week
const CHART_SETS = 3;
const MONTHS = 6;
// The same window the Feed page's price panel shows
const PRICE_POINTS = 6;

// Money fields come from the Sets list (setTotals + setPnl), so they match the Sets page
function toRow(s: SetSummary): OverviewSetRow {
  const row: OverviewSetRow = { id: s.id, number: s.number, status: s.status, closedOn: s.closedOn, dayOfAge: s.dayOfAge, liveBirds: s.liveBirds, mortalityRate: s.mortalityRate, trend: s.trend };
  return s.money ? { ...row, spend: s.money.spend, revenue: s.money.revenue, profit: s.money.profit, margin: s.money.margin } : row;
}

// In = each sale's full total on its sale day (paid or owed) plus manure; out = every expense, capital items at their full amount
async function moneyByMonth(db: Executor, today: string): Promise<OverviewMonth[]> {
  const from = addMonths(`${monthKey(today)}-01`, -(MONTHS - 1));
  const [sold, manure, spent] = await queries(db, [
    () => db.select({ date: sales.date, amount: sales.total }).from(sales).where(and(isNull(sales.deletedAt), gte(sales.date, from))),
    () => db.select({ date: otherSales.date, amount: otherSales.amount }).from(otherSales).where(and(isNull(otherSales.deletedAt), gte(otherSales.date, from))),
    () => db.select({ date: expenses.date, amount: expenses.amount }).from(expenses).where(and(isNull(expenses.deletedAt), gte(expenses.date, from))),
  ]);
  const value = (r: { amount: number }) => r.amount;
  const moneyOut = groupByMonth(spent, { months: MONTHS, today, value });
  return groupByMonth([...sold, ...manure], { months: MONTHS, today, value }).map((m, i) => ({ month: m.month, label: m.label, in: m.value, out: moneyOut[i]!.value }));
}

// The feed bought most often (the latest bought on a tie), with its last few prices per bag
async function feedPriceOfMostBought(db: Executor): Promise<OverviewFeedPrice | null> {
  const [top] = await db
    .select({ id: feedTypes.id, kind: feedTypes.kind, brand: feedTypes.brand })
    .from(feedPurchases)
    .innerJoin(feedTypes, eq(feedTypes.id, feedPurchases.feedTypeId))
    .where(isNull(feedPurchases.deletedAt))
    .groupBy(feedTypes.id)
    .orderBy(desc(count()), desc(max(feedPurchases.date)))
    .limit(1);
  if (!top) return null;
  const points = (await feedPrices(db, top.id)).slice(-PRICE_POINTS).map((p) => ({ date: p.date, pricePerBag: p.pricePerBag }));
  return { feedName: feedName(top), points };
}

export async function overviewFor(db: Executor, role: Role, today: string): Promise<OverviewPayload> {
  const money = can.seeMoney(role);
  const summaries = (await listSets(db, role, today)).sort((a, b) => Number(a.status === "closed") - Number(b.status === "closed") || b.number - a.number);
  const running = summaries.filter((s) => s.status !== "closed");
  const charted = running.slice(0, CHART_SETS);
  const runningIds = running.map((s) => s.id);
  const [logs, weighed, months, feedPrice] = await queries(db, [
    () => deathsByDay(db, charted.map((s) => s.id)),
    () => (runningIds.length ? db.selectDistinct({ setId: weightSamples.setId }).from(weightSamples).where(and(inArray(weightSamples.setId, runningIds), isNull(weightSamples.deletedAt))) : []),
    () => (money ? moneyByMonth(db, today) : null),
    () => (money ? feedPriceOfMostBought(db) : null),
  ]);
  // The same Set Today's growth panel leads with: the running Set furthest under its standard
  const weighedIds = new Set(weighed.map((w) => w.setId));
  const growth = await growthSetFor(db, runningIds.filter((id) => weighedIds.has(id)));
  const growthSet = growth ? running.find((s) => s.id === growth.setId)! : null;
  const sets = summaries.map(toRow);
  return {
    summary: overviewSummary({ sets }, { money, today }),
    sets,
    deathsByWeek: charted.map((s) => ({ setNumber: s.number, points: groupByWeek(logs.filter((l) => l.setId === s.id), s.startDate, (l) => l.deaths) })),
    moneyByMonth: months,
    growth: growth && growthSet ? { setNumber: growthSet.number, dayOfAge: growthSet.dayOfAge, samples: latestPerDay(growth.weights.samples).map((s) => ({ day: s.ageDays, grams: s.averageGrams })), standard: growth.weights.standard } : null,
    feedPrice,
  };
}
