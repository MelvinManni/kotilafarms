// Compare Sets: each Set's report boiled down to one line of figures, with its running mortality by day of age
import "server-only";
import { eachQuery, queries } from "@/server/queries";
import { setReportFor } from "@/server/services/reports/set-report";
import { deathsByDay } from "@/server/services/sets/aggregates";
import type { CompareRow } from "@/types/compare";
import { daysBetween } from "@/utils/dates/days-between";
import { cumulativeRate } from "@/utils/metrics/series/cumulative-rate";

const finite = (n: number) => (Number.isFinite(n) ? n : null);

export async function compareFor(db: Parameters<typeof setReportFor>[0], setIds: string[], today: string): Promise<CompareRow[]> {
  // One deaths query for every Set; the per-Set reports skip their own charts
  const [reports, logs] = await queries(db, [() => eachQuery(db, setIds, (id) => setReportFor(db, [id], today, { charts: false })), () => deathsByDay(db, setIds)]);
  return reports.map((r) => {
    const s = r.sets[0]!;
    const closed = s.status === "closed";
    const sold = r.birdsSold > 0;
    return {
      id: s.id, number: s.number, status: s.status, closed, closedOn: s.closedOn, dayOfAge: daysBetween(s.startDate, s.closedOn ?? today),
      mortalityByDay: cumulativeRate(logs.filter((l) => l.setId === s.id), r.intake, s.startDate),
      intake: r.intake, deaths: r.deaths, sold: r.birdsSold,
      fcr: r.performance.fcr, weightAtSale: closed ? (r.saleWeight?.averageGrams ?? null) : null,
      costPerBirdSold: sold ? finite(r.pnl.costPerBirdSold) : null, revenuePerBird: sold ? finite(r.pnl.revenuePerBird) : null, marginPerBird: sold ? finite(r.pnl.marginPerBird) : null,
      margin: closed ? finite(r.pnl.margin) : null, feedShare: r.feedShare, profit: closed ? r.pnl.profit : null,
    };
  });
}
