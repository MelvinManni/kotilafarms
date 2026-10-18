// Feed types: no repeats, and delete only while no log or purchase uses the feed
import { describe, expect, it } from "vitest";
import { POST as buy } from "@/app/api/feed/purchases/route";
import { DELETE as removeType, PATCH as editType } from "@/app/api/feed/types/[id]/route";
import { GET as listTypes, POST as addType } from "@/app/api/feed/types/route";
import { signInAs } from "@test/api/state";
import { call, withApi } from "@test/api/with-api";
import { readyFarm } from "@test/db/farm";
import { makeSet } from "@test/db/sets";

describe("feed types API", () => {
  it("refuses a repeat, deletes an unused feed, and keeps a used one", async () => {
    await withApi(async (tx) => {
      const { owner, manager, recorder } = await readyFarm(tx);
      const set = await makeSet(tx, owner);
      signInAs(manager);
      const add = (brand: string, kind = "finisher") => call(addType, { method: "POST", body: { kind, brand, kgPerBag: 25 } });
      const ultima = (await add("Ultima")).body;
      expect((await add("ultima")).status).toBe(409);
      expect((await add("Ultima", "starter")).status).toBe(201);
      const spare = (await add("Spare")).body;
      expect((await call(editType, { method: "PATCH", params: { id: spare.id }, body: { brand: "ULTIMA" } })).status).toBe(409);

      await call(buy, { method: "POST", body: { clientId: crypto.randomUUID(), date: "2026-09-22", feedTypeId: ultima.id, bags: 2, kgPerBag: 25, pricePerBag: 24_800, total: 49_600, supplier: "Agro Hub", setId: set.id, overhead: false } });
      const listed = (await call(listTypes, { query: "?all=1" })).body;
      expect(listed.find((f: { id: string }) => f.id === ultima.id).uses).toBe(1);
      expect(listed.find((f: { id: string }) => f.id === spare.id).uses).toBe(0);

      const used = await call(removeType, { method: "DELETE", params: { id: ultima.id } });
      expect(used.status).toBe(409);
      expect(used.body.error.message).toContain("can't be deleted");

      signInAs(recorder);
      expect((await call(removeType, { method: "DELETE", params: { id: spare.id } })).status).toBe(403);
      signInAs(manager);
      expect((await call(removeType, { method: "DELETE", params: { id: spare.id } })).status).toBe(204);
      expect((await call(removeType, { method: "DELETE", params: { id: spare.id } })).status).toBe(404);
      const after = (await call(listTypes, { query: "?all=1" })).body.map((f: { id: string }) => f.id);
      expect(after).not.toContain(spare.id);
      // The deleted name is free again
      expect((await add("Spare")).status).toBe(201);
    });
  });
});
