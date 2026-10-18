// Change a Set's number: never below 1, never one another Set has (audited)
import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { Executor } from "@/db";
import { sets } from "@/db/schema";
import { recordChange } from "@/server/audit";
import { conflict, notFound } from "@/server/errors";
import type { SetNumberInput } from "@/schemas/set";
import type { SessionUser } from "@/types/session";

export async function renumberSet(db: Executor, id: string, input: SetNumberInput, actor: SessionUser) {
  return db.transaction(async (tx) => {
    const [before] = await tx.select().from(sets).where(and(eq(sets.id, id), isNull(sets.deletedAt)));
    if (!before) throw notFound("That Set");
    if (before.number === input.number) return;
    // Removed Sets keep their number too, so check every row
    const [taken] = await tx.select({ id: sets.id }).from(sets).where(eq(sets.number, input.number));
    if (taken) throw conflict(`Set ${input.number} already exists. Pick another number.`);
    await tx.update(sets).set({ number: input.number, version: sql`${sets.version} + 1` }).where(eq(sets.id, id));
    await recordChange(tx, { table: "sets", rowId: id, before: { number: before.number }, after: { number: input.number }, userId: actor.id });
    // Keep the next new Set's number above every number in use
    await tx.execute(
      sql`select setval('sets_number_seq', greatest((select max(number) from sets), (select last_value from sets_number_seq)))`,
    );
  });
}
