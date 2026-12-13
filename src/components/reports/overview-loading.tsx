// The Overview's own panels with placeholders inside while the figures load
import { Panel } from "@/components/kotila/panel";
import { OverviewSetsTable } from "@/components/reports/overview-sets-table";
import { Skeleton } from "@/components/ui/skeleton";
import { OVERVIEW_PANELS } from "@/constants/overview-panels";

export function OverviewLoading({ money }: { money: boolean }) {
  return (
    <>
      <Skeleton aria-hidden className="h-5 w-full max-w-120" />
      <Panel flush title={OVERVIEW_PANELS.sets}>
        <OverviewSetsTable sets={undefined} money={money} />
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <Panel title={OVERVIEW_PANELS.deaths}>
          <Skeleton aria-hidden className="h-48 w-full rounded-lg" />
        </Panel>
        {money ? (
          <Panel title={OVERVIEW_PANELS.money}>
            <Skeleton aria-hidden className="h-48 w-full rounded-lg" />
          </Panel>
        ) : null}
      </div>
    </>
  );
}
