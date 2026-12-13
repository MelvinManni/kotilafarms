"use client";
// /reports: how the farm is doing right now, in one sentence, a table of Sets and four charts
import type { ReactNode } from "react";
import { EmptyState } from "@/components/kotila/empty-state";
import { Notice } from "@/components/kotila/notice";
import { Panel } from "@/components/kotila/panel";
import { PageHeader } from "@/components/layout/page-header";
import { OverviewDeathsChart } from "@/components/reports/overview-deaths-chart";
import { OverviewGrowth } from "@/components/reports/overview-growth";
import { OverviewLoading } from "@/components/reports/overview-loading";
import { OverviewMoneyChart } from "@/components/reports/overview-money-chart";
import { OverviewPrice } from "@/components/reports/overview-price";
import { OverviewSetsTable } from "@/components/reports/overview-sets-table";
import { ReportTabs } from "@/components/reports/report-tabs";
import { useOverview } from "@/hooks/queries/use-reports";
import { useCurrentUser } from "@/lib/auth/current-user";
import { can } from "@/lib/auth/roles";
import { TYPE } from "@/lib/type-roles";
import { cn } from "@/utils/cn";

// Two panels side by side on laptops; one alone takes the full width
function pair(first: ReactNode, second: ReactNode) {
  if (first && second)
    return (
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        {first}
        {second}
      </div>
    );
  return first ?? second;
}

export function OverviewScreen() {
  const role = useCurrentUser().role;
  const overview = useOverview();
  const data = overview.data;
  const running = data?.sets.filter((s) => s.status !== "closed") ?? [];
  const growthDay = data?.growth ? running.find((s) => s.number === data.growth!.setNumber)?.dayOfAge : undefined;
  return (
    <>
      <PageHeader title="Reports" />
      <ReportTabs active="overview" />
      {overview.isError ? (
        <Notice tone="alert" action={{ label: "Try again", onClick: () => overview.refetch() }}>
          Couldn’t load the overview. Refresh the page or try again in a moment.
        </Notice>
      ) : null}
      {!data && overview.isPending ? <OverviewLoading money={can.seeMoney(role)} /> : null}
      {data && data.sets.length === 0 ? (
        <EmptyState title="No Sets yet" icon="reports" action={can.manageOperations(role) ? { label: "Start a new Set", icon: "plus", href: "/sets" } : undefined}>
          {data.summary}
        </EmptyState>
      ) : null}
      {data && data.sets.length > 0 ? (
        <>
          <p className={cn(TYPE.prose, "m-0 max-w-160 text-pretty text-foreground")}>{data.summary}</p>
          <Panel flush title="Sets at a glance" subtitle={running.length ? "Running Sets first. Select a Set to open it." : "No Set is running right now. Select a Set to open it."}>
            <OverviewSetsTable sets={data.sets} money={data.moneyByMonth !== null} />
          </Panel>
          {pair(
            data.deathsByWeek.length ? <OverviewDeathsChart sets={data.deathsByWeek} running={running.length} /> : null,
            data.moneyByMonth ? <OverviewMoneyChart months={data.moneyByMonth} /> : null,
          )}
          {pair(data.growth ? <OverviewGrowth growth={data.growth} today={growthDay} /> : null, data.feedPrice?.points.length ? <OverviewPrice price={data.feedPrice} /> : null)}
        </>
      ) : null}
    </>
  );
}
