// Names for outbox entries in the sync sheet
import { describe, expect, it } from "vitest";
import { describeItem } from "@/lib/offline/describe-item";
import type { OutboxItem } from "@/lib/offline/outbox-types";

const item = (type: OutboxItem["type"], payload: Record<string, unknown>) => ({ type, payload }) as OutboxItem;
const setNumber = (id: string) => (id === "s4" ? 4 : undefined);

describe("describeItem", () => {
  it("names feed, ingredient, medicine and vet visit entries", () => {
    expect(describeItem(item("feedPurchase.create", { date: "2026-09-25", setId: "s4" }), setNumber)).toBe("Feed purchase · Fri 25 Sep");
    expect(describeItem(item("ingredientPurchase.create", { date: "2026-09-25", setId: "s4" }), setNumber)).toBe("Ingredients · Fri 25 Sep");
    expect(describeItem(item("healthRecord.create", { date: "2026-09-25", item: "Elrox" }), setNumber)).toBe("Medicine · Elrox");
    expect(describeItem(item("vetVisit.create", { date: "2026-09-25", overhead: true }), setNumber)).toBe("Vet visit · Fri 25 Sep");
  });

  it("names logs and expenses, leaving off a blank description", () => {
    expect(describeItem(item("dailyLog.upsert", { date: "2026-09-25", setId: "s4" }), setNumber)).toBe("Set 4 log · Fri 25 Sep");
    expect(describeItem(item("expense.create", { amount: 12_000, description: "Diesel" }), setNumber)).toBe("Expense · ₦12,000 · Diesel");
    expect(describeItem(item("expense.create", { amount: 12_000, description: "" }), setNumber)).toBe("Expense · ₦12,000");
  });
});
