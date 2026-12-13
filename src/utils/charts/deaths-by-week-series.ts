// Deaths by week as bar-chart data: "Wk 1".."Wk n" for the longest Set, one series per Set, weeks past a Set's last log are null
import type { OverviewDeathsByWeek } from "@/types/overview";

export type DeathsChartData = { categories: string[]; series: { id: string; label: string; values: (number | null)[] }[] };

export function deathsByWeekSeries(sets: OverviewDeathsByWeek[]): DeathsChartData {
  const weeks = Math.max(0, ...sets.flatMap((s) => s.points.map((p) => p.week)));
  const categories = Array.from({ length: weeks }, (_, i) => `Wk ${i + 1}`);
  const series = sets.map((s) => {
    const byWeek = new Map(s.points.map((p) => [p.week, p.value]));
    return { id: `set-${s.setNumber}`, label: `Set ${s.setNumber}`, values: categories.map((_, i) => byWeek.get(i + 1) ?? null) };
  });
  return { categories, series };
}
