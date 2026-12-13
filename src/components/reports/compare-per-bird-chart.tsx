// Cost, revenue and margin per bird, grouped by closed Set, in three tones that never repeat; a caption until a Set closes (screen and PDF)
import { BarChart } from "@/components/kotila/charts/bar-chart";
import { Panel } from "@/components/kotila/panel";
import { TYPE } from "@/lib/type-roles";
import type { CompareRow } from "@/types/compare";
import { cn } from "@/utils/cn";

export function ComparePerBirdChart({ rows }: { rows: CompareRow[] }) {
  const closed = rows.filter((r) => r.closed);
  const series = [
    { id: "cost", label: "Cost per bird sold", values: closed.map((r) => r.costPerBirdSold), tone: "ink" as const },
    { id: "revenue", label: "Revenue per bird", values: closed.map((r) => r.revenuePerBird), tone: "grey-2" as const },
    { id: "margin", label: "Margin per bird", values: closed.map((r) => r.marginPerBird), tone: "grey-3" as const },
  ];
  return (
    <Panel title="Money per bird" subtitle="Closed Sets only: a running Set's figures aren't final." className="break-inside-avoid">
      {closed.length ? (
        <BarChart categories={closed.map((r) => `Set ${r.number}`)} series={series} format="naira" ariaLabel="Money per bird by Set" height={260} valueLabels legend />
      ) : (
        <p className={cn(TYPE.caption, "m-0")}>Per-bird money appears when a Set closes.</p>
      )}
    </Panel>
  );
}
