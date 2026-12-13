// Expenses API end to end: Set or overhead, bills shared by Sets, duplicates, feed and health kept to their sections, capital items, late changes, removal, receipts
import { describe, expect, it, vi } from "vitest";
import { DELETE, PATCH } from "@/app/api/expenses/[id]/route";
import { GET, POST } from "@/app/api/expenses/route";
import { GET as categories } from "@/app/api/expense-categories/route";
import { POST as buyFeed } from "@/app/api/feed/purchases/route";
import { POST as addFeedType } from "@/app/api/feed/types/route";
import { POST as upload } from "@/app/api/uploads/receipt/route";
import { signInAs } from "@test/api/state";
import { call, withApi } from "@test/api/with-api";
import { readyFarm } from "@test/db/farm";
import { makeSet } from "@test/db/sets";

const stored: string[] = [];
vi.mock("@/server/storage/receipts", async (original) => ({
  ...(await original<typeof import("@/server/storage/receipts")>()),
  putReceipt: async (key: string) => void stored.push(key),
}));

async function farm(tx: Parameters<Parameters<typeof withApi>[0]>[0]) {
  const people = await readyFarm(tx);
  const set = await makeSet(tx, people.owner);
  signInAs(people.manager);
  const cats = (await call(categories)).body as { id: string; key: string }[];
  const cat = (key: string) => cats.find((c) => c.key === key)!.id;
  const body = (over: Record<string, unknown> = {}) => ({ clientId: crypto.randomUUID(), date: "2026-09-25", categoryId: cat("litter"), description: "12 bags of sawdust", amount: 18_500, setId: set.id, overhead: false, ...over });
  return { ...people, set, cat, body };
}

