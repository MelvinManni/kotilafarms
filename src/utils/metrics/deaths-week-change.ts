// Deaths this week against last week, only for a running Set with a log in both weeks
import type { OverviewSetRow } from "@/types/overview";

export type DeathsWeekChange = { direction: "up" | "down"; change: number };

export function deathsWeekChange(set: Pick<OverviewSetRow, "status" | "trend">): DeathsWeekChange | null {
  const { thisWeek, lastWeek, logsThisWeek, logsLastWeek } = set.trend;
  if (set.status === "closed" || logsThisWeek === 0 || logsLastWeek === 0) return null;
  const change = thisWeek - lastWeek;
  if (change === 0) return null;
  return { direction: change > 0 ? "up" : "down", change: Math.abs(change) };
}

// "4 more than last week", "1 fewer than last week"
export function deathsWeekChangeLabel(change: DeathsWeekChange): string {
  return `${change.change} ${change.direction === "up" ? "more" : "fewer"} than last week`;
}
