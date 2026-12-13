// Vet visits API end to end: a cost becomes a Vet visits expense, saved once per clientId, Set or farm, roles, removal with a reason (once)
import { and, eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { DELETE as remove } from "@/app/api/health/vet-visits/[id]/route";
import { GET as list, POST as record } from "@/app/api/health/vet-visits/route";
import { auditEvents, expenseCategories, expenses, users, vetVisits } from "@/db/schema";
import { createVetVisit, removeVetVisit } from "@/server/services/health/vet-visits";
import { signInAs } from "@test/api/state";
import { call, withApi } from "@test/api/with-api";
import { readyFarm } from "@test/db/farm";
import { makeSet } from "@test/db/sets";
import { testDb } from "@test/db/test-db";

type Tx = Parameters<Parameters<typeof withApi>[0]>[0];

async function farm(tx: Tx) {
  const people = await readyFarm(tx);
  // Started 20 Sep; farm today is 26 Sep
  const set = await makeSet(tx, people.owner, { startDate: "2026-09-20", intake: 600 });
  signInAs(people.manager);
  const visit = (over: Record<string, unknown> = {}) => ({ clientId: crypto.randomUUID(), setId: set.id, date: "2026-09-24", vetName: "Dr Okafor", reason: "Birds gasping in the back row", findings: "Mild CRD; give Tylosin 5 days", cost: 15_000, ...over });
  return { ...people, set, visit };
}

const vetExpenses = (tx: Tx) =>
  tx.select({ e: expenses }).from(expenses).innerJoin(expenseCategories, eq(expenseCategories.id, expenses.categoryId)).where(eq(expenseCategories.key, "vet")).then((rows) => rows.map((r) => r.e));

describe("vet visits API", () => {
  it("records a visit once, with its cost as a Vet visits expense on the same Set", async () => {
    await withApi(async (tx) => {
      const { set, manager, visit } = await farm(tx);
      const body = visit();
      const first = await call(record, { method: "POST", body });
      expect(first.status).toBe(201);
      const again = await call(record, { method: "POST", body });
      expect(again).toMatchObject({ status: 200, body: { id: first.body.id } });
      expect(await tx.select().from(vetVisits)).toHaveLength(1);
      const spent = await vetExpenses(tx);
      expect(spent).toHaveLength(1);
      expect(spent[0]).toMatchObject({ setId: set.id, overhead: false, amount: 15_000, description: "Vet visit · Dr Okafor", date: "2026-09-24" });
      const [row] = await tx.select().from(vetVisits);
      expect(row!.expenseId).toBe(spent[0]!.id);
      expect((await call(list, { query: `?setId=${set.id}` })).body).toMatchObject([
        { id: first.body.id, setId: set.id, setNumber: set.number, overhead: false, vetName: "Dr Okafor", findings: "Mild CRD; give Tylosin 5 days", cost: 15_000, by: { id: manager.id, name: "Adaeze Nwankwo" } },
      ]);
      expect(await tx.select().from(auditEvents).where(eq(auditEvents.rowId, first.body.id))).toMatchObject([{ table: "vet_visits", action: "create" }]);
    });
  });

  it("records a farm visit as overhead, and one with no cost writes no expense", async () => {
    await withApi(async (tx) => {
      const { visit } = await farm(tx);
      expect((await call(record, { method: "POST", body: visit({ setId: null, overhead: true, cost: 8_000 }) })).status).toBe(201);
      expect((await call(record, { method: "POST", body: visit({ vetName: "Dr Eze", reason: null, findings: "", cost: null }) })).status).toBe(201);
      expect(await vetExpenses(tx)).toMatchObject([{ setId: null, overhead: true, amount: 8_000 }]);
      const rows = (await call(list)).body;
      expect(rows).toHaveLength(2);
      expect(rows.find((r: { vetName: string }) => r.vetName === "Dr Eze")).toMatchObject({ reason: null, findings: null, cost: null });
      expect(rows.find((r: { overhead: boolean }) => r.overhead)).toMatchObject({ setId: null, setNumber: null });
    });
  });

  it("needs a Set or the farm (not both), a vet's name, and a day the visit could have happened", async () => {
    await withApi(async (tx) => {
      const { set, visit } = await farm(tx);
      const both = await call(record, { method: "POST", body: visit({ overhead: true }) });
      expect(both).toMatchObject({ status: 422, body: { error: { message: "Choose the Set they came for, or the whole farm." } } });
      expect((await call(record, { method: "POST", body: visit({ setId: null }) })).body.error.message).toBe("Choose the Set they came for, or the whole farm.");
      expect((await call(record, { method: "POST", body: visit({ vetName: "" }) })).body.error.message).toBe("Who was the vet?");
      expect((await call(record, { method: "POST", body: visit({ date: "2026-09-19" }) })).body.error.message).toBe("Choose a day between the Set's start and today.");
      expect((await call(record, { method: "POST", body: visit({ date: "2026-09-27" }) })).body.error.message).toBe("Choose a day between the Set's start and today.");
      expect((await call(record, { method: "POST", body: visit({ setId: null, overhead: true, date: "2026-09-27" }) })).body.error.message).toBe("The date can't be in the future.");
      // A farm visit can be before any Set started
      expect((await call(record, { method: "POST", body: visit({ setId: null, overhead: true, date: "2026-08-01" }) })).status).toBe(201);
      expect((await call(record, { method: "POST", body: visit({ setId: crypto.randomUUID() }) })).status).toBe(404);
      expect((await call(list, { query: `?setId=${set.id}` })).body).toHaveLength(0);
    });
  });

  it("keeps recorders out", async () => {
    await withApi(async (tx) => {
      const { recorder, visit } = await farm(tx);
      signInAs(recorder);
      expect((await call(list)).status).toBe(403);
      expect((await call(record, { method: "POST", body: visit() })).status).toBe(403);
    });
  });

  it("lets only owners remove a visit, with a reason: the visit and its expense are marked removed and audited", async () => {
    await withApi(async (tx) => {
      const { owner, visit } = await farm(tx);
      const { body: made } = await call(record, { method: "POST", body: visit() });
      const params = { id: made.id };
      expect((await call(remove, { method: "DELETE", params, body: { reason: "Entered twice" } })).status).toBe(403);
      signInAs(owner);
      expect((await call(remove, { method: "DELETE", params, body: { reason: "" } })).body.error.message).toBe("Say why it's being removed.");
      expect((await call(remove, { method: "DELETE", params, body: { reason: "Entered twice" } })).status).toBe(204);
      const [row] = await tx.select().from(vetVisits).where(eq(vetVisits.id, made.id));
      expect(row!.deletedAt).not.toBeNull();
      const [spent] = await tx.select().from(expenses).where(eq(expenses.id, row!.expenseId!));
      expect(spent!.deletedAt).not.toBeNull();
      const audits = await tx.select().from(auditEvents).where(and(eq(auditEvents.action, "delete"), eq(auditEvents.reason, "Entered twice")));
      expect(audits.map((a) => [a.table, a.rowId]).sort()).toEqual([["expenses", spent!.id], ["vet_visits", made.id]].sort());
      expect((await call(list)).body).toHaveLength(0);
    });
  });

  it("answers 404 to a second removal and audits the removal once", async () => {
    await withApi(async (tx) => {
      const { owner, visit } = await farm(tx);
      const { body: made } = await call(record, { method: "POST", body: visit() });
      signInAs(owner);
      const params = { id: made.id };
      expect((await call(remove, { method: "DELETE", params, body: { reason: "Entered twice" } })).status).toBe(204);
      const again = await call(remove, { method: "DELETE", params, body: { reason: "Still twice" } });
      expect(again).toMatchObject({ status: 404, body: { error: { message: "That vet visit wasn't found." } } });
      const removals = await tx.select().from(auditEvents).where(and(eq(auditEvents.table, "vet_visits"), eq(auditEvents.rowId, made.id), eq(auditEvents.action, "delete")));
      expect(removals).toHaveLength(1);
      expect(removals[0]!.reason).toBe("Entered twice");
      const [row] = await tx.select().from(vetVisits).where(eq(vetVisits.id, made.id));
      expect(row!.version).toBe(2);
    });
  });

  it("refuses a link that isn't a vet visit id", async () => {
    await withApi(async (tx) => {
      const { owner } = await farm(tx);
      signInAs(owner);
      const bad = await call(remove, { method: "DELETE", params: { id: "not-a-visit" }, body: { reason: "Entered twice" } });
      expect(bad).toMatchObject({ status: 422, body: { error: { message: "That isn't a vet visit." } } });
      expect((await call(remove, { method: "DELETE", params: { id: crypto.randomUUID() }, body: { reason: "Entered twice" } })).status).toBe(404);
    });
  });
});

describe("vet visit removal under a race", () => {
  it("two removals at the same moment: one removes it, the other gets 404, and it is audited once", async () => {
    const db = testDb();
    const email = `vet-race-${crypto.randomUUID()}@example.com`;
    const [owner] = await db.insert(users).values({ name: "Race Owner", email, role: "owner", passwordHash: "x" }).returning();
    const user = { id: owner!.id, name: owner!.name, email, role: "owner" as const };
    // A farm visit with no cost needs no Set and writes no expense
    const { visit } = await createVetVisit(db, { clientId: crypto.randomUUID(), setId: null, overhead: true, date: "2026-09-24", vetName: "Dr Okafor" }, user, "2026-09-26");
    try {
      // Open two connections first, so both removals start at once instead of one waiting to connect
      await Promise.all([db.execute(sql`select pg_sleep(0.05)`), db.execute(sql`select pg_sleep(0.05)`)]);
      const results = await Promise.allSettled([removeVetVisit(db, visit.id, "Entered twice", user), removeVetVisit(db, visit.id, "Entered twice", user)]);
      expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
      expect(results.find((r) => r.status === "rejected")).toMatchObject({ reason: { status: 404 } });
      expect(await db.select().from(auditEvents).where(and(eq(auditEvents.rowId, visit.id), eq(auditEvents.action, "delete")))).toHaveLength(1);
    } finally {
      // Committed rows: remove them so other tests see a clean database
      await db.delete(auditEvents).where(eq(auditEvents.userId, owner!.id));
      await db.delete(vetVisits).where(eq(vetVisits.id, visit.id));
      await db.delete(users).where(eq(users.id, owner!.id));
    }
  });
});
