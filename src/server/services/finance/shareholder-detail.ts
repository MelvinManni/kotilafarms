// One shareholder: their place in the register, every naira in and out, their loans, and every change to any of it
import "server-only";
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import type { Executor } from "@/db";
import { auditEvents, capitalEntries, shareholders, users } from "@/db/schema";
import { env } from "@/lib/env";
import { notFound } from "@/server/errors";
import { recordNames } from "@/server/services/activity/context";
import { capitalFor } from "@/server/services/finance/capital";
import type { ShareholderDetail } from "@/types/capital";
import { describeActivity } from "@/utils/activity/describe-activity";
import { todayInZone } from "@/utils/dates/today-in-zone";

async function entriesFor(db: Executor, id: string) {
  return db
    .select({ id: capitalEntries.id, date: capitalEntries.date, amount: capitalEntries.amount, note: capitalEntries.note, recordedBy: users.name })
    .from(capitalEntries)
    .innerJoin(users, eq(users.id, capitalEntries.createdBy))
    .where(and(eq(capitalEntries.shareholderId, id), isNull(capitalEntries.deletedAt)))
    .orderBy(desc(capitalEntries.date), desc(capitalEntries.createdAt));
}

// Changes to the person, their entries and their loans, newest first
async function activityFor(db: Executor, records: { table: string; ids: string[] }[]) {
  const scopes = records.filter((r) => r.ids.length).map((r) => and(eq(auditEvents.table, r.table), inArray(auditEvents.rowId, r.ids)));
  const rows = await db
    .select({ e: auditEvents, who: users.name, role: users.role })
    .from(auditEvents)
    .innerJoin(users, eq(users.id, auditEvents.userId))
    .where(or(...scopes))
    .orderBy(desc(auditEvents.at), sql`case when ${auditEvents.action} = 'create' then 1 else 0 end`, asc(auditEvents.id))
    .limit(200);
  const names = await recordNames(db, rows.map((r) => ({ table: r.e.table, rowId: r.e.rowId })));
  return rows.map(({ e, who, role }) => ({
    id: e.id,
    at: e.at.toISOString(),
    who,
    role,
    text: describeActivity({ source: "audit", action: e.action, table: e.table, field: e.field, oldValue: e.oldValue, newValue: e.newValue }, names.get(`${e.table}|${e.rowId}`)),
    reason: e.reason,
    ip: null,
  }));
}

export async function shareholderDetail(db: Executor, id: string, today: string): Promise<ShareholderDetail> {
  const [person] = await db.select({ createdAt: shareholders.createdAt }).from(shareholders).where(and(eq(shareholders.id, id), isNull(shareholders.deletedAt)));
  if (!person) throw notFound("That shareholder");
  const capital = await capitalFor(db, today);
  const shareholder = [...capital.shareholders, ...capital.removed].find((s) => s.id === id)!;
  const loans = capital.loans.filter((l) => l.lender.id === id);
  const entries = await entriesFor(db, id);
  const activity = await activityFor(db, [
    { table: "shareholders", ids: [id] },
    { table: "capital_entries", ids: entries.map((e) => e.id) },
    { table: "loans", ids: loans.map((l) => l.id) },
  ]);
  return {
    shareholder,
    addedOn: todayInZone(env().FARM_TIMEZONE, person.createdAt),
    entries,
    loans,
    loansOutstanding: loans.filter((l) => !l.repaidOn).reduce((a, l) => a + l.amount, 0),
    activity,
    capital,
  };
}
