// Vet visit rows read the same on the ledger, phone rows and details
import { describe, expect, it } from "vitest";
import type { VetVisitRow } from "@/types/health";
import { vetVisitPlace, vetVisitRows } from "@/utils/health/vet-visit-rows";

const visit = (over: Partial<VetVisitRow>): VetVisitRow => ({
  id: "v1", setId: "s4", setNumber: 4, overhead: false, date: "2026-12-12", vetName: "Dr Okafor", reason: null, findings: null, cost: null,
  by: { id: "u1", name: "Adaeze Obi" }, createdAt: "2026-12-12T18:25:00.000Z", ...over,
});

describe("vetVisitRows", () => {
  it("names the Set, or the whole farm", () => {
    expect(vetVisitPlace(visit({}))).toBe("Set 4");
    expect(vetVisitPlace(visit({ setId: null, setNumber: null, overhead: true }))).toBe("Whole farm");
  });

  it("shapes a visit with a cost and a reason", () => {
    const [row] = vetVisitRows([visit({ cost: 15_000, reason: "Coughing in pen 2" })]);
    expect(row).toEqual({
      id: "v1",
      date: "Sat 12 Dec",
      vet: { value: "Dr Okafor", sub: "Coughing in pen 2" },
      set: { tag: { tone: "success", label: "Set 4" } },
      cost: "₦15,000",
      by: { value: "Adaeze", sub: "12 Dec, 7:25pm" },
    });
  });

  it("shows a dash for no cost and a grey tag for the whole farm", () => {
    const [row] = vetVisitRows([visit({ setId: null, setNumber: null, overhead: true })]);
    expect(row!.vet).toBe("Dr Okafor");
    expect(row!.set).toEqual({ tag: { tone: "neutral", label: "Whole farm" } });
    expect(row!.cost).toEqual({ value: "—", tone: "muted" });
  });
});
