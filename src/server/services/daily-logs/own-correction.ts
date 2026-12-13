// A log change that fixes the person's own entry made before that entry reached the server (docs/07-offline-sync.md › Corrections)
import "server-only";
import { eq } from "drizzle-orm";
import type { Executor } from "@/db";
import { type dailyLogs, syncMutations } from "@/db/schema";
import type { SessionUser } from "@/types/session";

// Kept in the edit history, so it is clear why the usual edit rules didn't apply
export const CORRECTION_REASON = "Corrected before it reached the farm records";

export const correctionReason = (typed?: string) => (typed?.trim() ? `${CORRECTION_REASON}: ${typed.trim()}` : CORRECTION_REASON);

type LogRow = typeof dailyLogs.$inferSelect;

// `amends` is this person's own entry that saved this log (the caller has checked the log's clientId), and nobody changed the log since
export async function isOwnCorrection(db: Executor, amends: string, actor: SessionUser, log: LogRow): Promise<boolean> {
  const [entry] = await db.select().from(syncMutations).where(eq(syncMutations.mutationId, amends));
  if (!entry || entry.userId !== actor.id || entry.type !== "dailyLog.upsert" || entry.status !== "applied") return false;
  const result = entry.result as { id?: string; version?: number };
  return entry.entityId === log.id && result.version === log.version;
}
