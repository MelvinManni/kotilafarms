"use client";
// Money in (sales and manure) and out (every expense) for the last six months, with the net under it
import { BarChart } from "@/components/kotila/charts/bar-chart";
import { Panel } from "@/components/kotila/panel";
import { OVERVIEW_PANELS } from "@/constants/overview-panels";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { OverviewMonth } from "@/types/overview";
import { TYPE } from "@/lib/type-roles";
import { naira } from "@/utils/format/naira";
import { netOverMonths } from "@/utils/metrics/net-over-months";
import { cn } from "@/utils/cn";

export function OverviewMoneyChart({ months }: { months: OverviewMonth[] }) {
  const phone = useMediaQuery("(max-width: 639px)");
  const series = [
    { id: "in", label: "Money in", values: months.map((m) => m.in) },
    { id: "out", label: "Money out", values: months.map((m) => m.out), tone: "grey-2" as const },
  ];
  return (
    <Panel title={OVERVIEW_PANELS.money} subtitle="Sales and manure in, every expense out">
      <BarChart categories={months.map((m) => m.label)} series={series} format="naira" ariaLabel={OVERVIEW_PANELS.money} height={phone ? 260 : 200} />
      <p className={cn(TYPE.caption, "m-0")}>Net over six months: {naira(netOverMonths(months))}</p>
    </Panel>
  );
}
