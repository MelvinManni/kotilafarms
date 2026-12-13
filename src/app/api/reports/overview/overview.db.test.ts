// Overview API: empty farm, running Sets with deaths by week and growth, money by month, feed price, and no money for recorders
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { POST as addBuyer } from "@/app/api/buyers/route";
import { GET as categories } from "@/app/api/expense-categories/route";
import { POST as addExpense } from "@/app/api/expenses/route";
import { POST as buyFeed } from "@/app/api/feed/purchases/route";
import { POST as addFeedType } from "@/app/api/feed/types/route";
import { POST as addManure } from "@/app/api/other-sales/route";
import { GET as overview } from "@/app/api/reports/overview/route";
import { POST as addSale } from "@/app/api/sales/route";
import { POST as log } from "@/app/api/sets/[id]/logs/route";
import { POST as weigh } from "@/app/api/sets/[id]/weights/route";
import { sets } from "@/db/schema";
import { signInAs } from "@test/api/state";
import { call, withApi } from "@test/api/with-api";
import { readyFarm } from "@test/db/farm";
import { makeSet } from "@test/db/sets";

const id = () => crypto.randomUUID();

describe("overview API", () => {
  it("says there are no Sets yet on an empty farm", async () => {
    await withApi(async (tx) => {
      const { owner } = await readyFarm(tx);
      signInAs(owner);
      const { status, body } = await call(overview);
      expect(status).toBe(200);
      expect(body).toMatchObject({ summary: "No Sets yet. Start one to see the farm here.", sets: [], deathsByWeek: [], growth: null, feedPrice: null });
      expect(body.moneyByMonth.map((m: { month: string }) => m.month)).toEqual(["2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09"]);
      expect(body.moneyByMonth.every((m: { in: number; out: number }) => m.in === 0 && m.out === 0)).toBe(true);
    });
  });

  it("lists running Sets first, charts three of them by week, and leads growth with the Set furthest under", async () => {
    await withApi(async (tx) => {
      const { owner, manager } = await readyFarm(tx);
      const closed = await makeSet(tx, owner, { startDate: "2026-07-20" });
      await tx.update(sets).set({ status: "closed", closedOn: "2026-09-14" }).where(eq(sets.id, closed.id));
      const a = await makeSet(tx, owner, { startDate: "2026-09-02" });
      const b = await makeSet(tx, owner, { startDate: "2026-09-10", intake: 600 });
      const c = await makeSet(tx, owner, { startDate: "2026-09-20", intake: 400 });
      signInAs(manager);
      // Deaths in week 1 and week 3 of Set A; week 2 has a log with none
      for (const [date, deaths] of [["2026-09-03", 4], ["2026-09-10", 0], ["2026-09-17", 2]] as const) await call(log, { method: "POST", params: { id: a.id }, body: { clientId: id(), date, deaths } });
      await call(log, { method: "POST", params: { id: b.id }, body: { clientId: id(), date: "2026-09-12", deaths: 1 } });
      // Set A at day 24 is far under the standard; Set B at day 16 is over it
      await call(weigh, { method: "POST", params: { id: a.id }, body: { clientId: id(), date: "2026-09-26", weightsGrams: Array(12).fill(1030) } });
      await call(weigh, { method: "POST", params: { id: b.id }, body: { clientId: id(), date: "2026-09-26", weightsGrams: Array(12).fill(800) } });
      const { body } = await call(overview);
      expect(body.sets.map((s: { number: number }) => s.number)).toEqual([c.number, b.number, a.number, closed.number]);
      expect(body.sets[2]).toMatchObject({ status: "brooding", dayOfAge: 24, liveBirds: 494, mortalityRate: 0.012 });
      // Set A has no log this week (20–26 Sep) and one last week (17 Sep), so the Overview shows no week-on-week change
      expect(body.sets[2].trend).toMatchObject({ thisWeek: 0, lastWeek: 2, logsThisWeek: 0, logsLastWeek: 1 });
      expect(body.deathsByWeek).toEqual([
        { setNumber: c.number, points: [] },
        { setNumber: b.number, points: [{ week: 1, value: 1 }] },
        { setNumber: a.number, points: [{ week: 1, value: 4 }, { week: 2, value: 0 }, { week: 3, value: 2 }] },
      ]);
      expect(body.growth).toMatchObject({ setNumber: a.number, dayOfAge: 24, samples: [{ day: 24, grams: 1030 }] });
      expect(body.growth.standard.length).toBeGreaterThan(0);
      expect(body.summary).toBe(`3 Sets running. Set ${c.number} is on day 6 with no deaths so far.`);
    });
  });

  it("charts at most three running Sets, newest first", async () => {
    await withApi(async (tx) => {
      const { owner } = await readyFarm(tx);
      const made = [];
      for (const startDate of ["2026-09-01", "2026-09-05", "2026-09-10", "2026-09-15"]) made.push(await makeSet(tx, owner, { startDate }));
      signInAs(owner);
      const { body } = await call(overview);
      expect(body.deathsByWeek.map((d: { setNumber: number }) => d.setNumber)).toEqual(made.slice(1).map((s) => s.number).reverse());
    });
  });

  it("adds this month's sales and manure as money in and its expenses as money out", async () => {
    await withApi(async (tx) => {
      const { owner, manager } = await readyFarm(tx);
      // The day-olds (500 × ₦950) are an August expense
      const set = await makeSet(tx, owner, { startDate: "2026-08-20" });
      signInAs(manager);
      const labour = ((await call(categories)).body as { id: string; key: string }[]).find((cat) => cat.key === "labour")!.id;
      await call(addExpense, { method: "POST", body: { clientId: id(), date: "2026-09-15", categoryId: labour, description: "Two weeks' wages", amount: 50_000, setId: set.id, overhead: false, capitalItem: false } });
      const buyer = (await call(addBuyer, { method: "POST", body: { clientId: id(), name: "Alhaji Sule" } })).body;
      await call(addSale, { method: "POST", body: { clientId: id(), setId: set.id, date: "2026-09-20", buyerId: buyer.id, birds: 10, pricePerBird: 3_000, total: 30_000, paidAtSale: 10_000, method: "cash" } });
      await call(addManure, { method: "POST", body: { clientId: id(), setId: set.id, date: "2026-09-21", amount: 5_000 } });
      const { body } = await call(overview);
      expect(body.moneyByMonth).toHaveLength(6);
      expect(body.moneyByMonth.at(-1)).toEqual({ month: "2026-09", label: "Sep 2026", in: 35_000, out: 50_000 });
      expect(body.moneyByMonth.at(-2)).toEqual({ month: "2026-08", label: "Aug 2026", in: 0, out: 475_000 });
      expect(body.sets[0]).toMatchObject({ spend: 525_000, revenue: 35_000, profit: -490_000 });
      expect(body.sets[0].margin).toBeCloseTo(-14, 0);
    });
  });

  it("shows the price per bag of the feed bought most", async () => {
    await withApi(async (tx) => {
      const { owner, manager } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      signInAs(manager);
      const feedType = async (kind: string) => (await call(addFeedType, { method: "POST", body: { kind, brand: "Ultima", kgPerBag: 25 } })).body;
      const [finisher, starter] = [await feedType("finisher"), await feedType("starter")];
      const buy = (feedTypeId: string, date: string, pricePerBag: number) => call(buyFeed, { method: "POST", body: { clientId: id(), date, feedTypeId, bags: 2, kgPerBag: 25, pricePerBag, total: 2 * pricePerBag, transportCost: 0, supplier: null, setId: set.id, overhead: false } });
      await buy(starter.id, "2026-09-25", 26_000);
      await buy(finisher.id, "2026-09-10", 24_000);
      await buy(finisher.id, "2026-09-22", 24_800);
      const { body } = await call(overview);
      expect(body.feedPrice).toEqual({ feedName: "Finisher · Ultima", points: [{ date: "2026-09-10", pricePerBag: 24_000 }, { date: "2026-09-22", pricePerBag: 24_800 }] });
    });
  });

  it("gives recorders the Sets without money, money by month or feed prices", async () => {
    await withApi(async (tx) => {
      const { owner, recorder } = await readyFarm(tx);
      await makeSet(tx, owner);
      signInAs(recorder);
      const { status, body } = await call(overview);
      expect(status).toBe(200);
      expect(body.moneyByMonth).toBeNull();
      expect(body.feedPrice).toBeNull();
      expect(body.sets).toHaveLength(1);
      for (const key of ["spend", "revenue", "profit", "margin"]) expect(body.sets[0]).not.toHaveProperty(key);
      signInAs(null);
      expect((await call(overview)).status).toBe(401);
    });
  });
});
