// Offline sync, server side: every entry arrives exactly once (docs/07-offline-sync.md › Tests that must exist)
import { and, eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { POST as addFeedType } from "@/app/api/feed/types/route";
import { PATCH as editLog } from "@/app/api/logs/[id]/route";
import { POST } from "@/app/api/sync/route";
import { auditEvents, dailyLogConflicts, dailyLogs, devices, expenseCategories, expenses, feedPurchases, healthRecords, ingredientPurchases, syncMutations, vetVisits } from "@/db/schema";
import { editDailyLog } from "@/server/services/daily-logs/edit";
import { correctionReason } from "@/server/services/daily-logs/own-correction";
import { processSync } from "@/server/services/sync/process";
import { apiState, signInAs } from "@test/api/state";
import { call, withApi } from "@test/api/with-api";
import { committedFarm } from "@test/db/committed-farm";
import { readyFarm } from "@test/db/farm";
import { makeSet } from "@test/db/sets";
import { testDb } from "@test/db/test-db";
import { waitForLockWait } from "@test/db/wait-for-lock";

const device = crypto.randomUUID();
const pending = { count: 0, summary: [] };
const logMutation = (userId: string, setId: string, over: Record<string, unknown> = {}, clientId = crypto.randomUUID()) => ({
  mutationId: crypto.randomUUID(), clientId, type: "dailyLog.upsert" as const, userId, enteredOfflineAt: "2026-09-26T17:40:00.000Z",
  payload: { setId, date: "2026-09-26", deaths: 2, tags: ["wet_litter"], ...over },
});
const sendFrom = (deviceId: string, mutations: unknown[]) => call(POST, { method: "POST", body: { deviceId, pending, mutations } });
const send = (mutations: unknown[]) => sendFrom(device, mutations);

describe("sync API", () => {
  it("applies an entry once, however often it is sent (lost reply, retry)", async () => {
    await withApi(async (tx) => {
      const { owner, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      signInAs(recorder);
      const m = logMutation(recorder.id, set.id);
      const first = await send([m]);
      expect(first.body.results[0]).toMatchObject({ status: "applied", version: 1 });
      const again = await send([m]);
      expect(again.body.results[0]).toMatchObject({ status: "duplicate", id: first.body.results[0].id });
      expect(await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id))).toHaveLength(1);
      const [log] = await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id));
      expect(log!.enteredOfflineAt?.toISOString()).toBe("2026-09-26T17:40:00.000Z");
      const [d] = await tx.select().from(devices).where(eq(devices.id, device));
      expect(d!.userId).toBe(recorder.id);
    });
  });

  it("refuses the same mutation id with a different payload, and writes nothing", async () => {
    await withApi(async (tx) => {
      const { owner, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      signInAs(recorder);
      const m = logMutation(recorder.id, set.id);
      await send([m]);
      const changed = await send([{ ...m, payload: { ...m.payload, deaths: 9 } }]);
      expect(changed.body.results[0]).toMatchObject({ status: "rejected", error: { code: "MUTATION_ID_REUSED" } });
      const [log] = await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id));
      expect(log!.deaths).toBe(2);
    });
  });

  it("turns two devices logging the same day into one conflict, even when replayed", async () => {
    await withApi(async (tx) => {
      const { owner, manager, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      signInAs(recorder);
      await send([logMutation(recorder.id, set.id)]);
      signInAs(manager);
      const theirs = logMutation(manager.id, set.id, { deaths: 5 });
      const a = await send([theirs]);
      const b = await send([theirs]);
      expect(a.body.results[0].status).toBe("conflict");
      expect(b.body.results[0]).toMatchObject({ status: "conflict", conflictId: a.body.results[0].conflictId });
      expect(await tx.select().from(dailyLogConflicts)).toHaveLength(1);
      expect(await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id))).toHaveLength(1);
    });
  });

  it("makes a stale offline edit a conflict and leaves the log unchanged", async () => {
    await withApi(async (tx) => {
      const { owner, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      signInAs(recorder);
      const clientId = crypto.randomUUID();
      await send([logMutation(recorder.id, set.id, {}, clientId)]);
      await send([logMutation(recorder.id, set.id, { deaths: 3, baseVersion: 1 }, clientId)]);
      const stale = await send([logMutation(recorder.id, set.id, { deaths: 7, baseVersion: 1 }, clientId)]);
      expect(stale.body.results[0].status).toBe("conflict");
      const [log] = await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id));
      expect(log).toMatchObject({ deaths: 3, version: 2 });
    });
  });

  it("takes a later change under a new entry id as an edit only with a version; a create keeps its first copy", async () => {
    await withApi(async (tx) => {
      const { owner, manager } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      signInAs(manager);
      const clientId = crypto.randomUUID();
      await send([logMutation(manager.id, set.id, {}, clientId)]);
      // No version: the server sees the same entry again and keeps it as it was (so the phone always adds one)
      const bare = await send([logMutation(manager.id, set.id, { deaths: 3 }, clientId)]);
      expect(bare.body.results[0]).toMatchObject({ status: "duplicate", version: 1 });
      const edit = await send([logMutation(manager.id, set.id, { deaths: 3, baseVersion: 1 }, clientId)]);
      expect(edit.body.results[0]).toMatchObject({ status: "applied", version: 2 });
      expect((await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id)))[0]).toMatchObject({ deaths: 3, version: 2 });
      // A changed create under a new entry id is not applied (so the phone turns it down instead of sending it)
      const [cat] = await tx.select().from(expenseCategories).where(eq(expenseCategories.key, "litter"));
      const bill = (amount: number) => ({ mutationId: crypto.randomUUID(), clientId: "8f1c6a52-3d1e-4c43-9b8e-2f6f5d1a7e10", type: "expense.create", userId: manager.id, payload: { date: "2026-09-26", categoryId: cat!.id, description: "Sawdust", amount, setId: set.id, overhead: false } });
      await send([bill(18_500)]);
      expect((await send([bill(20_000)])).body.results[0].status).toBe("duplicate");
      expect((await tx.select().from(expenses).where(eq(expenses.description, "Sawdust"))).map((e) => e.amount)).toEqual([18_500]);
    });
  });

  it("rejects entries that are wrong, from someone else, or not allowed — without stopping the rest", async () => {
    await withApi(async (tx) => {
      const { owner, manager, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      signInAs(recorder);
      const [cat] = await tx.select().from(expenseCategories).where(eq(expenseCategories.key, "other"));
      const res = await send([
        logMutation(recorder.id, set.id, { deaths: -1 }),
        logMutation(manager.id, set.id),
        { mutationId: crypto.randomUUID(), clientId: crypto.randomUUID(), type: "expense.create", userId: recorder.id, payload: { date: "2026-09-26", categoryId: cat!.id, description: "Diesel", amount: 12_000, setId: null, overhead: true } },
        logMutation(recorder.id, set.id, { date: "2026-09-25" }),
      ]);
      expect(res.body.results.map((r: { status: string; error?: { code: string } }) => [r.status, r.error?.code])).toEqual([
        ["rejected", "validation"], ["rejected", "WRONG_USER"], ["rejected", "forbidden"], ["applied", undefined],
      ]);
    });
  });

  it("saves a matching expense from another device and flags it as a likely repeat", async () => {
    await withApi(async (tx) => {
      const { owner, manager } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      const [cat] = await tx.select().from(expenseCategories).where(eq(expenseCategories.key, "litter"));
      const expense = (userId: string) => ({ mutationId: crypto.randomUUID(), clientId: crypto.randomUUID(), type: "expense.create", userId, payload: { date: "2026-09-26", categoryId: cat!.id, description: "Sawdust", amount: 18_500, setId: set.id, overhead: false } });
      signInAs(owner);
      const first = await send([expense(owner.id)]);
      signInAs(manager);
      const second = await send([expense(manager.id)]);
      expect(second.body.results[0]).toMatchObject({ status: "applied", possibleDuplicateOf: first.body.results[0].id });
    });
  });

  it("applies a feed purchase, ingredient buy, treatment and vet visit once each, however often they are sent", async () => {
    await withApi(async (tx) => {
      const { owner, manager } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      signInAs(manager);
      const grower = (await call(addFeedType, { method: "POST", body: { kind: "grower", brand: "Breedwell", kgPerBag: 50 } })).body;
      const entry = (type: string, payload: Record<string, unknown>) => ({ mutationId: crypto.randomUUID(), clientId: crypto.randomUUID(), type, userId: manager.id, enteredOfflineAt: "2026-09-26T07:15:00.000Z", payload });
      const entries = [
        entry("feedPurchase.create", { date: "2026-09-25", feedTypeId: grower.id, bags: 4, pricePerBag: 24_800, total: 99_200, setId: set.id, overhead: false }),
        entry("ingredientPurchase.create", { date: "2026-09-25", setId: set.id, ingredient: "Maize", quantity: 50, unit: "kg", unitCost: 600, total: 30_000 }),
        entry("healthRecord.create", { date: "2026-09-25", setId: set.id, item: "Elrox", cost: 4_500 }),
        entry("vetVisit.create", { date: "2026-09-25", setId: null, overhead: true, vetName: "Dr Okafor", cost: 15_000 }),
      ];
      type Result = { status: string; id: string; version: number };
      const first = (await send(entries)).body.results as Result[];
      expect(first.map((r) => [r.status, r.version])).toEqual(Array(4).fill(["applied", 1]));
      // The same entries again (lost reply), and the same records under new entry ids (sent from the form twice)
      const again = (await send(entries)).body.results as Result[];
      const resent = (await send(entries.map((e) => ({ ...e, mutationId: crypto.randomUUID() })))).body.results as Result[];
      for (const replay of [again, resent]) expect(replay.map((r) => [r.status, r.id])).toEqual(first.map((r) => ["duplicate", r.id]));
      for (const table of [feedPurchases, ingredientPurchases, healthRecords, vetVisits]) expect(await tx.select().from(table)).toHaveLength(1);
      // The Set's day-olds, then one expense for each entry
      const amounts = (await tx.select().from(expenses)).map((e) => e.amount).sort((a, b) => a - b);
      expect(amounts).toEqual([4_500, 15_000, 30_000, 99_200, 475_000]);
      // The audit trail says which phone sent it and when it was typed
      for (const r of [first[0]!, first[3]!]) expect((await tx.select().from(auditEvents).where(eq(auditEvents.rowId, r.id)))[0]).toMatchObject({ deviceId: device, enteredOfflineAt: new Date("2026-09-26T07:15:00.000Z") });
    });
  });

  it("keeps feed, medicine and vet entries to owners and managers, and feed off an offline expense", async () => {
    await withApi(async (tx) => {
      const { owner, manager, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      signInAs(recorder);
      const vet = { mutationId: crypto.randomUUID(), clientId: crypto.randomUUID(), type: "vetVisit.create", userId: recorder.id, payload: { date: "2026-09-25", setId: set.id, vetName: "Dr Okafor" } };
      expect((await send([vet])).body.results[0]).toMatchObject({ status: "rejected", error: { code: "forbidden" } });
      signInAs(manager);
      const [feed] = await tx.select().from(expenseCategories).where(eq(expenseCategories.key, "feed"));
      const expense = { mutationId: crypto.randomUUID(), clientId: crypto.randomUUID(), type: "expense.create", userId: manager.id, payload: { date: "2026-09-25", categoryId: feed!.id, amount: 99_200, setId: set.id, overhead: false } };
      expect((await send([expense])).body.results[0]).toMatchObject({ status: "rejected", error: { code: "validation", message: "Record feed under Feed." } });
      expect(await tx.select().from(vetVisits)).toHaveLength(0);
    });
  });
});

