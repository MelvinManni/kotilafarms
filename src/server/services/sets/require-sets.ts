// The Sets an entry points at, in number order; a missing or removed one is refused
import "server-only";
import { and, asc, inArray, isNull } from "drizzle-orm";
import type { Executor } from "@/db";
import { sets } from "@/db/schema";
import { unprocessable } from "@/server/errors";

export async function requireSets(db: Executor, ids: string[]) {
  const unique = [...new Set(ids)];
  const rows = await db.select().from(sets).where(and(inArray(sets.id, unique), isNull(sets.deletedAt))).orderBy(asc(sets.number));
  if (rows.length !== unique.length) throw unprocessable(unique.length === 1 ? "That Set wasn't found. Choose another." : "One of those Sets wasn't found. Choose again.");
  return rows;
}
