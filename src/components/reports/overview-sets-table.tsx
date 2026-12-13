"use client";
// Sets at a glance: stage, day, live birds, mortality against last week, and money for roles that see it
import { useRouter } from "next/navigation";
import { LedgerTable } from "@/components/kotila/ledger-table";
import { StatusChip } from "@/components/kotila/status-chip";
import { OverviewSetRows } from "@/components/reports/overview-set-rows";
import { OVERVIEW_PANELS } from "@/constants/overview-panels";
import { SET_STATUS_LABEL } from "@/constants/set-status-labels";
import type { OverviewSetRow } from "@/types/overview";
import { count } from "@/utils/format/count";
import { shortDate } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";
import { pct } from "@/utils/format/percent";
import { deathsWeekChange, deathsWeekChangeLabel } from "@/utils/metrics/deaths-week-change";

const muted = { value: "—", tone: "muted" as const };

function row(s: OverviewSetRow) {
  const running = s.status !== "closed";
  const change = deathsWeekChange(s);
  return {
    id: s.id,
    set: { value: `Set ${s.number}`, sub: <StatusChip status={s.status} quiet /> },
    stage: SET_STATUS_LABEL[s.status],
    day: { value: count(s.dayOfAge), sub: !running && s.closedOn ? `closed ${shortDate(s.closedOn, false)}` : undefined },
    live: count(s.liveBirds),
    mort: {
      value: pct(s.mortalityRate),
      delta: change ? { direction: change.direction, tone: change.direction === "up" ? ("bad" as const) : ("good" as const), label: deathsWeekChangeLabel(change) } : undefined,
    },
    spend: s.spend === undefined ? muted : { value: naira(s.spend), sub: running ? "to date" : undefined },
    rev: s.revenue === undefined ? muted : naira(s.revenue),
    margin: s.margin === undefined || s.margin === null ? muted : { value: pct(s.margin), tone: s.margin < 0 ? ("alert" as const) : undefined, sub: running ? "so far" : undefined },
  };
}

type OverviewSetsTableProps = { sets: OverviewSetRow[] | undefined; money: boolean };

export function OverviewSetsTable({ sets, money }: OverviewSetsTableProps) {
  const router = useRouter();
  const columns = [
    { key: "set", label: "Set", width: 160 },
    { key: "day", label: "Day", align: "right" as const },
    { key: "live", label: "Live birds", align: "right" as const },
    { key: "mort", label: "Mortality", align: "right" as const },
    ...(money
      ? [
          { key: "spend", label: "Spend", align: "right" as const },
          { key: "rev", label: "Revenue", align: "right" as const },
          { key: "margin", label: "Margin", align: "right" as const },
        ]
      : []),
  ];
  return (
    <LedgerTable
      caption={OVERVIEW_PANELS.sets}
      columns={columns}
      rows={(sets ?? []).map(row)}
      loading={!sets}
      filters={[{ key: "stage", label: "Stage" }]}
      onRowClick={(r) => router.push(`/sets/${r.id}`)}
      phone={(shown) => <OverviewSetRows sets={sets} shownIds={shown.map((r) => r.id!)} money={money} />}
    />
  );
}
