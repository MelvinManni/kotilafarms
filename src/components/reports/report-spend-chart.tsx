// Spend in each month of the report's period (screen and PDF)
import { BarChart } from "@/components/kotila/charts/bar-chart";
import { ReportSection } from "@/components/reports/report-section";
import type { SetReportPayload } from "@/types/report";

const MAX_MONTHS = 12;

export function ReportSpendChart({ months }: { months: SetReportPayload["spendByMonth"] }) {
  const series = [{ id: "spend", label: "Spend", values: months.map((m) => m.value) }];
  return (
    <ReportSection title="Spend by month" note={months.length >= MAX_MONTHS ? "The last 12 months" : undefined}>
      <BarChart categories={months.map((m) => m.label)} series={series} format="naira" ariaLabel="Spend by month" valueLabels />
    </ReportSection>
  );
}
