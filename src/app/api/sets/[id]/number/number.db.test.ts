// Changing a Set's number: not below 1, not one in use, audited, and new Sets still get a free number
import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { PATCH } from "@/app/api/sets/[id]/number/route";
import { POST } from "@/app/api/sets/route";
import { auditEvents } from "@/db/schema";
import { signInAs } from "@test/api/state";
import { call, withApi } from "@test/api/with-api";
import { SET4, readyFarm } from "@test/db/farm";

const start = () => call(POST, { method: "POST", body: { clientId: crypto.randomUUID(), ...SET4 } });
const renumber = (id: string, number: unknown) => call(PATCH, { method: "PATCH", params: { id }, body: { number } });

describe("set number API", () => {
  it("changes the number and audits it", async () => {
    await withApi(async (tx) => {
      signInAs((await readyFarm(tx)).manager);
      const { body } = await start();
      const res = await renumber(body.id, body.number + 50);
      expect(res.status).toBe(200);
      expect(res.body.number).toBe(body.number + 50);
      const [audit] = await tx.select().from(auditEvents).where(and(eq(auditEvents.rowId, body.id), eq(auditEvents.field, "number")));
      expect(audit).toMatchObject({ oldValue: body.number, newValue: body.number + 50 });
    });
  });

  it("refuses a number below 1, a part number, or one another Set has", async () => {
    await withApi(async (tx) => {
      signInAs((await readyFarm(tx)).owner);
      const first = (await start()).body;
      const second = (await start()).body;
      expect((await renumber(second.id, 0)).status).toBe(422);
      expect((await renumber(second.id, -2)).status).toBe(422);
      expect((await renumber(second.id, 1.5)).status).toBe(422);
      const taken = await renumber(second.id, first.number);
      expect(taken.status).toBe(409);
      expect(taken.body.error.message).toBe(`Set ${first.number} already exists. Pick another number.`);
    });
  });

  it("gives the next new Set a number above the one just set", async () => {
    await withApi(async (tx) => {
      signInAs((await readyFarm(tx)).owner);
      const { body } = await start();
      await renumber(body.id, body.number + 1);
      const next = await start();
      expect(next.status).toBe(201);
      expect(next.body.number).toBeGreaterThan(body.number + 1);
    });
  });

  it("keeps recorders out", async () => {
    await withApi(async (tx) => {
      const { owner, recorder } = await readyFarm(tx);
      signInAs(owner);
      const { body } = await start();
      signInAs(recorder);
      expect((await renumber(body.id, 99)).status).toBe(403);
    });
  });
});
