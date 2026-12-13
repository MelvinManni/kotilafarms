// The vet visit form needs only the Set or farm, the day and the vet's name
import { describe, expect, it } from "vitest";
import { checkVetVisit, emptyVetVisit } from "@/components/health/vet-visit-form";
import { OVERHEAD } from "@/constants/attribution";

const clientId = crypto.randomUUID();
const setId = crypto.randomUUID();

describe("checkVetVisit", () => {
  it("saves a visit to a Set with no reason, findings or cost", () => {
    const { body, errors } = checkVetVisit({ ...emptyVetVisit("2026-12-13", setId), vetName: "Dr Okafor" }, clientId);
    expect(errors).toEqual({});
    expect(body).toMatchObject({ clientId, setId, overhead: false, date: "2026-12-13", vetName: "Dr Okafor", reason: null, findings: null });
    expect(body?.cost).toBeUndefined();
  });

  it("saves a visit to the whole farm with its details, trimmed", () => {
    const { body } = checkVetVisit({ ...emptyVetVisit("2026-12-13", OVERHEAD), vetName: " Dr Okafor ", reason: " Routine check ", findings: " Birds look well ", cost: 15_000 }, clientId);
    expect(body).toMatchObject({ setId: null, overhead: true, vetName: "Dr Okafor", reason: "Routine check", findings: "Birds look well", cost: 15_000 });
  });

  it("still needs the vet's name and who the visit was for", () => {
    const { body, errors } = checkVetVisit(emptyVetVisit("2026-12-13"), clientId);
    expect(body).toBeUndefined();
    expect(errors).toEqual({ vetName: "Who was the vet?", setId: "Choose the Set they came for, or the whole farm." });
  });
});
