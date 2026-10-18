// Feed types: the list for the daily log and purchases; adding, changing, or deleting one nothing uses
import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { Executor } from "@/db";
import { feedTypes } from "@/db/schema";
import { recordChange, recordCreate } from "@/server/audit";
import { conflict, notFound } from "@/server/errors";
import type { FeedTypeCreate, FeedTypeUpdate } from "@/schemas/feed";
import type { SessionUser } from "@/types/session";

export async function listFeedTypes(db: Executor, includeInactive = false) {
  const where = includeInactive ? isNull(feedTypes.deletedAt) : and(isNull(feedTypes.deletedAt), eq(feedTypes.active, true));
  return db
    .select({ id: feedTypes.id, kind: feedTypes.kind, brand: feedTypes.brand, kgPerBag: feedTypes.kgPerBag, active: feedTypes.active, uses: usesOf() })
    .from(feedTypes)
    .where(where)
    .orderBy(asc(feedTypes.kind), asc(feedTypes.brand));
}

// Daily logs and purchases that name this feed, removed ones included (they still point at it)
// Written out in full: inside a subquery a bare "id" would mean the inner table's id
function usesOf() {
  return sql<number>`((select count(*) from daily_logs d where d.feed_type_id = feed_types.id) + (select count(*) from feed_purchases p where p.feed_type_id = feed_types.id))::int`;
}

// Same stage and brand, ignoring case, among feeds not deleted
async function sameFeed(tx: Executor, input: { kind: string; brand: string }, except?: string) {
  const rows = await tx.select({ id: feedTypes.id }).from(feedTypes).where(and(isNull(feedTypes.deletedAt), eq(feedTypes.kind, input.kind as FeedTypeCreate["kind"]), sql`lower(${feedTypes.brand}) = lower(${input.brand})`));
  return rows.some((r) => r.id !== except);
}

export async function addFeedType(db: Executor, input: FeedTypeCreate, actor: SessionUser) {
  return db.transaction(async (tx) => {
    if (await sameFeed(tx, input)) throw conflict(`There is already a ${input.kind} feed called ${input.brand}.`);
    const [row] = await tx.insert(feedTypes).values({ ...input, clientId: randomUUID(), createdBy: actor.id }).returning();
    await recordCreate(tx, "feed_types", row!.id, { userId: actor.id });
    return row!;
  });
}

// Change the brand or bag size, or take a feed off the lists (it stays on old logs and purchases)
export async function updateFeedType(db: Executor, id: string, input: FeedTypeUpdate, actor: SessionUser) {
  return db.transaction(async (tx) => {
    const [before] = await tx.select().from(feedTypes).where(and(eq(feedTypes.id, id), isNull(feedTypes.deletedAt)));
    if (!before) throw notFound("That feed");
    if (await sameFeed(tx, { kind: input.kind ?? before.kind, brand: input.brand ?? before.brand }, id)) throw conflict("Another feed already has this stage and brand.");
    const [after] = await tx.update(feedTypes).set(input).where(eq(feedTypes.id, id)).returning();
    await recordChange(tx, { table: "feed_types", rowId: id, before, after: input, userId: actor.id });
    return after!;
  });
}

// Only a feed no record uses can go; a used feed is retired instead, so old records keep their name
export async function deleteFeedType(db: Executor, id: string, actor: SessionUser) {
  return db.transaction(async (tx) => {
    const [before] = await tx.select({ id: feedTypes.id, uses: usesOf() }).from(feedTypes).where(and(eq(feedTypes.id, id), isNull(feedTypes.deletedAt)));
    if (!before) throw notFound("That feed");
    if (before.uses > 0) throw conflict(`This feed is on ${before.uses} ${before.uses === 1 ? "record" : "records"}, so it can't be deleted. Untick "Still bought" to take it off the lists.`);
    const deletedAt = new Date();
    await tx.update(feedTypes).set({ deletedAt }).where(eq(feedTypes.id, id));
    await recordChange(tx, { table: "feed_types", rowId: id, before: { deletedAt: null }, after: { deletedAt }, userId: actor.id });
  });
}
