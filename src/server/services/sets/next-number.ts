// The number the next new Set gets: read it, or move it (never onto a number in use)
import "server-only";
import { sql } from "drizzle-orm";
import type { Executor } from "@/db";
import { recordChange } from "@/server/audit";
import { conflict } from "@/server/errors";
import type { SetNumberInput } from "@/schemas/set";
import type { SessionUser } from "@/types/session";
import type { NextSetNumber } from "@/types/sets";

// The number sequence has no row of its own, so its audit rows use this id
export const SET_NUMBER_SEQUENCE_ROW = "00000000-0000-0000-0000-000000000000";

async function read(db: Executor): Promise<NextSetNumber> {
  // Removed Sets keep their number, so count every row
  const { rows } = await db.execute<{ next: number; lowest: number }>(sql`
    select (select case when is_called then last_value + 1 else last_value end from sets_number_seq)::int as next,
           (select coalesce(max(number), 0) + 1 from sets)::int as lowest`);
  return rows[0]!;
}

export const getNextSetNumber = (db: Executor) => read(db);

export async function setNextSetNumber(db: Executor, input: SetNumberInput, actor: SessionUser) {
  return db.transaction(async (tx) => {
    // Wait for Sets being started right now, and hold new ones until this is done
    await tx.execute(sql`lock table sets in exclusive mode`);
    const before = await read(tx);
    if (input.number < before.lowest) {
      throw conflict(`Set ${before.lowest - 1} already exists. The next number must be ${before.lowest} or more.`);
    }
    if (input.number === before.next) return before;
    await tx.execute(sql`select setval('sets_number_seq', ${input.number}, false)`);
    await recordChange(tx, {
      table: "set_number_sequence",
      rowId: SET_NUMBER_SEQUENCE_ROW,
      before: { nextNumber: before.next },
      after: { nextNumber: input.number },
      userId: actor.id,
    });
    return { next: input.number, lowest: before.lowest };
  });
}
