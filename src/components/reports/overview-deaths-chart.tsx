"use client";
// Deaths by week of age for the running Sets, side by side; taller on phones so the bars stay readable
import { BarChart } from "@/components/kotila/charts/bar-chart";
import { Panel } from "@/components/kotila/panel";
import { OVERVIEW_PANELS } from "@/constants/overview-panels";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { OverviewDeathsByWeek } from "@/types/overview";
import { deathsByWeekSeries } from "@/utils/charts/deaths-by-week-series";

type OverviewDeathsChartProps = { sets: OverviewDeathsByWeek[]; running: number };

export function OverviewDeathsChart({ sets, running }: OverviewDeathsChartProps) {
  const phone = useMediaQuery("(max-width: 639px)");
  const { categories, series } = deathsByWeekSeries(sets);
  const subtitle = running > sets.length ? `By week of age, for the ${sets.length} newest running Sets` : "By week of age, for each running Set";
  return (
    <Panel title={OVERVIEW_PANELS.deaths} subtitle={subtitle}>
      <BarChart categories={categories} series={series} ariaLabel={OVERVIEW_PANELS.deaths} height={phone ? 260 : 200} />
    </Panel>
  );
}