describe("sync: a fix of your own entry made before it arrived", () => {
  // Logged on the 26th with no signal, fixed on the phone, and both arrive the next morning
  const fixOf = (first: { mutationId: string }, userId: string, setId: string, clientId: string, over: Record<string, unknown> = {}) => ({
    ...logMutation(userId, setId, { deaths: 3, baseVersion: 1, ...over }, clientId),
    amends: first.mutationId,
  });

  it("applies a recorder's or manager's fix the next morning, with a reason in the history", async () => {
    await withApi(async (tx) => {
      const { owner, manager, recorder } = await readyFarm(tx);
      apiState.today = "2026-09-27";
      for (const person of [recorder, manager]) {
        const set = await makeSet(tx, owner, { pen: `${person.role} pen` });
        signInAs(person);
        const clientId = crypto.randomUUID();
        const first = logMutation(person.id, set.id, {}, clientId);
        expect((await send([first])).body.results[0]).toMatchObject({ status: "applied", version: 1 });
        // The same change, not marked as a fix, is a next-day edit: recorders can't, managers must say why
        const plain = logMutation(person.id, set.id, { deaths: 3, baseVersion: 1 }, clientId);
        expect((await send([plain])).body.results[0]).toMatchObject({ status: "rejected", error: { code: person.role === "recorder" ? "forbidden" : "validation" } });
        expect((await send([fixOf(first, person.id, set.id, clientId)])).body.results[0]).toMatchObject({ status: "applied", version: 2 });
        const [log] = await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id));
        expect(log).toMatchObject({ deaths: 3, version: 2 });
        const [change] = await tx.select().from(auditEvents).where(and(eq(auditEvents.rowId, log!.id), eq(auditEvents.field, "deaths")));
        // The history names the entry that was fixed
        expect(change).toMatchObject({ oldValue: 2, newValue: 3, reason: `Corrected before it reached the farm records (entry ${first.mutationId.slice(0, 8)})`, userId: person.id });
        expect(change!.reason).toBe(correctionReason(first.mutationId));
      }
    });
  });

  it("makes a fix a conflict when someone else changed the log in between, and never applies it", async () => {
    await withApi(async (tx) => {
      const { owner, manager, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      apiState.today = "2026-09-27";
      signInAs(recorder);
      const clientId = crypto.randomUUID();
      const first = logMutation(recorder.id, set.id, {}, clientId);
      const { id } = (await send([first])).body.results[0];
      signInAs(manager);
      expect((await call(editLog, { method: "PATCH", params: { id }, body: { baseVersion: 1, deaths: 4, reason: "Counted again" } })).status).toBe(200);
      signInAs(recorder);
      expect((await send([fixOf(first, recorder.id, set.id, clientId)])).body.results[0].status).toBe("conflict");
      // Built on the manager's version it is no fix of the recorder's entry, so the usual rules hold
      expect((await send([fixOf(first, recorder.id, set.id, clientId, { baseVersion: 2 })])).body.results[0]).toMatchObject({ status: "rejected", error: { code: "forbidden" } });
      expect((await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id)))[0]).toMatchObject({ deaths: 4, version: 2 });
    });
  });

  it("never lets a recorder change someone else's log by naming their own resend of it", async () => {
    await withApi(async (tx) => {
      const { owner, manager, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      apiState.today = "2026-09-29";
      signInAs(manager);
      const clientId = crypto.randomUUID();
      await send([logMutation(manager.id, set.id, {}, clientId)]);
      // The log's clientId is in every Set's log list; sent again with no version it only answers "duplicate"
      signInAs(recorder);
      const resend = logMutation(recorder.id, set.id, { deaths: 0 }, clientId);
      expect((await send([resend])).body.results[0]).toMatchObject({ status: "duplicate" });
      expect((await send([fixOf(resend, recorder.id, set.id, clientId, { deaths: 9 })])).body.results[0]).toMatchObject({ status: "rejected", error: { code: "forbidden" } });
      expect((await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id)))[0]).toMatchObject({ deaths: 2, version: 1 });
      expect(await tx.select().from(auditEvents).where(and(eq(auditEvents.table, "daily_logs"), eq(auditEvents.action, "update")))).toHaveLength(0);
    });
  });

  it("follows the usual rules when the fix comes from another phone or browser", async () => {
    await withApi(async (tx) => {
      const { owner, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      apiState.today = "2026-09-27";
      signInAs(recorder);
      const clientId = crypto.randomUUID();
      const first = logMutation(recorder.id, set.id, {}, clientId);
      await send([first]);
      expect((await sendFrom(crypto.randomUUID(), [fixOf(first, recorder.id, set.id, clientId)])).body.results[0]).toMatchObject({ status: "rejected", error: { code: "forbidden" } });
      expect((await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id)))[0]).toMatchObject({ deaths: 2, version: 1 });
    });
  });

  it("follows the usual rules when the entry it names arrived more than 7 days ago", async () => {
    await withApi(async (tx) => {
      const { owner, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      apiState.today = "2026-09-27";
      signInAs(recorder);
      const clientId = crypto.randomUUID();
      const first = logMutation(recorder.id, set.id, {}, clientId);
      await send([first]);
      const arrived = (days: number) => tx.update(syncMutations).set({ receivedAt: sql`now() - make_interval(days => ${days})` }).where(eq(syncMutations.mutationId, first.mutationId));
      await arrived(8);
      expect((await send([fixOf(first, recorder.id, set.id, clientId)])).body.results[0]).toMatchObject({ status: "rejected", error: { code: "forbidden" } });
      await arrived(6);
      expect((await send([fixOf(first, recorder.id, set.id, clientId)])).body.results[0]).toMatchObject({ status: "applied", version: 2 });
    });
  });

  it("follows the usual rules when the log itself was started more than 7 days ago", async () => {
    await withApi(async (tx) => {
      const { owner, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      apiState.today = "2026-09-27";
      signInAs(recorder);
      const clientId = crypto.randomUUID();
      const first = logMutation(recorder.id, set.id, {}, clientId);
      await send([first]);
      // The entry is fresh, but the log is old: each fix must not restart the 7 days
      await tx.update(dailyLogs).set({ createdAt: sql`now() - make_interval(days => 8)` }).where(eq(dailyLogs.setId, set.id));
      expect((await send([fixOf(first, recorder.id, set.id, clientId)])).body.results[0]).toMatchObject({ status: "rejected", error: { code: "forbidden" } });
      expect((await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id)))[0]).toMatchObject({ deaths: 2, version: 1 });
    });
  });

  it("follows the usual rules when the person fixing the log didn't start it", async () => {
    await withApi(async (tx) => {
      const { owner, manager, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      apiState.today = "2026-09-27";
      signInAs(recorder);
      const clientId = crypto.randomUUID();
      await send([logMutation(recorder.id, set.id, {}, clientId)]);
      // A manager's reasoned edit of the recorder's log can't vouch for a second edit with no reason
      signInAs(manager);
      const edit = logMutation(manager.id, set.id, { deaths: 3, baseVersion: 1, reason: "Counted again" }, clientId);
      expect((await send([edit])).body.results[0]).toMatchObject({ status: "applied", version: 2 });
      expect((await send([fixOf(edit, manager.id, set.id, clientId, { deaths: 4, baseVersion: 2 })])).body.results[0]).toMatchObject({ status: "rejected" });
      expect((await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id)))[0]).toMatchObject({ deaths: 3, version: 2 });
    });
  });

  it("follows the usual rules when the entry it names is someone else's", async () => {
    await withApi(async (tx) => {
      const { owner, manager, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      apiState.today = "2026-09-27";
      signInAs(manager);
      const clientId = crypto.randomUUID();
      const theirs = logMutation(manager.id, set.id, {}, clientId);
      await send([theirs]);
      signInAs(recorder);
      expect((await send([fixOf(theirs, recorder.id, set.id, clientId)])).body.results[0]).toMatchObject({ status: "rejected", error: { code: "forbidden" } });
      expect((await tx.select().from(dailyLogs).where(eq(dailyLogs.setId, set.id)))[0]).toMatchObject({ deaths: 2, version: 1 });
    });
  });
});

