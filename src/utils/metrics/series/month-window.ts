// The months a report's monthly chart covers: its period widened to every dated row, at most `max` months ending with the last
import { monthKey } from "@/utils/metrics/series/group-by-month";

// capped: the period ran longer than `max` months, so the chart shows only the last ones
export type MonthWindow = { months: number; today: string; capped: boolean };

// The longest a report's monthly chart runs
export const MAX_MONTHS = 12;

const monthIndex = (date: string) => {
  const [year, month] = monthKey(date).split("-").map(Number) as [number, number];
  return year * 12 + month;
};

export function monthWindow(from: string, to: string, dates: string[], max = MAX_MONTHS): MonthWindow {
  const sorted = [from, to, ...dates].sort();
  const first = sorted[0]!;
  const last = sorted.at(-1)!;
  const span = monthIndex(last) - monthIndex(first) + 1;
  return { months: Math.min(max, span), today: last, capped: span > max };
}
