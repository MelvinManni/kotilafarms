// A waiting entry says when an earlier entry for the same record holds it back
import { describe, expect, it } from "vitest";
import { heldBehind } from "@/lib/offline/held-behind";
import type { OutboxItem } from "@/lib/offline/outbox-types";

const item = (mutationId: string, order: number, status: OutboxItem["status"], clientId = "c1"): OutboxItem => ({
  mutationId, clientId, order, status, type: "dailyLog.upsert", payload: {}, userId: "u1", createdAt: "2026-09-26T08:00:00.000Z", attempts: 0, nextAttemptAt: "2026-09-26T08:00:00.000Z",
});

describe("heldBehind", () => {
  it("names a turned-down or clashing earlier entry for the same record", () => {
    const waiting = item("b", 2, "pending");
    expect(heldBehind(waiting, [item("a", 1, "rejected"), waiting])).toBe("rejected");
    expect(heldBehind(waiting, [item("a", 1, "conflict"), waiting])).toBe("conflict");
  });

  it("says nothing when the earlier entry was sent, belongs to another record, or comes later", () => {
    const waiting = item("b", 2, "pending");
    expect(heldBehind(waiting, [item("a", 1, "sent"), waiting])).toBeNull();
    expect(heldBehind(waiting, [item("a", 1, "rejected", "c2"), waiting])).toBeNull();
    expect(heldBehind(waiting, [waiting, item("c", 3, "rejected")])).toBeNull();
    expect(heldBehind({ ...waiting, status: "sending" }, [item("a", 1, "rejected"), waiting])).toBeNull();
  });
});
