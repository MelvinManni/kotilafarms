// Outbox: every offline-capable write is saved here first, then sent by the sync worker (saving: outbox-enqueue; claiming: outbox-claim)
import type { SyncResult } from "@/schemas/sync";
import { nextAttemptAt } from "@/lib/offline/backoff";
import { offlineDb } from "@/lib/offline/idb";
import { outboxChanged } from "@/lib/offline/outbox-events";
import type { OutboxItem } from "@/lib/offline/outbox-types";
import { pickReady } from "@/lib/offline/pick-ready";

const STUCK_MS = 2 * 60_000;
const KEEP_SENT_MS = 7 * 24 * 60 * 60_000;

export async function listOutbox(userId?: string): Promise<OutboxItem[]> {
  const db = await offlineDb();
  const items = userId ? await db.getAllFromIndex("outbox", "byUser", userId) : await db.getAll("outbox");
  return items.sort((a, b) => a.order - b.order);
}

// Due to send, oldest first (a look only: the worker claims with claimBatch)
export async function readyToSend(userId: string, now = Date.now(), limit = 25): Promise<OutboxItem[]> {
  return pickReady(await listOutbox(userId), now, limit);
}

async function update(mutationIds: string[], change: (item: OutboxItem) => OutboxItem) {
  const db = await offlineDb();
  const tx = db.transaction("outbox", "readwrite");
  for (const id of mutationIds) {
    const item = await tx.store.get(id);
    if (item) await tx.store.put(change(item));
  }
  await tx.done;
  outboxChanged();
}

// Network trouble or a server hiccup: back to pending, later
export const backOff = (ids: string[], now = Date.now()) =>
  update(ids, (i) => ({ ...i, status: "pending", sendingSince: undefined, handedOff: true, attempts: i.attempts + 1, nextAttemptAt: nextAttemptAt(i.attempts, now) }));

export async function applyResults(results: SyncResult[], now = Date.now()) {
  const byId = new Map(results.map((r) => [r.mutationId, r]));
  await update([...byId.keys()], (i) => {
    const r = byId.get(i.mutationId)!;
    if (r.status === "applied" || r.status === "duplicate") return { ...i, status: "sent", sentAt: new Date(now).toISOString(), serverId: r.id, serverVersion: r.version, sendingSince: undefined, error: undefined };
    if (r.status === "conflict") return { ...i, status: "conflict", conflictId: r.conflictId, sendingSince: undefined };
    if (r.status === "rejected") return { ...i, status: "rejected", error: r.error, sendingSince: undefined };
    return { ...i, status: "pending", sendingSince: undefined, attempts: i.attempts + 1, nextAttemptAt: nextAttemptAt(i.attempts, now), error: r.error };
  });
}

const isStuck = (i: OutboxItem, now: number) => i.status === "sending" && now - Date.parse(i.sendingSince ?? i.createdAt) > STUCK_MS;

// A send that never finished (tab closed, crash): safe to send again, the server's ledger drops repeats
export async function resetStuck(now = Date.now()) {
  const stuck = (await listOutbox()).filter((i) => isStuck(i, now));
  // Checked again inside the write, in case the send finished meanwhile; still handed off, so the payload can't change
  if (stuck.length) await update(stuck.map((i) => i.mutationId), (i) => (isStuck(i, now) ? { ...i, status: "pending", sendingSince: undefined, handedOff: true } : i));
}

// Every sync trigger runs this: frees a stuck send first, so an entry stuck alone still goes
export async function workWaiting(userId: string, now = Date.now()): Promise<boolean> {
  await resetStuck(now);
  return (await readyToSend(userId, now)).length > 0;
}

// Only the person, on purpose, removes an entry that was turned down or that clashed
export async function removeItem(mutationId: string) {
  const db = await offlineDb();
  const tx = db.transaction("outbox", "readwrite");
  const item = await tx.store.get(mutationId);
  // A turned-down change saved nothing, so a change queued behind it goes on from what it followed (or alone)
  if (item?.status === "rejected") {
    for (const next of await tx.store.index("byClient").getAll(item.clientId)) {
      if (next.follows === mutationId) await tx.store.put({ ...next, follows: item.follows });
    }
  }
  await tx.store.delete(mutationId);
  await tx.done;
  outboxChanged();
}

// Sent entries go after 7 days, unless a change not yet sent still takes its version from one
export async function pruneSent(now = Date.now()) {
  const db = await offlineDb();
  const tx = db.transaction("outbox", "readwrite");
  const all = await tx.store.getAll();
  const needed = new Set(all.filter((i) => i.status !== "sent").flatMap((i) => [i.follows, i.amends]));
  for (const i of all) {
    if (i.status === "sent" && !needed.has(i.mutationId) && now - Date.parse(i.sentAt ?? i.createdAt) > KEEP_SENT_MS) await tx.store.delete(i.mutationId);
  }
  await tx.done;
}

// What the phone tells the server is still waiting here (for "on Chinedu's phone")
export function pendingSummary(items: OutboxItem[]) {
  return items
    .filter((i) => i.status === "pending" || i.status === "sending")
    .map((i) => ({ type: i.type, setId: (i.payload.setId as string | null | undefined) ?? null, date: i.payload.date as string | undefined }));
}
