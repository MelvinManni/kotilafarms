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
    // It goes as a fix of the first, so the server judges it as if it came with that entry
    expect(await claimBatch(user)).toMatchObject([{ mutationId: edit.mutationId, amends: first.mutationId, payload: { deaths: 3, baseVersion: 1 } }]);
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

  it("edits a log the phone knows has arrived as an ordinary change: the server's version, never a fix", async () => {
    await enqueue(log(2));
    const [first] = await claimBatch(user);
    await applyResults([{ mutationId: first!.mutationId, status: "applied", id: "log1", version: 1 }]);
    // Opened again from the phone's copy, which has no version
    const edit = await enqueue(log(3));
    expect(edit).toMatchObject({ status: "pending", payload: { deaths: 3, baseVersion: 1 } });
    expect(edit.follows).toBeUndefined();
    // Changed again before it goes: still based on that version
    expect(await enqueue(log(4))).toMatchObject({ mutationId: edit.mutationId, payload: { deaths: 4, baseVersion: 1 } });
    const [sent] = await claimBatch(user);
    expect(sent).toMatchObject({ mutationId: edit.mutationId, payload: { deaths: 4, baseVersion: 1 } });
    expect(sent!.amends).toBeUndefined();
  });

  it("turns a change down at once when the entry that arrived left no version", async () => {
    await enqueue(log(2));
    const [first] = await claimBatch(user);
    await applyResults([{ mutationId: first!.mutationId, status: "applied", id: "log1" }]);
    expect(await enqueue(log(3))).toMatchObject({ status: "rejected", error: { code: "ALREADY_SENT" } });
    expect(await claimBatch(user)).toEqual([]);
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

  it("sends a change queued behind a turned-down log as a plain entry once that one is removed", async () => {
    await enqueue(log(2));
    const first = await handOff();
    const edit = await enqueue(log(3));
    await claimBatch(user, Date.now(), 25, true);
    // The server saved nothing (say its feed type was deleted)
    await applyResults([{ mutationId: first.mutationId, status: "rejected", error: { code: "validation", message: "The farm records refused this entry." } }]);
    expect(await claimBatch(user, Date.now(), 25, true)).toEqual([]);
    await removeItem(first.mutationId);
    const [sent] = await claimBatch(user);
    expect(sent).toMatchObject({ mutationId: edit.mutationId, status: "sending", payload: { deaths: 3 } });
    expect(sent!.follows).toBeUndefined();
    expect(sent!.amends).toBeUndefined();
    expect(sent!.payload.baseVersion).toBeUndefined();
  });

  it("goes on from the change before a turned-down one", async () => {
    await enqueue(log(2));
    const first = await handOff();
    const second = await enqueue(log(3));
    await claimBatch(user, Date.now(), 25, true);
    await applyResults([{ mutationId: first.mutationId, status: "applied", id: "log1", version: 1 }]);
    expect(await claimBatch(user)).toMatchObject([{ mutationId: second.mutationId, payload: { baseVersion: 1 } }]);
    // A third change while the second is on its way; the server turns the second down
    const third = await enqueue(log(4));
    await applyResults([{ mutationId: second.mutationId, status: "rejected", error: { code: "validation", message: "The farm records refused this entry." } }]);
    await removeItem(second.mutationId);
    expect(await claimBatch(user)).toMatchObject([{ mutationId: third.mutationId, follows: first.mutationId, amends: first.mutationId, payload: { deaths: 4, baseVersion: 1 } }]);
  });

  it("sends a change that already left the phone again exactly as it went", async () => {
    await enqueue(log(2));
    const first = await handOff();
    const edit = await enqueue(log(3));
    await claimBatch(user, Date.now(), 25, true);
    await applyResults([{ mutationId: first.mutationId, status: "applied", id: "log1", version: 1 }]);
    const [went] = await claimBatch(user);
    await backOff([edit.mutationId]);
    // Even if the earlier entry is gone, the copy the server may hold must not change
    await (await offlineDb()).delete("outbox", first.mutationId);
    const [again] = await claimBatch(user, Date.now(), 25, true);
    expect(again).toMatchObject({ mutationId: edit.mutationId, amends: went!.amends, payload: went!.payload });
  });

  it("adds nothing when the same log is saved again after the earlier copy picked up its version", async () => {
    await enqueue(log(2));
    const first = await handOff();
    await enqueue(log(3));
    await claimBatch(user, Date.now(), 25, true);
    await applyResults([{ mutationId: first.mutationId, status: "applied", id: "log1", version: 1 }]);
    const [second] = await claimBatch(user);
    expect(second!.payload.baseVersion).toBe(1);
    // Opened again from the phone's copy (no version) and saved unchanged
    expect((await enqueue(log(3))).mutationId).toBe(second!.mutationId);
    expect(await listOutbox(user)).toHaveLength(2);
  });

  it("still sends the same values when they are built on someone else's newer change", async () => {
    await enqueue(log(2));
    const [first] = await claimBatch(user);
    await applyResults([{ mutationId: first!.mutationId, status: "applied", id: "log1", version: 1 }]);
    // Someone set it to 5 (version 2); the person puts it back to 2
    const back = await enqueue(log(2, { baseVersion: 2 }));
    expect(back.mutationId).not.toBe(first!.mutationId);
    expect(await claimBatch(user)).toMatchObject([{ mutationId: back.mutationId, payload: { deaths: 2, baseVersion: 2 } }]);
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
