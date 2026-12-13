// Save an entry to the outbox: change it in place while it has never left the phone, otherwise queue a new change
import { ALREADY_SENT } from "@/lib/offline/already-sent";
import { wasHandedOff } from "@/lib/offline/handed-off";
import { offlineDb } from "@/lib/offline/idb";
import { outboxChanged } from "@/lib/offline/outbox-events";
import type { OutboxItem } from "@/lib/offline/outbox-types";
import { samePayload } from "@/lib/offline/same-payload";

export type NewEntry = Pick<OutboxItem, "type" | "clientId" | "payload" | "userId"> & { enteredOfflineAt?: string };

let counter = 0;
const nextOrder = (now: number) => now * 1000 + (counter++ % 1000);

const fresh = (entry: NewEntry, now: number): OutboxItem => ({
  ...entry,
  mutationId: crypto.randomUUID(),
  createdAt: new Date(now).toISOString(),
  order: nextOrder(now),
  status: "pending",
  attempts: 0,
  nextAttemptAt: new Date(now).toISOString(),
  handedOff: false,
});

// Keep the form's baseVersion (from the server's copy); with none, use `fallback`
const withBase = (payload: OutboxItem["payload"], fallback: unknown) => (payload.baseVersion !== undefined || fallback === undefined ? payload : { ...payload, baseVersion: fallback });

// The same values again, not built on a newer server copy than the earlier change was (that copy holds someone else's change)
const repeats = (last: OutboxItem, payload: OutboxItem["payload"]) =>
  samePayload(last.payload, payload) && (payload.baseVersion === undefined || payload.baseVersion === (last.serverVersion ?? last.payload.baseVersion));

// `same`: earlier entries for this record and type, oldest first
function nextItem(same: OutboxItem[], entry: NewEntry, now: number): { item: OutboxItem; write: boolean } {
  const open = same.find((i) => i.status === "pending" && !wasHandedOff(i));
  // Never left the phone: same mutationId, new payload, so it can still only arrive once (keeping the version it was based on)
  if (open) return { item: { ...open, payload: withBase(entry.payload, open.payload.baseVersion), enteredOfflineAt: entry.enteredOfflineAt ?? open.enteredOfflineAt, error: undefined }, write: true };
  // A turned-down entry saved nothing, so only the others may already be on the server
  const last = same.filter((i) => wasHandedOff(i) && i.status !== "rejected").at(-1);
  if (!last) return { item: fresh(entry, now), write: true };
  // The same entry again: nothing new to send
  if (repeats(last, entry.payload)) return { item: last, write: false };
  if (entry.type === "dailyLog.upsert") {
    // Already confirmed: an ordinary edit of the version the server gave, never a fix of that entry
    if (last.status === "sent") {
      const payload = withBase(entry.payload, last.serverVersion);
      if (payload.baseVersion === undefined) return { item: { ...fresh(entry, now), status: "rejected", error: { ...ALREADY_SENT } }, write: true };
      return { item: fresh({ ...entry, payload }, now), write: true };
    }
    // Changed before the phone knew the earlier change arrived (or it clashed, with no version given): take the version it gets
    const unconfirmed = last.status === "pending" || last.status === "sending";
    return { item: { ...fresh(entry, now), follows: unconfirmed || entry.payload.baseVersion === undefined ? last.mutationId : undefined }, write: true };
  }
  // The server keeps the first copy of a create, so say so here rather than lose the change quietly
  return { item: { ...fresh(entry, now), status: "rejected", error: { ...ALREADY_SENT } }, write: true };
}

export async function enqueue(entry: NewEntry, now = Date.now()): Promise<OutboxItem> {
  const db = await offlineDb();
  // Read and write in one transaction, so the sync worker can't claim the entry in between
  const tx = db.transaction("outbox", "readwrite");
  const same = (await tx.store.index("byClient").getAll(entry.clientId)).filter((i) => i.type === entry.type).sort((a, b) => a.order - b.order);
  const { item, write } = nextItem(same, entry, now);
  if (write) await tx.store.put(item);
  await tx.done;
  if (write) outboxChanged();
  return item;
}
