// Picking a section's view from ?view=, and changing one query param while keeping the rest
import { describe, expect, it } from "vitest";
import { pickView, searchWith } from "@/utils/nav/url-view";

const HEALTH = ["schedule", "medicine", "vet-visits"] as const;

describe("pickView", () => {
  it("opens the view the URL names", () => expect(pickView(HEALTH, "vet-visits", "schedule")).toBe("vet-visits"));
  it("falls back when there is no view", () => {
    expect(pickView(HEALTH, null, "schedule")).toBe("schedule");
    expect(pickView(HEALTH, "", "schedule")).toBe("schedule");
  });
  it("falls back on a view the section does not have", () => expect(pickView(HEALTH, "prices", "schedule")).toBe("schedule"));
  it("matches the exact name only", () => expect(pickView(HEALTH, "Medicine", "schedule")).toBe("schedule"));
  it("works with views made from data, like a Set's tab", () => expect(pickView(["all", "owed", "set4"], "set4", "all")).toBe("set4"));
});

describe("searchWith", () => {
  it("adds a param", () => expect(searchWith("", { view: "owed" })).toBe("?view=owed"));
  it("keeps the other params", () => expect(searchWith("?set=4&add=1", { view: "medicine" })).toBe("?set=4&add=1&view=medicine"));
  it("replaces a param already there", () => expect(searchWith("?view=owed", { view: "set4" })).toBe("?view=set4"));
  it("removes a param given null", () => expect(searchWith("?new=1&view=owed", { new: null })).toBe("?view=owed"));
  it("returns nothing when no params are left", () => expect(searchWith("?view=owed", { view: null })).toBe(""));
});
