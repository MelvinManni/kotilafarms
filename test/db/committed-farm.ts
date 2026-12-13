// A farm saved for real, not rolled back, for tests that need two connections at once; `remove` deletes every row it made
import { eq, inArray } from "drizzle-orm";
import type { Db } from "@/db";
import { auditEvents, breedCurves, dailyLogConflicts, dailyLogs, devices, expenseCategories, expenses, sets, settings, setVaccines, stockTypes, syncMutations, users, vaccineScheduleDefaults } from "@/db/schema";
import { readyFarm } from "@test/db/farm";
import { makeSet } from "@test/db/sets";

export async function committedFarm(db: Db) {
  const farm = await db.transaction(async (tx) => {
    const people = await readyFarm(tx);
    return { ...people, set: await makeSet(tx, people.owner) };
  });
  const ids = [farm.owner.id, farm.manager.id, farm.recorder.id];
  const remove = async () => {
    await db.delete(auditEvents).where(inArray(auditEvents.userId, ids));
    await db.delete(dailyLogConflicts).where(eq(dailyLogConflicts.setId, farm.set.id));
    await db.delete(syncMutations).where(inArray(syncMutations.userId, ids));
    await db.delete(dailyLogs).where(eq(dailyLogs.setId, farm.set.id));
    await db.delete(setVaccines).where(eq(setVaccines.setId, farm.set.id));
    await db.delete(expenses).where(eq(expenses.setId, farm.set.id));
    await db.delete(sets).where(eq(sets.id, farm.set.id));
    await db.delete(devices).where(inArray(devices.userId, ids));
    await db.delete(settings);
    for (const t of [vaccineScheduleDefaults, breedCurves, stockTypes, expenseCategories]) await db.delete(t).where(eq(t.createdBy, farm.owner.id));
    await db.delete(users).where(inArray(users.id, ids));
  };
  return { ...farm, remove };
}
