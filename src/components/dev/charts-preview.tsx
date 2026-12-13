// Dev preview: growth chart (deep and light), sparkline, bar list, bar chart and line chart
import { BarChart } from "@/components/kotila/charts/bar-chart";
import { BarList } from "@/components/kotila/charts/bar-list";
import { GrowthChart } from "@/components/kotila/charts/growth-chart";
import { LineChart } from "@/components/kotila/charts/line-chart";
import { Sparkline } from "@/components/kotila/charts/sparkline";
import { Panel } from "@/components/kotila/panel";
import { PreviewSection } from "@/components/dev/preview-section";

const set4 = [
  { day: 7, kg: 0.176 },
  { day: 14, kg: 0.455 },
  { day: 21, kg: 0.84 },
  { day: 24, kg: 1.03 },
];

const weeks = ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5", "Week 6"];
const deathsByWeek = [
  { id: "set-3", label: "Set 3", values: [14, 6, 4, 3, 5, 3] },
  { id: "set-4", label: "Set 4", values: [11, 5, null, 4, 3, 2] },
  { id: "set-5", label: "Set 5", values: [18, 7, 5, 3, 2, 1] },
];

// Made-up running mortality: most deaths early, flattening out by day `days`
function mortality(days: number, finalRate: number) {
  const curve = (d: number) => 1 - Math.exp(-d / 10);
  return Array.from({ length: days + 1 }, (_, d) => ({ x: d, y: Math.round((finalRate * curve(d)) / curve(days) * 10000) / 10000 }));
}

const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const moneyByMonth = [
  { id: "in", label: "Money in", values: [3563550, 420000, 0, 2980000, 610000, null] },
  { id: "out", label: "Money out", values: [1250000, 980000, 1430000, 1105000, 870000, 640000], tone: "grey-3" as const },
];

const perBird = [
  { id: "cost", label: "Cost per bird sold", values: [6440, 6910, 7120] },
  { id: "revenue", label: "Revenue per bird", values: [7629, 7480, 6890] },
  { id: "margin", label: "Margin per bird", values: [1189, 570, -230] },
];

export function ChartsPreview() {
  return (
    <PreviewSection title="Charts">
      <Panel variant="deep" headline title="Set 4 is 10% under weight — and the gap is widening" subtitle="Average weight by day of age, against the breed standard">
        <GrowthChart samples={set4} today={24} projectTo={35} />
      </Panel>
      <Panel title="Growth">
        <GrowthChart samples={set4} today={24} theme="light" callout={false} />
      </Panel>
      <Panel title="Deaths by week" subtitle="Set 4 has no log for week 3">
        <BarChart categories={weeks} series={deathsByWeek} ariaLabel="Deaths by week for Sets 3, 4 and 5. Week 1 is the highest for every Set." />
      </Panel>
      <Panel title="Mortality so far" subtitle="Share of day-olds lost, by day of age">
        <LineChart
          series={[
            { id: "set-3", label: "Set 3", points: mortality(42, 0.07) },
            { id: "set-4", label: "Set 4", points: mortality(35, 0.052) },
            { id: "set-5", label: "Set 5", points: mortality(24, 0.044) },
          ]}
          xLabel="Day"
          yFormat="percent"
          maxX={42}
          ariaLabel="Mortality so far by day of age. Set 3 ended at 7.0%, Set 4 is at 5.2% on day 35, Set 5 is at 4.4% on day 24."
        />
      </Panel>
      <Panel title="Per bird" subtitle="Set 5 lost ₦230 on each bird">
        <BarChart categories={["Set 3", "Set 4", "Set 5"]} series={perBird} format="naira" valueLabels height={260} ariaLabel="Cost, revenue and margin per bird for Sets 3, 4 and 5. Set 5 lost ₦230 a bird." />
      </Panel>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Money in and out by month" subtitle="December sales not counted yet">
          <BarChart categories={months} series={moneyByMonth} format="naira" height={260} ariaLabel="Money in and out by month, July to December." />
        </Panel>
        <Panel title="Nothing logged">
          <BarChart categories={[]} series={[]} ariaLabel="Deaths by week" />
        </Panel>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Panel title="Finisher price per bag" subtitle="Last six purchases">
          <Sparkline values={[21500, 22000, 22800, 23200, 23800, 24800]} endTone="alert" label="Finisher price up to ₦24,800 a bag" />
        </Panel>
        <Panel title="Set 3 spend by category">
          <BarList items={[{ label: "Feed", value: 2066412 }, { label: "Birds (day-olds)", value: 445000 }, { label: "Medicine and vaccines", value: 131600 }, { label: "Brooding", value: 96500 }, { label: "Labour", value: 90000 }]} />
        </Panel>
      </div>
    </PreviewSection>
  );
}
