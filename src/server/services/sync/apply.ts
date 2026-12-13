// Apply one queued mutation with the same services the online API uses
import "server-only";
import * as z from "zod/mini";
import type { Tx } from "@/db";
import { OWNER_MANAGER } from "@/lib/auth/roles";
import { dailyLogUpsertSchema } from "@/schemas/daily-log";
import { expenseCreateSchema } from "@/schemas/expense";
import { feedPurchaseCreateSchema, ingredientPurchaseCreateSchema } from "@/schemas/feed";
import { healthRecordCreateSchema } from "@/schemas/health";
import type { SyncMutation, SyncResult } from "@/schemas/sync";
import { vetVisitCreateSchema } from "@/schemas/vet-visit";
import { weightSampleCreateSchema } from "@/schemas/weight";
import { requireRole } from "@/server/auth";
import { unprocessable } from "@/server/errors";
import { upsertDailyLog } from "@/server/services/daily-logs/upsert";
import { createExpense } from "@/server/services/expenses/create";
import { createIngredientPurchase } from "@/server/services/feed/ingredients";
import { createFeedPurchase } from "@/server/services/feed/purchases";
import { createHealthRecord } from "@/server/services/health/records";
import { createVetVisit } from "@/server/services/health/vet-visits";
import { createWeightSample } from "@/server/services/weights";
import type { SessionUser } from "@/types/session";

// Log and weight payloads carry the Set they belong to
const setPayload = z.looseObject({ setId: z.uuid() });

type Applied = Omit<SyncResult, "mutationId">;

// A create that was already saved (same clientId) is a duplicate, not a second row
const saved = (created: boolean, row: { id: string; version: number }): Applied => ({ status: created ? "applied" : "duplicate", id: row.id, version: row.version });

export async function applyMutation(tx: Tx, m: SyncMutation, user: SessionUser, today: string, deviceId: string): Promise<Applied> {
  const withClient = { ...(m.payload as object), clientId: m.clientId, enteredOfflineAt: m.enteredOfflineAt };
  const offline = { deviceId, enteredOfflineAt: m.enteredOfflineAt };
  if (m.type === "dailyLog.upsert") {
    const { setId } = setPayload.parse(m.payload);
    const input = dailyLogUpsertSchema.parse(withClient);
    const r = await upsertDailyLog(tx, setId, input, user, today, { onConflict: "record", mutationId: m.mutationId, deviceId, amends: m.amends });
    if (r.status === "conflict") return { status: "conflict", conflictId: r.conflictId, id: r.existingId };
    return { status: r.status, id: r.log.id, version: r.log.version };
  }
  if (m.type === "weightSample.create") {
    const { setId } = setPayload.parse(m.payload);
    const { sample, created } = await createWeightSample(tx, setId, weightSampleCreateSchema.parse(withClient), user, today, { deviceId });
    return { ...saved(created, sample), possibleDuplicateOf: sample.possibleDuplicateOf };
  }
  // Money entries: owners and managers only
  requireRole(user, OWNER_MANAGER);
  if (m.type === "expense.create") {
    const { expense, created } = await createExpense(tx, expenseCreateSchema.parse(withClient), user, { deviceId, manual: true });
    return { ...saved(created, expense), possibleDuplicateOf: expense.possibleDuplicateOf };
  }
  if (m.type === "feedPurchase.create") {
    const { purchase, created } = await createFeedPurchase(tx, feedPurchaseCreateSchema.parse(withClient), user, offline);
    return saved(created, purchase);
  }
  if (m.type === "ingredientPurchase.create") {
    const { purchase, created } = await createIngredientPurchase(tx, ingredientPurchaseCreateSchema.parse(withClient), user, offline);
    return saved(created, purchase);
  }
  if (m.type === "healthRecord.create") {
    const { record, created } = await createHealthRecord(tx, healthRecordCreateSchema.parse(withClient), user, today, offline);
    return saved(created, record);
  }
  if (m.type === "vetVisit.create") {
    const { visit, created } = await createVetVisit(tx, vetVisitCreateSchema.parse(withClient), user, today, { deviceId });
    return saved(created, visit);
  }
  throw unprocessable("This kind of entry can't be sent yet.");
}
