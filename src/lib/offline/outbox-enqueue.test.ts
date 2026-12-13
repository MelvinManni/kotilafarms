// Editing an entry that may already be on the server never reuses its mutationId, and never loses the change quietly
import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { offlineDb, resetOfflineDbForTests } from "@/lib/offline/idb";
import { applyResults, backOff, listOutbox, removeItem, resetStuck } from "@/lib/offline/outbox";
import { claimBatch } from "@/lib/offline/outbox-claim";
import { enqueue } from "@/lib/offline/outbox-enqueue";
import type { OutboxItem } from "@/lib/offline/outbox-types";

const user = "u1";
const log = (deaths: number, extra: Record<string, unknown> = {}) => ({ type: "dailyLog.upsert" as const, clientId: "c1", userId: user, payload: { setId: "s4", date: "2026-09-26", deaths, ...extra } });
const expense = (amount: number) => ({ type: "expense.create" as const, clientId: "e1", userId: user, payload: { date: "2026-09-26", categoryId: "k1", amount, setId: null, overhead: true } });

// Sent once, but the reply never came back (timeout, a 5xx after saving)
async function handOff() {
  const [item] = await claimBatch(user);
  await backOff([item!.mutationId]);
  return item!;
}

beforeEach(() => {
  indexedDB = new IDBFactory();
  resetOfflineDbForTests();
});

describe("enqueue after the entry has left the phone", () => {
  it("queues a log change as a new mutation that follows the first, which keeps its payload", async () => {
    await enqueue(log(2));
    const first = await handOff();
    const edit = await enqueue(log(3));
    expect(edit).toMatchObject({ status: "pending", follows: first.mutationId });
    expect(edit.mutationId).not.toBe(first.mutationId);
    expect((await listOutbox(user)).map((i) => [i.mutationId, i.payload.deaths])).toEqual([[first.mutationId, 2], [edit.mutationId, 3]]);
    // The first goes again unchanged (the server answers "duplicate"), then the change as an edit of what it got
    expect((await claimBatch(user, Date.now(), 25, true)).map((i) => i.mutationId)).toEqual([first.mutationId]);
    await applyResults([{ mutationId: first.mutationId, status: "duplicate", id: "log1", version: 1 }]);
    expect(await claimBatch(user)).toMatchObject([{ mutationId: edit.mutationId, payload: { deaths: 3, baseVersion: 1 } }]);
  });

  it("treats a send reset after a crash as handed off", async () => {
    const first = await enqueue(log(2), 0);
    await claimBatch(user, 0);
    await resetStuck(3 * 60_000);
    expect((await enqueue(log(3))).mutationId).not.toBe(first.mutationId);
  });

  it("reads entries saved by older code: tried once means handed off, never tried means still editable", async () => {
    const db = await offlineDb();
    const old = (mutationId: string, clientId: string, attempts: number): OutboxItem => ({ ...log(2), clientId, mutationId, createdAt: "2026-09-26T08:00:00.000Z", order: attempts, status: "pending", attempts, nextAttemptAt: "2026-09-26T08:00:00.000Z" });
    await db.put("outbox", old("m-tried", "c1", 1));
    await db.put("outbox", old("m-fresh", "c2", 0));
    expect((await enqueue(log(3))).mutationId).not.toBe("m-tried");
    expect((await enqueue({ ...log(3), clientId: "c2" })).mutationId).toBe("m-fresh");
    // An old "sending" entry freed after a crash stays handed off
    await db.put("outbox", { ...old("m-sending", "c3", 0), status: "sending", sendingSince: "2026-09-26T08:00:00.000Z" });
    await resetStuck(Date.parse("2026-09-26T09:00:00.000Z"));
    expect((await enqueue({ ...log(3), clientId: "c3" })).mutationId).not.toBe("m-sending");
  });

  it("keeps the version the form gave when the earlier change was already confirmed", async () => {
    await enqueue(log(2));
    const [first] = await claimBatch(user);
    await applyResults([{ mutationId: first!.mutationId, status: "applied", id: "log1", version: 1 }]);
    // Someone else changed it since; the form shows their version 5
    const edit = await enqueue(log(3, { baseVersion: 5 }));
    expect(edit.follows).toBeUndefined();
    expect(await claimBatch(user)).toMatchObject([{ payload: { baseVersion: 5 } }]);
  });

  it("turns a log change down on the phone when there is no version to base it on", async () => {
    await enqueue(log(2));
    const first = await handOff();
    const edit = await enqueue(log(3));
    await applyResults([{ mutationId: first.mutationId, status: "conflict", conflictId: "k1" }]);
    // The person drops the clash; the server would ignore a change with no version, so it isn't sent
    await removeItem(first.mutationId);
    expect(await claimBatch(user)).toEqual([]);
    expect((await listOutbox(user)).find((i) => i.mutationId === edit.mutationId)).toMatchObject({ status: "rejected", error: { code: "ALREADY_SENT" } });
  });

  it("turns down a changed create at once, and still sends the first copy", async () => {
    await enqueue(expense(12_000));
    const first = await handOff();
    const edit = await enqueue(expense(15_000));
    expect(edit).toMatchObject({ status: "rejected", error: { code: "ALREADY_SENT" } });
    expect(edit.mutationId).not.toBe(first.mutationId);
    expect(await claimBatch(user, Date.now(), 25, true)).toMatchObject([{ mutationId: first.mutationId, payload: { amount: 12_000 } }]);
  });

  it("adds nothing when the same entry is saved again", async () => {
    await enqueue(expense(12_000));
    const first = await handOff();
    expect((await enqueue(expense(12_000))).mutationId).toBe(first.mutationId);
    expect(await listOutbox(user)).toHaveLength(1);
  });
});
