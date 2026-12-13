// Spend in each month of the report's period (screen and PDF)
import { BarChart } from "@/components/kotila/charts/bar-chart";
import { ReportSection } from "@/components/reports/report-section";
import type { SetReportPayload } from "@/types/report";
import { MAX_MONTHS } from "@/utils/metrics/series/month-window";

type ReportSpendChartProps = { months: SetReportPayload["spendByMonth"]; capped: boolean };

export function ReportSpendChart({ months, capped }: ReportSpendChartProps) {
  const series = [{ id: "spend", label: "Spend", values: months.map((m) => m.value) }];
  return (
    <ReportSection title="Spend by month" note={capped ? `The last ${MAX_MONTHS} months` : undefined}>
      <BarChart categories={months.map((m) => m.label)} series={series} format="naira" ariaLabel="Spend by month" valueLabels />
    </ReportSection>
  );
}
