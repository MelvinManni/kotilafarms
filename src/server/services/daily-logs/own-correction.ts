// A log change that fixes the person's own entry made before that entry reached the server (docs/07-offline-sync.md › Corrections)
import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import type { Executor } from "@/db";
import { type dailyLogs, syncMutations } from "@/db/schema";
import type { SyncResult } from "@/schemas/sync";
import type { SessionUser } from "@/types/session";

// Kept in the edit history, so it is clear why the usual edit rules didn't apply
export const CORRECTION_REASON = "Corrected before it reached the farm records";

// As long as a phone keeps a sent entry, so a fix can only name an entry the phone may still hold
export const CORRECTION_WINDOW_DAYS = 7;

// Names the entry that was fixed (first 8 characters of its id), then the person's own reason if they gave one
export function correctionReason(amends: string, typed?: string) {
  const base = `${CORRECTION_REASON} (entry ${amends.slice(0, 8)})`;
  return typed?.trim() ? `${base}: ${typed.trim()}` : base;
}

type LogRow = typeof dailyLogs.$inferSelect;

const WINDOW_MS = CORRECTION_WINDOW_DAYS * 24 * 60 * 60 * 1000;

// `amends` is an entry this person sent from this device in the last 7 days that really saved this log, and nobody changed the log since.
// The log must also be theirs and made in the last 7 days, so a correction can't outlive its window or reach a log someone else started.
export async function isOwnCorrection(db: Executor, amends: string, actor: SessionUser, deviceId: string | null | undefined, log: LogRow, now = Date.now()): Promise<boolean> {
  if (!deviceId || log.createdBy !== actor.id || now - log.createdAt.getTime() > WINDOW_MS) return false;
  const [entry] = await db
    .select()
    .from(syncMutations)
    .where(and(eq(syncMutations.mutationId, amends), gte(syncMutations.receivedAt, sql`now() - make_interval(days => ${CORRECTION_WINDOW_DAYS})`)));
  if (!entry || entry.userId !== actor.id || entry.deviceId !== deviceId || entry.type !== "dailyLog.upsert") return false;
  // The outcome it got, not the ledger status: a resend answered "duplicate" is kept as applied but saved nothing
  const result = entry.result as Partial<SyncResult>;
  return result.status === "applied" && entry.entityId === log.id && result.version === log.version;
}
