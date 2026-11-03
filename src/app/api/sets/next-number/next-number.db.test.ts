// Next Set number: shown, moved down after a mistaken Set, never onto a number in use, audited
import { and, eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { GET, PATCH } from "@/app/api/sets/next-number/route";
import { POST } from "@/app/api/sets/route";
import { auditEvents } from "@/db/schema";
import { SET_NUMBER_SEQUENCE_ROW } from "@/server/services/sets/next-number";
import { signInAs } from "@test/api/state";
import { call, withApi } from "@test/api/with-api";
import { SET4, readyFarm } from "@test/db/farm";

const start = () => call(POST, { method: "POST", body: { clientId: crypto.randomUUID(), ...SET4 } });
const read = () => call(GET, {});
const move = (number: unknown) => call(PATCH, { method: "PATCH", body: { number } });

describe("next set number API", () => {
  it("gives back a number freed by a Set that was deleted, and audits it", async () => {
    await withApi(async (tx) => {
      signInAs((await readyFarm(tx)).owner);
      // Other tests can't take a number while this one counts
      await tx.execute(sql`lock table sets in exclusive mode`);
      const kept = (await start()).body;
      // A Set started and then deleted leaves its number used up
      await tx.execute(sql`select nextval('sets_number_seq')`);
      const before = await read();
      expect(before.body).toEqual({ next: kept.number + 2, lowest: kept.number + 1 });
      const res = await move(kept.number + 1);
      expect(res.status).toBe(200);
      expect(res.body.next).toBe(kept.number + 1);
      expect((await start()).body.number).toBe(kept.number + 1);
      const [audit] = await tx.select().from(auditEvents).where(and(eq(auditEvents.rowId, SET_NUMBER_SEQUENCE_ROW), eq(auditEvents.field, "nextNumber")));
      expect(audit).toMatchObject({ table: "set_number_sequence", oldValue: kept.number + 2, newValue: kept.number + 1 });
    });
  });

  it("refuses a number in use, below 1 or a part number", async () => {
    await withApi(async (tx) => {
      signInAs((await readyFarm(tx)).owner);
      const set = (await start()).body;
      const taken = await move(set.number);
      expect(taken.status).toBe(409);
      expect(taken.body.error.message).toBe(`Set ${set.number} already exists. The next number must be ${set.number + 1} or more.`);
      expect((await move(0)).status).toBe(422);
      expect((await move(2.5)).status).toBe(422);
    });
  });

  it("keeps recorders out", async () => {
    await withApi(async (tx) => {
      signInAs((await readyFarm(tx)).recorder);
      expect((await read()).status).toBe(403);
      expect((await move(5)).status).toBe(403);
    });
  });
});
