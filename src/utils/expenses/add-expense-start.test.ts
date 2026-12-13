// Where Add an expense opens for each entry point, and the links that open it
import { describe, expect, it } from "vitest";
import type { AddExpenseStart } from "@/types/add-expense";
import { addExpenseHref, expensesHref, firstSub, presetSetFromFilter, startFromType, startStep } from "@/utils/expenses/add-expense-start";

const SET_ID = "0b9a7a51-6d0b-4c47-9a39-2f4f1f0f6c11";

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

describe("addExpenseHref", () => {
  it("opens the picker with no form or Set", () => {
    expect(addExpenseHref()).toBe("/expenses?add=1");
    expect(addExpenseHref("picker")).toBe("/expenses?add=1");
  });
  it("names the form to open on, and the Set to preset", () => {
    expect(addExpenseHref("vet")).toBe("/expenses?add=1&type=vet");
    expect(addExpenseHref(undefined, SET_ID)).toBe(`/expenses?add=1&set=${SET_ID}`);
    expect(addExpenseHref("medicine", SET_ID)).toBe(`/expenses?add=1&type=medicine&set=${SET_ID}`);
  });
  it("opens where it was asked to, once the page reads it back", () => {
    for (const start of ["picker", "feed", "ingredients", "medicine", "vet", "others"] as AddExpenseStart[]) {
      const query = new URL(addExpenseHref(start, SET_ID), "http://farm").searchParams;
      expect(startFromType(query.get("type"))).toBe(start);
      expect(query.get("set")).toBe(SET_ID);
    }
  });
});

describe("presetSetFromFilter", () => {
  it("presets the filtered Set, but not overhead or no filter", () => {
    expect(presetSetFromFilter(SET_ID)).toBe(SET_ID);
    expect(presetSetFromFilter("overhead")).toBeUndefined();
    expect(presetSetFromFilter(undefined)).toBeUndefined();
    expect(presetSetFromFilter(null)).toBeUndefined();
  });
});

describe("expensesHref", () => {
  it("keeps the Set filter when the form closes", () => {
    expect(expensesHref()).toBe("/expenses");
    expect(expensesHref(SET_ID)).toBe(`/expenses?set=${SET_ID}`);
    expect(expensesHref("overhead")).toBe("/expenses?set=overhead");
  });
});
