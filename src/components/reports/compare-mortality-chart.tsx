// Cumulative mortality by day of age, one line per Set (screen and PDF)
import { LineChart } from "@/components/kotila/charts/line-chart";
import { Panel } from "@/components/kotila/panel";
import type { CompareRow } from "@/types/compare";

export function CompareMortalityChart({ rows }: { rows: CompareRow[] }) {
  const series = rows.map((r) => ({ id: r.id, label: `Set ${r.number}`, points: r.mortalityByDay.map((p) => ({ x: p.day, y: p.rate })) }));
  return (
    <Panel title="Mortality so far, by day of age" subtitle="Deaths as a share of the day-olds, up to each Set's last log" className="break-inside-avoid">
      <LineChart series={series} xLabel="Day" yFormat="percent" ariaLabel="Cumulative mortality by day of age" legend />
    </Panel>
  );
}
