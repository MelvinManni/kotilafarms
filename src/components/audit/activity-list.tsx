// Activity lines: who (avatar), what they did in one sentence, then when, their role and why
import { InitialsAvatar } from "@/components/kotila/initials-avatar";
import type { ActivityItem } from "@/types/activity";
import { ROLE_LABEL, type Role } from "@/types/role";
import { todayInZone } from "@/utils/dates/today-in-zone";
import { clockTime, shortDate } from "@/utils/format/dates";

const when = (at: string) => `${shortDate(todayInZone("Africa/Lagos", new Date(at)), false)}, ${clockTime(at)}`;

export function ActivityList({ items }: { items: ActivityItem[] }) {
  return (
    <ol className="m-0 flex list-none flex-col p-0">
      {items.map((item) => {
        const named = item.who && !item.text.startsWith("Someone");
        const role = item.role ? ROLE_LABEL[item.role as Role] : null;
        return (
          <li key={item.id} className="flex items-start gap-3.5 border-t border-line-soft px-6 py-3.5 first:border-t-0">
            {item.who ? <InitialsAvatar name={item.who} size="sm" /> : <span className="size-7 shrink-0 rounded-full bg-surface-sunken" aria-hidden />}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="m-0 text-body text-pretty text-ink">
                {named ? <strong className="font-bold">{item.who} </strong> : null}
                {item.text}
              </p>
              <p className="m-0 text-caption font-medium text-ink-muted">
                <time dateTime={item.at}>{when(item.at)}</time>
                {role ? ` · ${role}` : ""}
                {item.ip ? ` · from ${item.ip}` : ""}
              </p>
              {item.reason ? <p className="m-0 mt-1 rounded-sm bg-surface-sunken px-2.5 py-1.5 text-sm text-ink-2">Why: {item.reason}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
