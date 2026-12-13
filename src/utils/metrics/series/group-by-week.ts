// Rows grouped into weeks of age (day 0 = the start date), zero-filled up to the last week present
import { daysBetween } from "@/utils/dates/days-between";

export type WeekTotal = { week: number; value: number };

export function groupByWeek<T extends { date: string }>(rows: T[], startDate: string, value: (row: T) => number): WeekTotal[] {
  const totals = new Map<number, number>();
  let lastWeek = 0;
  for (const row of rows) {
    const day = daysBetween(startDate, row.date);
    if (day < 0) continue;
    const week = Math.floor(day / 7) + 1;
    totals.set(week, (totals.get(week) ?? 0) + value(row));
    lastWeek = Math.max(lastWeek, week);
  }
  return Array.from({ length: lastWeek }, (_, i) => ({ week: i + 1, value: totals.get(i + 1) ?? 0 }));
}
