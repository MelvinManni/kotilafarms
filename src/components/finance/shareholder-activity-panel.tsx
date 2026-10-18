// Every change to a shareholder, their money and their loans, newest first
import { ActivityList } from "@/components/audit/activity-list";
import { Panel } from "@/components/kotila/panel";
import type { ActivityItem } from "@/types/activity";

export function ShareholderActivityPanel({ items }: { items: ActivityItem[] }) {
  return (
    <Panel flush title="Activity" subtitle="Who added or changed anything for this shareholder, and why." info="Every change is kept. Nothing here can be edited or removed.">
      {items.length ? <ActivityList items={items} /> : <p className="m-0 px-6 pb-5 text-body text-ink-muted">No changes yet.</p>}
    </Panel>
  );
}