describe("sync under a race", () => {
  it("two copies of one request at the same moment make one row: one applied, one duplicate", async () => {
    const db = testDb();
    const farm = await committedFarm(db);
    const m = logMutation(farm.owner.id, farm.set.id);
    const req = { deviceId: crypto.randomUUID(), pending, mutations: [m] };
    try {
      const [a, b] = await Promise.all([processSync(db, req, farm.owner, "2026-09-26"), processSync(db, { ...req, deviceId: req.deviceId }, farm.owner, "2026-09-26")]);
      expect([a[0]!.status, b[0]!.status].sort()).toEqual(["applied", "duplicate"]);
      expect(await db.select().from(dailyLogs).where(eq(dailyLogs.setId, farm.set.id))).toHaveLength(1);
    } finally {
      await farm.remove();
    }
  });

  // A manager's change to the log, saved but not yet committed while `during` runs
  async function whileManagerEdits(db: ReturnType<typeof testDb>, farm: Awaited<ReturnType<typeof committedFarm>>, logId: string, during: () => Promise<unknown>) {
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    let editing!: Promise<unknown>;
    await new Promise<void>((locked) => {
      editing = db.transaction(async (tx) => {
        await editDailyLog(tx, logId, { baseVersion: 1, deaths: 4, reason: "Counted again" }, farm.manager, "2026-09-27");
        locked();
        await held;
      });
    });
    const other = during();
    // Commit the manager's change only once the other write is waiting on it
    await waitForLockWait(db);
    release();
    await editing;
    return other;
  }

  it("makes a fix a conflict when a manager's change lands between its checks and its write", async () => {
    const db = testDb();
    const farm = await committedFarm(db);
    const deviceId = crypto.randomUUID();
    const clientId = crypto.randomUUID();
    const first = logMutation(farm.recorder.id, farm.set.id, {}, clientId);
    try {
      const [sent] = await processSync(db, { deviceId, pending, mutations: [first] }, farm.recorder, "2026-09-26");
      const fix = { ...logMutation(farm.recorder.id, farm.set.id, { deaths: 3, baseVersion: 1 }, clientId), amends: first.mutationId };
      const [result] = (await whileManagerEdits(db, farm, sent!.id!, () => processSync(db, { deviceId, pending, mutations: [fix] }, farm.recorder, "2026-09-27"))) as Awaited<ReturnType<typeof processSync>>;
      expect(result).toMatchObject({ status: "conflict" });
      expect((await db.select().from(dailyLogs).where(eq(dailyLogs.setId, farm.set.id)))[0]).toMatchObject({ deaths: 4, version: 2 });
    } finally {
      await farm.remove();
    }
  });

  it("refuses an edit when a manager's change lands between its version check and its write", async () => {
    const db = testDb();
    const farm = await committedFarm(db);
    const first = logMutation(farm.owner.id, farm.set.id);
    try {
      const [sent] = await processSync(db, { deviceId: crypto.randomUUID(), pending, mutations: [first] }, farm.owner, "2026-09-26");
      const ownerEdit = () => editDailyLog(db, sent!.id!, { baseVersion: 1, deaths: 7, reason: "Recount" }, farm.owner, "2026-09-27").then(() => "saved", (e: Error) => e.message);
      expect(await whileManagerEdits(db, farm, sent!.id!, ownerEdit)).toBe("Someone changed this log since you opened it. Reload to see the latest, then try again.");
      expect((await db.select().from(dailyLogs).where(eq(dailyLogs.setId, farm.set.id)))[0]).toMatchObject({ deaths: 4, version: 2 });
    } finally {
      await farm.remove();
    }
  });
});
