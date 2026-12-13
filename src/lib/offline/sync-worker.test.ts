// Sync worker against a stubbed /api/sync: sends, keeps everything on failure, pauses when signed out
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetOfflineDbForTests } from "@/lib/offline/idb";
import { listOutbox } from "@/lib/offline/outbox";
import { enqueue } from "@/lib/offline/outbox-enqueue";
import { syncNow } from "@/lib/offline/sync-worker";

const user = "u1";
const entry = (clientId: string) => ({ type: "dailyLog.upsert" as const, clientId, userId: user, payload: { setId: "s4", date: "2026-09-26", deaths: 1 } });

type Body = { mutations: { mutationId: string; payload: Record<string, unknown>; amends?: string }[] };
const reply = (fn: (body: Body) => unknown) =>
  vi.fn(async (_url: string, init: RequestInit) => Response.json(fn(JSON.parse(String(init.body)) as Body)));

beforeEach(() => {
  indexedDB = new IDBFactory();
  resetOfflineDbForTests();
});
afterEach(() => vi.unstubAllGlobals());

describe("syncNow", () => {
  it("sends waiting entries and marks them sent", async () => {
    await enqueue(entry("c1"));
    await enqueue(entry("c2"));
    const fetchMock = reply((b) => ({ results: b.mutations.map((m) => ({ mutationId: m.mutationId, status: "applied", id: "x", version: 1 })) }));
    vi.stubGlobal("fetch", fetchMock);
    expect((await syncNow(user)).outcome).toBe("done");
    expect((await listOutbox(user)).map((i) => i.status)).toEqual(["sent", "sent"]);
    // One batch, then a heartbeat so the server knows nothing is waiting
    expect(JSON.parse(String(fetchMock.mock.calls[1]![1].body)).pending.count).toBe(0);
  });

  it("keeps entries when the network drops, to try later", async () => {
    await enqueue(entry("c1"));
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    expect((await syncNow(user)).outcome).toBe("offline");
    expect((await listOutbox(user))[0]).toMatchObject({ status: "pending", attempts: 1 });
  });

  it("keeps entries when signed out", async () => {
    await enqueue(entry("c1"));
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 401 })));
    expect((await syncNow(user)).outcome).toBe("unauthorized");
    expect((await listOutbox(user))[0]!.status).toBe("pending");
  });

  it("treats the server's 'duplicate' after a lost reply as sent", async () => {
    await enqueue(entry("c1"));
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("reply lost"); }));
    await syncNow(user);
    vi.stubGlobal("fetch", reply((b) => ({ results: b.mutations.map((m) => ({ mutationId: m.mutationId, status: "duplicate", id: "log1", version: 1 })) })));
    // Pretend the retry time has come
    const [item] = await listOutbox(user);
    const { offlineDb } = await import("@/lib/offline/idb");
    await (await offlineDb()).put("outbox", { ...item!, nextAttemptAt: new Date(0).toISOString() });
    await syncNow(user);
    expect((await listOutbox(user))[0]).toMatchObject({ status: "sent", serverId: "log1" });
  });

  it("posts an edit made mid-send as its own change, after the first, with the version it got", async () => {
    await enqueue(entry("c1"));
    const posted: Body["mutations"][] = [];
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
      const b = JSON.parse(String(init.body)) as Body;
      if (b.mutations.length) posted.push(b.mutations);
      // The person saves a change while the first copy is on its way
      if (posted.length === 1 && b.mutations.length) await enqueue({ ...entry("c1"), payload: { ...entry("c1").payload, deaths: 4 } });
      return Response.json({ results: b.mutations.map((m) => ({ mutationId: m.mutationId, status: "applied", id: "log1", version: posted.length })) });
    }));
    await syncNow(user);
    expect(posted.map((batch) => batch.map((m) => [m.payload.deaths, m.payload.baseVersion]))).toEqual([[[1, undefined]], [[4, 1]]]);
    // The change says which of the person's entries it fixes
    expect(posted[1]![0]!.amends).toBe(posted[0]![0]!.mutationId);
    const items = await listOutbox(user);
    // What is marked sent is exactly what was posted
    expect(items.map((i) => [i.status, i.payload.deaths])).toEqual([["sent", 1], ["sent", 4]]);
    expect(new Set(posted.flat().map((m) => m.mutationId)).size).toBe(2);
  });

  it("sends an entry still in its backoff when the person presses Send now", async () => {
    await enqueue(entry("c1"));
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    await syncNow(user);
    vi.stubGlobal("fetch", reply((b) => ({ results: b.mutations.map((m) => ({ mutationId: m.mutationId, status: "applied", id: "x", version: 1 })) })));
    await syncNow(user);
    expect((await listOutbox(user))[0]!.status).toBe("pending");
    await syncNow(user, { force: true });
    expect((await listOutbox(user))[0]!.status).toBe("sent");
  });

  it("backs off an entry the server didn't answer for, instead of leaving it sending", async () => {
    await enqueue(entry("c1"));
    await enqueue(entry("c2"));
    vi.stubGlobal("fetch", reply((b) => ({ results: b.mutations.slice(0, 1).map((m) => ({ mutationId: m.mutationId, status: "applied", id: "x", version: 1 })) })));
    await syncNow(user);
    expect((await listOutbox(user)).map((i) => [i.status, i.attempts])).toEqual([["sent", 0], ["pending", 1]]);
  });

  it("gives up on a send with no answer after 60 seconds and keeps the entry to try later", async () => {
    await enqueue(entry("c1"));
    const timer = new AbortController();
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(timer.signal);
    // A send that never answers until its signal gives up
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => init.signal?.addEventListener("abort", () => reject(init.signal?.reason)))));
    const sync = syncNow(user);
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    timer.abort(new DOMException("The send took too long.", "TimeoutError"));
    expect((await sync).outcome).toBe("offline");
    expect(timeout).toHaveBeenCalledWith(60_000);
    expect((await listOutbox(user))[0]).toMatchObject({ status: "pending", attempts: 1, handedOff: true });
    timeout.mockRestore();
  });

  it("backs off everything when the reply isn't the server's (a Wi-Fi sign-in page)", async () => {
    await enqueue(entry("c1"));
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>Sign in to the Wi-Fi</html>", { status: 200 })));
    expect((await syncNow(user)).outcome).toBe("offline");
    expect((await listOutbox(user))[0]).toMatchObject({ status: "pending", attempts: 1 });
  });
});
