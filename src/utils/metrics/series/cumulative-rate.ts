// Running mortality rate by day of age, carried forward over days with no death log
import { daysBetween } from "@/utils/dates/days-between";

export type CumulativeRatePoint = { day: number; rate: number };

export function cumulativeRate(
  deathsByDay: { date: string; deaths: number }[],
  intake: number,
  startDate: string,
  toDay?: number,
): CumulativeRatePoint[] {
  const byDay = new Map<number, number>();
  let lastDay = 0;
  for (const row of deathsByDay) {
    const day = daysBetween(startDate, row.date);
    if (day < 0) continue;
    byDay.set(day, (byDay.get(day) ?? 0) + row.deaths);
    lastDay = Math.max(lastDay, day);
  }
  const end = toDay ?? lastDay;
  const out: CumulativeRatePoint[] = [];
  let running = 0;
  for (let day = 0; day <= end; day++) {
    running += byDay.get(day) ?? 0;
    out.push({ day, rate: intake > 0 ? running / intake : 0 });
  }
  return out;
}
