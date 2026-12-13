// Average weight of the running Set furthest under its standard, against the breed standard
import { GrowthChart } from "@/components/kotila/charts/growth-chart";
import { GrowthLegend } from "@/components/kotila/charts/growth-legend";
import { Panel } from "@/components/kotila/panel";
import type { OverviewGrowth as OverviewGrowthData } from "@/types/overview";
import { growthNote } from "@/utils/metrics/report-headlines";

type OverviewGrowthProps = { growth: OverviewGrowthData; today?: number };

export function OverviewGrowth({ growth, today }: OverviewGrowthProps) {
  const samples = growth.samples.map((s) => ({ day: s.day, kg: s.grams / 1000 }));
  return (
    <Panel title={`Growth: Set ${growth.setNumber} against the standard`} subtitle={growthNote(growth, growth.setNumber)}>
      <GrowthLegend theme="light" />
      <GrowthChart
        theme="light"
        samples={samples}
        standard={growth.standard.map((p) => ({ day: p.day, kg: p.grams / 1000 }))}
        today={today}
        lateFrom={null}
        callout={false}
        maxKg={Math.max(3, ...samples.map((s) => Math.ceil(s.kg)))}
        ariaLabel={`Set ${growth.setNumber} average weight by day of age against the breed standard`}
      />
    </Panel>
  );
}
