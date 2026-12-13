// Quick actions are filtered to what each role may do
import { describe, expect, it } from "vitest";
import { QUICK_ACTIONS, quickActionsFor } from "@/constants/quick-actions";

describe("quickActionsFor", () => {
  it("gives a recorder only Log today and Weigh birds", () => {
    expect(quickActionsFor("recorder").map((a) => a.id)).toEqual(["log", "weigh"]);
  });

  it("gives an owner every action", () => {
    expect(quickActionsFor("owner").map((a) => a.id)).toEqual(QUICK_ACTIONS.map((a) => a.id));
  });

  it("gives Medicine and Vet visit icons of their own", () => {
    const icon = (id: string) => QUICK_ACTIONS.find((a) => a.id === id)?.icon;
    expect(icon("medicine")).toBe("syringe");
    expect(icon("medicine")).not.toBe(icon("vet"));
  });

  it("gives a manager every action", () => {
    expect(quickActionsFor("manager").map((a) => a.id)).toEqual(QUICK_ACTIONS.map((a) => a.id));
  });
});
