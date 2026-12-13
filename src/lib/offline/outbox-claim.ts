// Take the next batch to send: pick it and mark it "sending" in one transaction, so no edit can slip in between
import { ALREADY_SENT } from "@/lib/offline/already-sent";
import { offlineDb } from "@/lib/offline/idb";
import { outboxChanged } from "@/lib/offline/outbox-events";
import type { OutboxItem } from "@/lib/offline/outbox-types";
import { pickReady } from "@/lib/offline/pick-ready";

function claim(item: OutboxItem, all: OutboxItem[], now: number): OutboxItem {
  const sending: OutboxItem = { ...item, status: "sending", sendingSince: new Date(now).toISOString(), handedOff: true };
  if (!item.follows) return sending;
  // A later change to a log is based on the version its earlier change got
  const base = all.find((i) => i.mutationId === item.follows)?.serverVersion;
  if (base !== undefined) return { ...sending, payload: { ...item.payload, baseVersion: base } };
  if (item.payload.baseVersion !== undefined) return sending;
  // With no version the server would ignore the change, so turn it down here where the person sees it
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
