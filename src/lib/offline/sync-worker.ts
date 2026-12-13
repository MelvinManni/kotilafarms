// Send the outbox to /api/sync: one runner across tabs, batches of 25, back off on trouble (docs/07-offline-sync.md)
import { MAX_BATCH, type SyncResult } from "@/schemas/sync";
import { deviceId } from "@/lib/offline/device-id";
import { writeMeta } from "@/lib/offline/idb";
import { applyResults, backOff, listOutbox, pendingSummary, pruneSent, resetStuck } from "@/lib/offline/outbox";
import { claimBatch } from "@/lib/offline/outbox-claim";
import type { OutboxItem } from "@/lib/offline/outbox-types";

export type SyncOutcome = "done" | "offline" | "unauthorized" | "busy";

let running = false;

// A send that hangs this long counts as no signal: the entries stay handed off and back off
const SEND_TIMEOUT_MS = 60_000;

async function post(userId: string, batch: OutboxItem[]) {
  const all = await listOutbox(userId);
  return fetch("/api/sync", {
    method: "POST",
    // Older phones lack AbortSignal.timeout; they send without one rather than not at all
    signal: typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(SEND_TIMEOUT_MS) : undefined,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      deviceId: await deviceId(),
      userAgent: navigator.userAgent.slice(0, 300),
      pending: { count: pendingSummary(all).length, summary: pendingSummary(all).slice(0, 50) },
      mutations: batch.map((i) => ({ mutationId: i.mutationId, clientId: i.clientId, type: i.type, payload: i.payload, userId: i.userId, enteredOfflineAt: i.enteredOfflineAt, amends: i.amends })),
    }),
  });
}

// `force`: send everything waiting now, ignoring the backoff (the person pressed Send now)
async function run(userId: string, results: SyncResult[], force: boolean): Promise<SyncOutcome> {
  await resetStuck();
  await pruneSent();
  let sent = false;
  for (let round = 0; round < 8; round++) {
    const batch = await claimBatch(userId, Date.now(), MAX_BATCH, force);
    if (!batch.length) break;
    const ids = batch.map((i) => i.mutationId);
    let res: Response;
    try {
      res = await post(userId, batch);
    } catch {
      // No signal, or no answer within the timeout
      await backOff(ids);
      return "offline";
    }
    if (res.status === 401) {
      // Signed out on this device: keep everything, send after the next sign-in
      await backOff(ids, Date.now() - 60 * 60_000);
      return "unauthorized";
    }
    if (!res.ok) {
      await backOff(ids);
      return "done";
    }
    // A reply that isn't ours (a Wi-Fi sign-in page, say) answers nothing
    const body = (await res.json().catch(() => null)) as { results?: unknown } | null;
    const answered = (Array.isArray(body?.results) ? (body.results as SyncResult[]) : []).filter((r) => ids.includes(r?.mutationId));
    await applyResults(answered);
    // Anything the server didn't answer for is tried again later, never left "sending"
    const missing = ids.filter((id) => !answered.some((r) => r.mutationId === id));
    if (missing.length) await backOff(missing);
    if (!answered.length) return "offline";
    results.push(...answered);
    sent = true;
  }
  // Tell the server what is still waiting here now, so Today stops saying it's on this phone
  if (sent) await post(userId, []).catch(() => undefined);
  await writeMeta("lastSyncedAt", new Date().toISOString());
  return "done";
}

export async function syncNow(userId: string, { force = false } = {}): Promise<{ outcome: SyncOutcome; results: SyncResult[] }> {
  const results: SyncResult[] = [];
  const job = async () => ({ outcome: await run(userId, results, force), results });
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("kotila-sync", { ifAvailable: true }, async (lock) => (lock ? job() : { outcome: "busy" as const, results }));
  }
  if (running) return { outcome: "busy", results };
  running = true;
  try {
    return await job();
  } finally {
    running = false;
  }
}