describe("expenses API", () => {
  it("adds a Set expense once, however often it is sent", async () => {
    await withApi(async (tx) => {
      const { body, set } = await farm(tx);
      const b = body();
      expect((await call(POST, { method: "POST", body: b })).status).toBe(201);
      const again = await call(POST, { method: "POST", body: b });
      expect(again.status).toBe(200);
      const list = await call(GET, { query: `?set=${set.id}` });
      expect(list.body.rows.filter((r: { description: string }) => r.description === "12 bags of sawdust")).toHaveLength(1);
      expect(list.body.summary.onSets.total).toBe(475_000 + 18_500);
    });
  });

  it("refuses an expense with no Set and no overhead, or both", async () => {
    await withApi(async (tx) => {
      const { body, set } = await farm(tx);
      const none = await call(POST, { method: "POST", body: body({ setId: null, overhead: false }) });
      expect(none.body.error).toMatchObject({ message: "Choose a Set or farm overhead before saving." });
      expect((await call(POST, { method: "POST", body: body({ setId: set.id, overhead: true }) })).status).toBe(422);
      expect((await call(POST, { method: "POST", body: body({ setId: null, overhead: true }) })).status).toBe(201);
    });
  });

  it("shares one bill between Sets evenly, once however often it is sent", async () => {
    await withApi(async (tx) => {
      const { body, set, owner, cat } = await farm(tx);
      const second = await makeSet(tx, owner, { startDate: "2026-09-10", pen: "Front pen" });
      const third = await makeSet(tx, owner, { startDate: "2026-09-12", pen: "Side pen" });
      const b = body({ setId: null, setIds: [third.id, set.id, second.id], amount: 10_000, categoryId: cat("other"), description: "Diesel for the generator" });
      expect((await call(POST, { method: "POST", body: b })).status).toBe(201);
      expect((await call(POST, { method: "POST", body: b })).status).toBe(200);
      const list = await call(GET, { query: `?categoryId=${cat("other")}` });
      type Row = { setNumber: number; amount: number; description: string; split: { sets: number[]; total: number } | null };
      const rows = (list.body.rows as Row[]).filter((r) => r.description === "Diesel for the generator").sort((a, b) => a.setNumber - b.setNumber);
      // The lowest-numbered Set carries the naira left over
      expect(rows.map((r) => [r.setNumber, r.amount])).toEqual([[set.number, 3_334], [second.number, 3_333], [third.number, 3_333]]);
      expect(rows.every((r) => r.split?.total === 10_000 && r.split.sets.length === 3)).toBe(true);
      expect(list.body.summary.onSets.bySet).toEqual(expect.arrayContaining([{ number: set.number, total: 3_334 }, { number: third.number, total: 3_333 }]));
      // Refused: one Set only, a Set twice, Sets plus overhead, or a Set that doesn't exist
      expect((await call(POST, { method: "POST", body: body({ setId: null, setIds: [set.id] }) })).status).toBe(422);
      expect((await call(POST, { method: "POST", body: body({ setId: null, setIds: [set.id, set.id] }) })).status).toBe(422);
      expect((await call(POST, { method: "POST", body: body({ setId: null, overhead: true, setIds: [set.id, second.id] }) })).status).toBe(422);
      expect((await call(POST, { method: "POST", body: body({ setId: null, setIds: [set.id, crypto.randomUUID()] }) })).body.error.message).toBe("One of those Sets wasn't found. Choose again.");
    });
  });

  it("flags a matching expense entered separately as a likely repeat", async () => {
    await withApi(async (tx) => {
      const { body } = await farm(tx);
      const first = await call(POST, { method: "POST", body: body() });
      const second = await call(POST, { method: "POST", body: body() });
      expect(second.status).toBe(201);
      expect(second.body.possibleDuplicateOf).toBe(first.body.id);
    });
  });

  it("refuses feed, medicine and vet visits on the expense form; the Feed section still writes its Feed expense", async () => {
    await withApi(async (tx) => {
      const { body, cat, set, owner } = await farm(tx);
      const feed = await call(POST, { method: "POST", body: body({ categoryId: cat("feed") }) });
      expect(feed).toMatchObject({ status: 422, body: { error: { message: "Record feed under Feed." } } });
      for (const key of ["drugs", "vet"]) expect((await call(POST, { method: "POST", body: body({ categoryId: cat(key) }) })).body.error.message).toBe("Record medicine and vet visits under Health.");
      const second = await makeSet(tx, owner, { startDate: "2026-09-10", pen: "Front pen" });
      expect((await call(POST, { method: "POST", body: body({ setId: null, setIds: [set.id, second.id], categoryId: cat("feed") }) })).body.error.message).toBe("Record feed under Feed.");
      // Moving an expense into one of them is refused too
      const { body: e } = await call(POST, { method: "POST", body: body() });
      expect((await call(PATCH, { method: "PATCH", params: { id: e.id }, body: { categoryId: cat("vet"), baseVersion: 1 } })).body.error.message).toBe("Record medicine and vet visits under Health.");
      const finisher = (await call(addFeedType, { method: "POST", body: { kind: "finisher", brand: "Ultima", kgPerBag: 25 } })).body;
      const bought = await call(buyFeed, { method: "POST", body: { clientId: crypto.randomUUID(), date: "2026-09-22", feedTypeId: finisher.id, bags: 2, pricePerBag: 24_800, total: 49_600, setId: set.id, overhead: false } });
      expect(bought.status).toBe(201);
      expect((await call(GET, { query: `?categoryId=${cat("feed")}` })).body.rows).toMatchObject([{ amount: 49_600, description: "2 bags finisher · ultima", setId: set.id }]);
    });
  });

  it("allows capital items only in capital categories and keeps them out of running costs", async () => {
    await withApi(async (tx) => {
      const { body, cat } = await farm(tx);
      const wrong = await call(POST, { method: "POST", body: body({ capitalItem: true }) });
      expect(wrong.body.error.message).toBe("Litter can't be a capital item.");
      await call(POST, { method: "POST", body: body({ categoryId: cat("equipment"), description: "Drinker set", amount: 42_000, setId: null, overhead: true, capitalItem: true }) });
      const { body: list } = await call(GET, { query: "?month=2026-09" });
      expect(list.summary.capital).toEqual({ total: 42_000, count: 1 });
      expect(list.summary.byCategory.map((c: { label: string }) => c.label)).not.toContain("Equipment");
    });
  });

  it("needs a reason to change an old amount, and only owners remove", async () => {
    await withApi(async (tx) => {
      const { body, owner } = await farm(tx);
      const { body: e } = await call(POST, { method: "POST", body: body() });
      const noReason = await call(PATCH, { method: "PATCH", params: { id: e.id }, body: { amount: 17_000, baseVersion: 1 } });
      expect(noReason.body.error.message).toBe("Say why you're changing the amount after the day.");
      const ok = await call(PATCH, { method: "PATCH", params: { id: e.id }, body: { amount: 17_000, baseVersion: 1, reason: "Receipt says ₦17,000" } });
      expect(ok.body).toMatchObject({ amount: 17_000, version: 2 });
      expect((await call(DELETE, { method: "DELETE", params: { id: e.id }, body: { reason: "Entered twice" } })).status).toBe(403);
      signInAs(owner);
      expect((await call(DELETE, { method: "DELETE", params: { id: e.id }, body: { reason: "Entered twice" } })).status).toBe(204);
      expect((await call(GET)).body.rows.find((r: { id: string }) => r.id === e.id)).toBeUndefined();
    });
  });

  it("keeps expenses from recorders", async () => {
    await withApi(async (tx) => {
      const { recorder } = await farm(tx);
      signInAs(recorder);
      expect((await call(GET)).status).toBe(403);
    });
  });
});

describe("receipt upload", () => {
  const send = async (file: File) => {
    const form = new FormData();
    form.set("file", file);
    const res = await upload(new Request("http://test.local/api/uploads/receipt", { method: "POST", body: form }), { params: Promise.resolve({}) } as never);
    return { status: res.status, body: await res.json() };
  };

  it("stores a photo under a receipts key and refuses other files", async () => {
    await withApi(async (tx) => {
      signInAs((await readyFarm(tx)).manager);
      const ok = await send(new File([new Uint8Array([1, 2, 3])], "r.jpg", { type: "image/jpeg" }));
      expect(ok.status).toBe(201);
      expect(ok.body.key).toMatch(/^receipts\/2026\/09\/[0-9a-f-]{36}\.jpg$/);
      expect(stored).toContain(ok.body.key);
      const bad = await send(new File(["x"], "r.txt", { type: "text/plain" }));
      expect(bad.body.error.message).toBe("Use a photo (JPG, PNG, WebP, HEIC) or a PDF.");
    });
  });
});
