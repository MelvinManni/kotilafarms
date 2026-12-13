// The treatment form needs only the Set, the day and what was given
import { describe, expect, it } from "vitest";
import { checkTreatment, emptyTreatment } from "@/components/health/treatment-form";

const clientId = crypto.randomUUID();
const setId = crypto.randomUUID();

describe("checkTreatment", () => {
  it("saves with no dose, cost or why", () => {
    const { body, errors } = checkTreatment({ ...emptyTreatment("2026-12-13", setId), item: "Glucose" }, clientId);
    expect(errors).toEqual({});
    expect(body).toMatchObject({ clientId, setId, item: "Glucose", dose: null, cost: null, reason: null });
  });

  it("keeps a typed dose, cost and why, trimmed", () => {
    const { body } = checkTreatment({ ...emptyTreatment("2026-12-13", setId), item: "Elrox", dose: " 100 g ", cost: 2_400, reason: " Wet litter " }, clientId);
    expect(body).toMatchObject({ dose: "100 g", cost: 2_400, reason: "Wet litter" });
  });

  it("still needs the Set and what was given", () => {
    const { body, errors } = checkTreatment(emptyTreatment("2026-12-13"), clientId);
    expect(body).toBeUndefined();
    expect(errors).toEqual({ setId: "Choose the Set.", item: "What was given?" });
  });
});
