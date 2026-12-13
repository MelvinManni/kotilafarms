// Step maths for multi-step flows: direction follows the order of the steps
import { describe, expect, it } from "vitest";
import { firstStep, moveTo, stepAfter, stepBefore } from "@/components/kotila/step-flow/step-state";

const STEPS = ["type", "details", "done"] as const;

describe("step state", () => {
  it("moves forward when the next step comes later", () => {
    expect(moveTo(STEPS, "type", "details")).toEqual({ step: "details", direction: "forward" });
  });
  it("moves back when the next step comes earlier", () => {
    expect(moveTo(STEPS, "done", "type")).toEqual({ step: "type", direction: "back" });
  });
  it("names the steps either side", () => {
    expect(stepAfter(STEPS, "type")).toBe("details");
    expect(stepAfter(STEPS, "done")).toBeUndefined();
    expect(stepBefore(STEPS, "details")).toBe("type");
    expect(stepBefore(STEPS, "type")).toBeUndefined();
  });
  it("refuses an empty list of steps", () => {
    expect(() => firstStep([])).toThrow("A step flow needs at least one step");
    expect(firstStep(STEPS)).toBe("type");
  });
});
