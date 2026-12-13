// Deaths in each week of age for a one-Set report (screen and PDF)
import { BarChart } from "@/components/kotila/charts/bar-chart";
import { ReportSection } from "@/components/reports/report-section";
import type { SetReportPayload } from "@/types/report";
import { deathsByWeekSeries } from "@/utils/charts/deaths-by-week-series";

type ReportDeathsChartProps = { weeks: NonNullable<SetReportPayload["deathsByWeek"]>; setNumber: number };

export function ReportDeathsChart({ weeks, setNumber }: ReportDeathsChartProps) {
  const { categories, series } = deathsByWeekSeries([{ setNumber, points: weeks }]);
  return (
    <ReportSection title="Deaths by week" note="By week of age: week 1 is the first seven days">
      <BarChart categories={categories} series={series} ariaLabel="Deaths by week" valueLabels />
    </ReportSection>
  );
}
