// Missed days across running Sets: a notice per Set when few, one grouped notice with a row per Set when many
import Link from "next/link";
import { MissedDays } from "@/components/daily-log/missed-days";
import { Notice } from "@/components/kotila/notice";
import { Icon } from "@/svgs/icon";
import type { TodayPayload } from "@/types/today";
import { farmDay } from "@/utils/format/dates";

// More Sets than this behind, and the notices are grouped
const SEPARATE = 2;

export function MissedDaysAll({ missed }: { missed: TodayPayload["missed"] }) {
  const bySet = new Map<string, { number: number; days: string[] }>();
  for (const m of missed) {
    const entry = bySet.get(m.setId) ?? { number: m.setNumber, days: [] };
    entry.days.push(m.date);
    bySet.set(m.setId, entry);
  }
  const sets = [...bySet.entries()].map(([setId, v]) => ({ setId, number: v.number, days: [...v.days].sort() })).sort((a, b) => a.number - b.number);
  if (sets.length <= SEPARATE) return sets.map((s) => <MissedDays key={s.setId} setId={s.setId} setNumber={s.number} days={s.days} limit={1} />);
  const total = sets.reduce((a, s) => a + s.days.length, 0);
  return (
    <Notice tone="warning" icon="calendar-x" title={`${sets.length} Sets have no log for ${total} ${total === 1 ? "day" : "days"}`}>
      <p className="m-0">Fill in the latest day first. A guess is better than a gap.</p>
      <ul className="m-0 mt-3 grid list-none gap-2 p-0 sm:grid-cols-2 xl:grid-cols-3">
        {sets.map((s) => {
          const latest = s.days[s.days.length - 1]!;
          const more = s.days.length - 1;
          return (
            <li key={s.setId}>
              <Link href={`/log/${s.setId}/${latest}`} aria-label={`Fill in Set ${s.number}, no log for ${farmDay(latest)}`} className="flex min-h-12 items-center gap-3 rounded-md border border-warning-line bg-surface px-3.5 py-2 text-ink no-underline outline-none hover:bg-warning-bg focus-visible:shadow-focus">
                <span className="flex min-w-0 flex-1 flex-col">
                  <strong className="text-[15px] leading-5">Set {s.number}</strong>
                  <span className="truncate text-caption text-ink-muted">{farmDay(latest)}{more ? ` and ${more} more` : ""}</span>
                </span>
                <span className="text-sm font-bold text-green-700">Fill in</span>
                <Icon name="chevron-right" size={16} className="shrink-0 text-ink-faint" />
              </Link>
            </li>
          );
        })}
      </ul>
    </Notice>
  );
}
