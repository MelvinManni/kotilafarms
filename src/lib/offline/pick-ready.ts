// Which entries are due to send, oldest first; an entry waits while an earlier change to the same record hasn't gone
import type { OutboxItem } from "@/lib/offline/outbox-types";

export function pickReady(items: OutboxItem[], now: number, limit: number): OutboxItem[] {
  const ready: OutboxItem[] = [];
  const blocked = new Set<string>();
  for (const item of [...items].sort((a, b) => a.order - b.order)) {
    if (item.status === "sent") continue;
    const due = item.status === "pending" && Date.parse(item.nextAttemptAt) <= now;
    if (due && !blocked.has(item.clientId)) ready.push(item);
    blocked.add(item.clientId);
  }
  return ready.slice(0, limit);
}
