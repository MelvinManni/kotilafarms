// Cost, revenue and margin per bird for each closed Set side by side; a caption until a Set closes (screen and PDF)
import { BarChart } from "@/components/kotila/charts/bar-chart";
import { Panel } from "@/components/kotila/panel";
import { TYPE } from "@/lib/type-roles";
import type { CompareRow } from "@/types/compare";
import { cn } from "@/utils/cn";

const CATEGORIES = ["Cost per bird sold", "Revenue per bird", "Margin per bird"];

export function ComparePerBirdChart({ rows }: { rows: CompareRow[] }) {
  const closed = rows.filter((r) => r.closed);
  const series = closed.map((r) => ({ id: r.id, label: `Set ${r.number}`, values: [r.costPerBirdSold, r.revenuePerBird, r.marginPerBird] }));
  return (
    <Panel title="Money per bird" subtitle="Closed Sets only: running Sets haven't sold yet" className="break-inside-avoid">
      {closed.length ? (
        <BarChart categories={CATEGORIES} series={series} format="naira" ariaLabel="Money per bird by Set" height={260} valueLabels legend />
      ) : (
        <p className={cn(TYPE.caption, "m-0")}>Per-bird money appears when a Set closes.</p>
      )}
    </Panel>
  );
}
