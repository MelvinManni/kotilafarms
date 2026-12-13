// Deaths this week against last week, only when both whole weeks fall inside a running Set's life
import type { OverviewSetRow } from "@/types/overview";

export type DeathsWeekChange = { direction: "up" | "down"; change: number };

// Last week = days 7–13 before today, so a Set needs 13 days of age for an honest comparison
const BOTH_WEEKS_FROM_DAY = 13;

export function deathsWeekChange(set: Pick<OverviewSetRow, "status" | "dayOfAge" | "trend">): DeathsWeekChange | null {
  if (set.status === "closed" || set.dayOfAge < BOTH_WEEKS_FROM_DAY) return null;
  const change = set.trend.thisWeek - set.trend.lastWeek;
  if (change === 0) return null;
  return { direction: change > 0 ? "up" : "down", change: Math.abs(change) };
}
