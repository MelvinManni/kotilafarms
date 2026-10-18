// One shareholder's page: their money in and out, their loans, every change in plain words; owners only
import { describe, expect, it } from "vitest";
import { GET as audit } from "@/app/api/audit/route";
import { POST as addEntry } from "@/app/api/finance/capital/route";
import { POST as addLoan } from "@/app/api/finance/loans/route";
import { GET as detail, PATCH as editShareholder } from "@/app/api/finance/shareholders/[id]/route";
import { POST as addShareholder } from "@/app/api/finance/shareholders/route";
import { signInAs } from "@test/api/state";
import { call, withApi } from "@test/api/with-api";
import { readyFarm } from "@test/db/farm";

describe("shareholder page API", () => {
  it("lists their entries and loans, and names each change", async () => {
    await withApi(async (tx) => {
      const { owner, manager } = await readyFarm(tx);
      signInAs(owner);
      const add = async (name: string, shares: number) => (await call(addShareholder, { method: "POST", body: { clientId: crypto.randomUUID(), name, shares } })).body;
      const emeka = await add("Emeka", 120_173);
      const kosi = await add("Kosi", 633_858);
      const entry = (await call(addEntry, { method: "POST", body: { clientId: crypto.randomUUID(), shareholderId: emeka.id, date: "2026-06-01", kind: "contributed", amount: 360_000, note: "First call" } })).body;
      await call(addEntry, { method: "POST", body: { clientId: crypto.randomUUID(), shareholderId: emeka.id, date: "2026-08-01", kind: "withdrawn", amount: 40_000 } });
      await call(addEntry, { method: "POST", body: { clientId: crypto.randomUUID(), shareholderId: kosi.id, date: "2026-06-01", kind: "contributed", amount: 1_900_000 } });
      await call(addLoan, { method: "POST", body: { clientId: crypto.randomUUID(), lenderShareholderId: emeka.id, amount: 250_000, advancedOn: "2026-06-15" } });
      await call(editShareholder, { method: "PATCH", params: { id: emeka.id }, body: { shares: 120_174, baseVersion: emeka.version, reason: "Typed wrong" } });

      const { status, body } = await call(detail, { params: { id: emeka.id } });
      expect(status).toBe(200);
      expect(body.shareholder).toMatchObject({ name: "Emeka", contributed: 360_000, withdrawn: 40_000, net: 320_000, shares: 120_174 });
      expect(body.entries.map((e: { amount: number }) => e.amount)).toEqual([-40_000, 360_000]);
      expect(body.entries[1]).toMatchObject({ note: "First call", recordedBy: expect.any(String) });
      expect(body.loans).toHaveLength(1);
      expect(body.loansOutstanding).toBe(250_000);
      const lines = body.activity.map((a: { text: string }) => a.text);
      expect(lines).toEqual(expect.arrayContaining([
        "added Emeka's contribution of ₦360,000 on 1 Jun",
        "added Emeka's withdrawal of ₦40,000 on 1 Aug",
        "added Emeka's loan of ₦250,000",
        "added Emeka",
        "changed shares on Emeka from 120,173 to 120,174",
      ]));
      expect(lines.some((t: string) => t.includes("Kosi"))).toBe(false);
      expect(body.activity.find((a: { reason: string | null }) => a.reason === "Typed wrong")).toBeTruthy();

      expect((await call(detail, { params: { id: crypto.randomUUID() } })).status).toBe(404);
      expect((await call(detail, { params: { id: "not-an-id" } })).status).toBe(404);

      // Capital history is for owners, like the capital page
      const query = { query: `?table=capital_entries&rowId=${entry.id}` };
      expect((await call(audit, query)).status).toBe(200);
      signInAs(manager);
      expect((await call(detail, { params: { id: emeka.id } })).status).toBe(403);
      expect((await call(audit, query)).status).toBe(403);
    });
  });
});
