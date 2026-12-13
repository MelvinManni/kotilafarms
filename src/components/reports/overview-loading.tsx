// The Overview's own panels with placeholders inside while the figures load
import { Panel } from "@/components/kotila/panel";
import { OverviewSetsTable } from "@/components/reports/overview-sets-table";
import { Skeleton } from "@/components/ui/skeleton";

export function OverviewLoading({ money }: { money: boolean }) {
  return (
    <>
      <Skeleton aria-hidden className="h-5 w-full max-w-120" />
      <Panel flush title="Sets at a glance">
        <OverviewSetsTable sets={undefined} money={money} />
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <Panel title="Deaths by week">
          <Skeleton aria-hidden className="h-48 w-full rounded-lg" />
        </Panel>
        {money ? (
          <Panel title="Money in and out by month">
            <Skeleton aria-hidden className="h-48 w-full rounded-lg" />
          </Panel>
        ) : null}
      </div>
    </>
  );
}
