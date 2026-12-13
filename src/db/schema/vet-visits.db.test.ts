// A vet visit belongs to one Set or farm overhead, never neither or both — enforced by the database
import { describe, it } from "vitest";
import { vetVisits } from "@/db/schema";
import { farmWithSet, made } from "@test/db/factories";
import { expectConstraint, inRollback } from "@test/db/test-db";

describe("vet visits", () => {
  it("refuses a visit with neither a Set nor overhead", async () => {
    await inRollback(async (tx) => {
      const { ownerId } = await farmWithSet(tx);
      const base = { date: "2026-09-26", vetName: "Dr Ade" };
      await expectConstraint(tx, "vet_visits_set_or_overhead", (sp) => sp.insert(vetVisits).values({ ...made(ownerId), ...base }));
    });
  });

  it("refuses a visit with both a Set and overhead", async () => {
    await inRollback(async (tx) => {
      const { ownerId, set } = await farmWithSet(tx);
      const base = { date: "2026-09-26", vetName: "Dr Ade" };
      await expectConstraint(tx, "vet_visits_set_or_overhead", (sp) =>
        sp.insert(vetVisits).values({ ...made(ownerId), ...base, setId: set.id, overhead: true }),
      );
    });
  });

  it("refuses a negative cost", async () => {
    await inRollback(async (tx) => {
      const { ownerId, set } = await farmWithSet(tx);
      const base = { date: "2026-09-26", vetName: "Dr Ade", setId: set.id };
      await expectConstraint(tx, "vet_visits_cost_positive", (sp) => sp.insert(vetVisits).values({ ...made(ownerId), ...base, cost: -1 }));
    });
  });
});
