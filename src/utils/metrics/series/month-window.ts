// The months a report's monthly chart covers: its period widened to every dated row, at most `max` months ending with the last
import { monthKey } from "@/utils/metrics/series/group-by-month";

export type MonthWindow = { months: number; today: string };

const monthIndex = (date: string) => {
  const [year, month] = monthKey(date).split("-").map(Number) as [number, number];
  return year * 12 + month;
};

export function monthWindow(from: string, to: string, dates: string[], max = 12): MonthWindow {
  const sorted = [from, to, ...dates].sort();
  const first = sorted[0]!;
  const last = sorted.at(-1)!;
  return { months: Math.min(max, monthIndex(last) - monthIndex(first) + 1), today: last };
}
