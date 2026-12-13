// Claiming a batch and editing an entry can't interleave: what is marked sent is always what was posted
import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { resetOfflineDbForTests } from "@/lib/offline/idb";
import { applyResults, listOutbox } from "@/lib/offline/outbox";
import { claimBatch } from "@/lib/offline/outbox-claim";
import { enqueue } from "@/lib/offline/outbox-enqueue";

const user = "u1";
const log = (deaths: number) => ({ type: "dailyLog.upsert" as const, clientId: "c1", userId: user, payload: { setId: "s4", date: "2026-09-26", deaths } });

beforeEach(() => {
  indexedDB = new IDBFactory();
  resetOfflineDbForTests();
});

describe("claimBatch", () => {
  it("sends an edit made before the claim", async () => {
    await enqueue(log(2));
    await enqueue(log(3));
    const [claimed] = await claimBatch(user);
    expect(claimed).toMatchObject({ status: "sending", handedOff: true, payload: { deaths: 3 } });
  });

  it("queues an edit made after the claim as a new change, never as the one on its way", async () => {
    await enqueue(log(2));
    const [posted] = await claimBatch(user);
    // The old race window: the batch is chosen, the post hasn't gone yet
    const edit = await enqueue(log(3));
    expect(edit.mutationId).not.toBe(posted!.mutationId);
    expect((await listOutbox(user)).find((i) => i.mutationId === posted!.mutationId)!.payload.deaths).toBe(2);
    await applyResults([{ mutationId: posted!.mutationId, status: "applied", id: "log1", version: 1 }]);
    const items = await listOutbox(user);
    expect(items.map((i) => [i.status, i.payload.deaths])).toEqual([["sent", 2], ["pending", 3]]);
    // The edit goes next, on the version the server just gave, as a fix of the entry that was on its way when it was made
    const [next] = await claimBatch(user);
    expect(next).toMatchObject({ mutationId: edit.mutationId, amends: posted!.mutationId, payload: { deaths: 3, baseVersion: 1 } });
  });

  it("never marks sent a payload that wasn't posted, whichever runs first", async () => {
    for (let round = 0; round < 10; round++) {
      indexedDB = new IDBFactory();
      resetOfflineDbForTests();
      await enqueue(log(2));
      const [claimed, edit] = await Promise.all([claimBatch(user), enqueue(log(3))]);
      const posted = claimed[0]!;
      await applyResults([{ mutationId: posted.mutationId, status: "applied", id: "log1", version: 1 }]);
      const items = await listOutbox(user);
      const sent = items.filter((i) => i.status === "sent");
      expect(sent.map((i) => i.payload)).toEqual([posted.payload]);
      // The edit was either in the post, or is still waiting to go
      if (edit.mutationId === posted.mutationId) expect(posted.payload.deaths).toBe(3);
      else expect(items.find((i) => i.mutationId === edit.mutationId)).toMatchObject({ status: "pending", payload: { deaths: 3 } });
    }
  });

  it("never marks sent a payload that wasn't posted when the edit starts first", async () => {
    for (let round = 0; round < 10; round++) {
      indexedDB = new IDBFactory();
      resetOfflineDbForTests();
      await enqueue(log(2));
      const [edit, claimed] = await Promise.all([enqueue(log(3)), claimBatch(user)]);
      const posted = claimed[0]!;
      await applyResults([{ mutationId: posted.mutationId, status: "applied", id: "log1", version: 1 }]);
      const items = await listOutbox(user);
      expect(items.filter((i) => i.status === "sent").map((i) => i.payload)).toEqual([posted.payload]);
      if (edit.mutationId === posted.mutationId) expect(posted.payload.deaths).toBe(3);
      else expect(items.find((i) => i.mutationId === edit.mutationId)).toMatchObject({ status: "pending", payload: { deaths: 3 } });
    }
  });
});
