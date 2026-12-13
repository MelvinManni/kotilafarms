// Saving through the outbox: a failed send never fails the save, and a change that can't be sent says so
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetOfflineDbForTests } from "@/lib/offline/idb";
import { backOff, listOutbox } from "@/lib/offline/outbox";
import { claimBatch } from "@/lib/offline/outbox-claim";
import { enqueue } from "@/lib/offline/outbox-enqueue";
import { submitViaOutbox } from "@/lib/offline/submit";
import { syncNow } from "@/lib/offline/sync-worker";

vi.mock("@/lib/offline/sync-worker", () => ({ syncNow: vi.fn() }));

const user = "u1";
const expense = (amount: number) => ({ type: "expense.create" as const, clientId: "e1", userId: user, payload: { date: "2026-09-26", amount } });

beforeEach(() => {
  indexedDB = new IDBFactory();
  resetOfflineDbForTests();
  vi.stubGlobal("navigator", { onLine: true });
  vi.mocked(syncNow).mockReset();
});
afterEach(() => vi.unstubAllGlobals());

describe("submitViaOutbox", () => {
  it("keeps the entry on the phone when sending throws", async () => {
    vi.mocked(syncNow).mockRejectedValue(new Error("IndexedDB hiccup"));
    const { item, state } = await submitViaOutbox(expense(12_000));
    expect(state).toBe("on-phone");
    expect((await listOutbox(user)).map((i) => i.mutationId)).toEqual([item.mutationId]);
  });

  it("turns down a changed entry that already left the phone, without sending", async () => {
    await enqueue(expense(12_000));
    const [first] = await claimBatch(user);
    await backOff([first!.mutationId]);
    const { item, state } = await submitViaOutbox(expense(15_000));
    expect(state).toBe("rejected");
    expect(item.error?.code).toBe("ALREADY_SENT");
    expect(syncNow).not.toHaveBeenCalled();
  });
});
