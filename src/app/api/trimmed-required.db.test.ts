// Optional fields left blank still save sensibly: category name, the feed type's bag weight, no supplier, no reason, nothing paid now, no day-olds cost
import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { PATCH as editExpense } from "@/app/api/expenses/[id]/route";
import { POST as addExpense } from "@/app/api/expenses/route";
import { GET as categories } from "@/app/api/expense-categories/route";
import { POST as buyFeed } from "@/app/api/feed/purchases/route";
import { POST as addType } from "@/app/api/feed/types/route";
import { GET as records, POST as record } from "@/app/api/health/route";
import { POST as addBuyer } from "@/app/api/buyers/route";
import { POST as sell } from "@/app/api/sales/route";
import { POST as startSet } from "@/app/api/sets/route";
import { auditEvents, expenses, feedPurchases, sets } from "@/db/schema";
import { signInAs } from "@test/api/state";
import { call, withApi } from "@test/api/with-api";
import { readyFarm } from "@test/db/farm";
import { makeSet } from "@test/db/sets";

type Tx = Parameters<Parameters<typeof withApi>[0]>[0];
const id = () => crypto.randomUUID();

async function farm(tx: Tx) {
  const people = await readyFarm(tx);
  const set = await makeSet(tx, people.owner, { startDate: "2026-09-20", intake: 600 });
  signInAs(people.manager);
  return { ...people, set };
}

describe("blank optional fields", () => {
  it("saves an expense with no description as its category name, alone, shared, or cleared later", async () => {
    await withApi(async (tx) => {
      const { owner, set } = await farm(tx);
      const second = await makeSet(tx, owner, { startDate: "2026-09-21", pen: "Front pen" });
      const litter = ((await call(categories)).body as { id: string; key: string; name: string }[]).find((c) => c.key === "litter")!;
      const base = { date: "2026-09-25", categoryId: litter.id, amount: 18_500, setId: set.id, overhead: false };
      const alone = await call(addExpense, { method: "POST", body: { ...base, clientId: id() } });
      expect(alone.status).toBe(201);
      expect(alone.body.description).toBe(litter.name);
      const spaces = await call(addExpense, { method: "POST", body: { ...base, clientId: id(), setId: null, overhead: true, description: "   " } });
      expect(spaces.body.description).toBe(litter.name);
      const shared = id();
      expect((await call(addExpense, { method: "POST", body: { ...base, clientId: shared, setId: null, setIds: [set.id, second.id], description: null } })).status).toBe(201);
      const rows = await tx.select().from(expenses).where(eq(expenses.splitGroupId, shared));
      expect(rows.map((r) => r.description)).toEqual([litter.name, litter.name]);
      const named = await call(addExpense, { method: "POST", body: { ...base, clientId: id(), amount: 9_000, description: "6 bags of sawdust" } });
      const cleared = await call(editExpense, { method: "PATCH", params: { id: named.body.id }, body: { description: "", baseVersion: 1 } });
      expect(cleared.body).toMatchObject({ description: litter.name, version: 2 });
      const [audit] = await tx.select().from(auditEvents).where(and(eq(auditEvents.rowId, named.body.id), eq(auditEvents.field, "description")));
      expect(audit).toMatchObject({ oldValue: "6 bags of sawdust", newValue: litter.name });
    });
  });

  it("saves a feed purchase with no supplier or weight per bag", async () => {
    await withApi(async (tx) => {
      const { set } = await farm(tx);
      const grower = (await call(addType, { method: "POST", body: { kind: "grower", brand: "Breedwell", kgPerBag: 50 } })).body;
      const body = { clientId: id(), date: "2026-09-22", feedTypeId: grower.id, bags: 4, pricePerBag: 24_800, total: 99_200, setId: set.id, overhead: false };
      const res = await call(buyFeed, { method: "POST", body });
      expect(res.status).toBe(201);
      const [purchase] = await tx.select().from(feedPurchases).where(eq(feedPurchases.id, res.body.id));
      expect(purchase).toMatchObject({ kgPerBag: 50, supplier: null, transportCost: 0 });
      const [expense] = await tx.select().from(expenses).where(eq(expenses.id, purchase!.expenseId));
      expect(expense!.description).toBe("4 bags grower · breedwell");
    });
  });

  it("saves a treatment with no reason, but not with nothing given", async () => {
    await withApi(async (tx) => {
      const { set } = await farm(tx);
      const body = { clientId: id(), setId: set.id, date: "2026-09-21", item: "Glucose" };
      expect((await call(record, { method: "POST", body })).status).toBe(201);
      expect((await call(records, { query: `?setId=${set.id}` })).body).toMatchObject([{ item: "Glucose", reason: null, dose: null, cost: null }]);
      const nothing = await call(record, { method: "POST", body: { ...body, clientId: id(), item: "" } });
      expect(nothing.body.error.issues[0].message).toBe("What was given?");
    });
  });

  it("saves a sale with nothing paid now, in cash", async () => {
    await withApi(async (tx) => {
      const { set } = await farm(tx);
      const buyerId = (await call(addBuyer, { method: "POST", body: { clientId: id(), name: "Mama Nkechi" } })).body.id;
      const res = await call(sell, { method: "POST", body: { clientId: id(), setId: set.id, buyerId, date: "2026-09-25", birds: 30, pricePerBird: 7_500, total: 225_000 } });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ paidAtSale: 0, deposit: 0, method: "cash", balance: 225_000 });
    });
  });

  it("starts a Set with no pen, supplier or price, and saves no day-olds expense", async () => {
    await withApi(async (tx) => {
      await farm(tx);
      const bare = await call(startSet, { method: "POST", body: { clientId: id(), startDate: "2026-09-24", intake: 400 } });
      expect(bare.status).toBe(201);
      const [row] = await tx.select().from(sets).where(eq(sets.id, bare.body.id));
      expect(row).toMatchObject({ pen: null, dayOldSupplier: null, dayOldUnitCost: null });
      expect(await tx.select().from(expenses).where(eq(expenses.setId, bare.body.id))).toHaveLength(0);
      const free = await call(startSet, { method: "POST", body: { clientId: id(), startDate: "2026-09-24", intake: 400, pen: "", dayOldSupplier: "", dayOldUnitCost: 0 } });
      expect(await tx.select().from(expenses).where(eq(expenses.setId, free.body.id))).toHaveLength(0);
      const priced = await call(startSet, { method: "POST", body: { clientId: id(), startDate: "2026-09-24", intake: 400, dayOldUnitCost: 950 } });
      expect(await tx.select().from(expenses).where(eq(expenses.setId, priced.body.id))).toMatchObject([{ amount: 380_000, description: "400 day-olds" }]);
    });
  });
});
