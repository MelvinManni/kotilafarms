// Take the next batch to send: pick it and mark it "sending" in one transaction, so no edit can slip in between
import { ALREADY_SENT } from "@/lib/offline/already-sent";
import { wasHandedOff } from "@/lib/offline/handed-off";
import { offlineDb } from "@/lib/offline/idb";
import { outboxChanged } from "@/lib/offline/outbox-events";
import type { OutboxItem } from "@/lib/offline/outbox-types";
import { pickReady } from "@/lib/offline/pick-ready";

// The earlier change a log change goes on from; a turned-down one saved nothing, so look past it
function earlierOf(item: OutboxItem, all: OutboxItem[]): { id?: string; earlier?: OutboxItem } {
  let id = item.follows;
  let earlier = all.find((i) => i.mutationId === id);
  while (earlier?.status === "rejected") {
    id = earlier.follows;
    earlier = id ? all.find((i) => i.mutationId === id) : undefined;
  }
  return { id, earlier };
}

function claim(item: OutboxItem, all: OutboxItem[], now: number): OutboxItem {
  const sending: OutboxItem = { ...item, status: "sending", sendingSince: new Date(now).toISOString(), handedOff: true };
  // Sent before: the server may hold this copy, so it goes again exactly as it was
  if (!item.follows || wasHandedOff(item)) return sending;
  const { id, earlier } = earlierOf(item, all);
  // Everything it followed was turned down and saved nothing: send it as a plain entry
  if (!id) return { ...sending, follows: undefined };
  // Based on the version its earlier change got, and sent as a fix of that change
  if (earlier?.serverVersion !== undefined) return { ...sending, follows: id, amends: id, payload: { ...item.payload, baseVersion: earlier.serverVersion } };
  if (item.payload.baseVersion !== undefined) return { ...sending, follows: id };
  // With no version the server would ignore the change (the earlier one clashed, or left no version), so turn it down here
  return { ...item, status: "rejected", error: { ...ALREADY_SENT } };
}

// `force`: ignore the backoff (the person pressed Send now)
export async function claimBatch(userId: string, now = Date.now(), limit = 25, force = false): Promise<OutboxItem[]> {
  const db = await offlineDb();
  const tx = db.transaction("outbox", "readwrite");
  const all = await tx.store.index("byUser").getAll(userId);
  const picked = pickReady(all, force ? Number.POSITIVE_INFINITY : now, limit).map((item) => claim(item, all, now));
  for (const item of picked) await tx.store.put(item);
  await tx.done;
  if (picked.length) outboxChanged();
  // Exactly these copies are posted, so what is marked sent later is what the server got
  return picked.filter((i) => i.status === "sending");
}
