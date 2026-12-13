// db:setup makes one owner and the fixed lists, and is safe to run twice
import { count, eq } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { breedCurves, expenseCategories, settings, stockTypes, users, vaccineScheduleDefaults } from "@/db/schema";
import { createFirstOwner } from "@/db/setup/create-first-owner";
import { insertReferenceData } from "@/db/setup/insert-reference-data";
import { hashPassword, verifyPassword } from "@/server/password";
import { inRollback } from "@test/db/test-db";

const owner = { name: "Kosi", email: "Kosi@Example.com", passwordHash: "" };

describe("db setup", () => {
  it("starts from a blank database", async () => {
    await inRollback(async (tx) => {
      const [people] = await tx.select({ n: count() }).from(users);
      expect(people!.n).toBe(0);
    });
  });

  it("makes the first owner once, with a lowercased email and a working password", async () => {
    await inRollback(async (tx) => {
      const passwordHash = await hashPassword("change-me-now-please");
      const first = await createFirstOwner(tx, { ...owner, passwordHash });
      const again = await createFirstOwner(tx, { ...owner, email: "someone@else.com", passwordHash });
      expect(first.created).toBe(true);
      expect(again).toEqual({ id: first.id, created: false });
      const [row] = await tx.select().from(users).where(eq(users.id, first.id));
      expect(row!.email).toBe("kosi@example.com");
      expect(row!.role).toBe("owner");
      expect(await verifyPassword(row!.passwordHash, "change-me-now-please")).toBe(true);
      expect(await verifyPassword(row!.passwordHash, "wrong-password")).toBe(false);
    });
  });

  it("adds the spec's lists and adds nothing the second time", async () => {
    await inRollback(async (tx) => {
      const { id } = await createFirstOwner(tx, { ...owner, passwordHash: "x" });
      await insertReferenceData(tx, id);
      await insertReferenceData(tx, id);
      const n = async (table: PgTable) => (await tx.select({ n: count() }).from(table))[0]!.n;
      expect(await n(expenseCategories)).toBe(11);
      expect(await n(stockTypes)).toBe(1);
      expect(await n(vaccineScheduleDefaults)).toBe(4);
      expect(await n(breedCurves)).toBe(1);
      expect(await n(settings)).toBe(3);
    });
  });

  it("names categories per the spec, with the new vet category", async () => {
    await inRollback(async (tx) => {
      const { id } = await createFirstOwner(tx, { ...owner, passwordHash: "x" });
      await insertReferenceData(tx, id);
      const rows = await tx.select({ key: expenseCategories.key, name: expenseCategories.name, isCapitalEligible: expenseCategories.isCapitalEligible }).from(expenseCategories);
      const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
      expect(byKey.vet).toEqual({ key: "vet", name: "Vet visits", isCapitalEligible: false });
      expect(byKey.day_olds!.name).toBe("Birds (day-olds)");
      expect(byKey.drugs!.name).toBe("Medicine and vaccines");
      expect(byKey.transport!.name).toBe("Transportation");
      expect(byKey.brooding!.name).toBe("Brooding");
      expect(byKey.litter!.name).toBe("Litter");
      expect(byKey.processing!.name).toBe("Defeathering and gutting");
      expect(byKey.equipment!.name).toBe("Equipment");
      expect(byKey.other!.name).toBe("Misc");
      expect(byKey.feed!.name).toBe("Feed");
      expect(byKey.labour!.name).toBe("Labour");
    });
  });
});
