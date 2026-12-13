// Sets at a glance on a phone: one tappable row per Set with its stage, day, mortality and margin
import Link from "next/link";
import { StatusChip } from "@/components/kotila/status-chip";
import { Skeleton } from "@/components/ui/skeleton";
import { Icon } from "@/svgs/icon";
import type { OverviewSetRow } from "@/types/overview";
import { count } from "@/utils/format/count";
import { pct } from "@/utils/format/percent";

type OverviewSetRowsProps = { sets: OverviewSetRow[] | undefined; shownIds: string[]; money: boolean };

export function OverviewSetRows({ sets, shownIds, money }: OverviewSetRowsProps) {
  if (!sets) {
    return (
      <div aria-hidden className="flex flex-col gap-3 px-5 py-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-56" />
      </div>
    );
  }
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {sets
        .filter((s) => shownIds.includes(s.id))
        .map((s) => (
          <li key={s.id} className="border-t border-border-soft first:border-t-0">
            <Link href={`/sets/${s.id}`} className="flex min-h-14 items-center gap-3 px-5 py-4 text-foreground no-underline outline-none focus-visible:bg-row-hover">
              <div className="flex min-w-0 grow flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-title-6 font-bold">Set {s.number}</strong>
                  <StatusChip status={s.status} />
                </div>
                <span className="text-body text-foreground tabular-nums">
                  Day {count(s.dayOfAge)} · {pct(s.mortalityRate)} died
                  {money ? ` · ${s.margin === undefined || s.margin === null ? "—" : pct(s.margin)} margin` : ""}
                </span>
              </div>
              <Icon name="chevron-right" size={20} className="shrink-0 text-fg-disabled" />
            </Link>
          </li>
        ))}
    </ul>
  );
}
