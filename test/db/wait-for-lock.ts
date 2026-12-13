// Wait until some query on the test database is blocked behind a row lock (another transaction holds it)
import { sql } from "drizzle-orm";
import type { Db } from "@/db";

export async function waitForLockWait(db: Db, timeoutMs = 5_000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const { rows } = await db.execute<{ n: number }>(sql`select count(*)::int as n from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`);
    if (rows[0]!.n > 0) return;
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error("No query was blocked behind the held row lock.");
}
