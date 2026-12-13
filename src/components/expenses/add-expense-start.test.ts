// Where Add an expense opens for each entry point
import { describe, expect, it } from "vitest";
import { firstSub, startFromType, startStep } from "@/components/expenses/add-expense-start";

describe("startStep", () => {
  it("opens the picker with nothing chosen", () => {
    expect(startStep("picker")).toEqual({ step: "pick", kind: null, sub: null });
  });
  it("opens Feed on bags or ingredients", () => {
    expect(startStep("feed")).toEqual({ step: "form", kind: "feed", sub: "bags" });
    expect(startStep("ingredients")).toEqual({ step: "form", kind: "feed", sub: "ingredients" });
  });
  it("opens Health on medicine or a vet visit", () => {
    expect(startStep("medicine")).toEqual({ step: "form", kind: "health", sub: "medicine" });
    expect(startStep("vet")).toEqual({ step: "form", kind: "health", sub: "vet" });
  });
  it("opens the Others form with no sub-choice", () => {
    expect(startStep("others")).toEqual({ step: "form", kind: "others", sub: null });
  });
});

describe("firstSub", () => {
  it("picks feed bags, medicine, or nothing for Others", () => {
    expect(firstSub("feed")).toBe("bags");
    expect(firstSub("health")).toBe("medicine");
    expect(firstSub("others")).toBeNull();
  });
});

describe("startFromType", () => {
  it("keeps the known forms", () => {
    for (const type of ["feed", "ingredients", "medicine", "vet", "others"] as const) expect(startFromType(type)).toBe(type);
  });
  it("opens Health on medicine", () => {
    expect(startFromType("health")).toBe("medicine");
  });
  it("opens the picker for anything else", () => {
    expect(startFromType(null)).toBe("picker");
    expect(startFromType("")).toBe("picker");
    expect(startFromType("sales")).toBe("picker");
  });
});
