// The unit project has no DOM, so this checks the pure grid-class mapping only (no render)
import { describe, expect, it } from "vitest";
import { choiceTilesGridClass } from "@/components/kotila/fields/choice-tiles";

describe("choiceTilesGridClass", () => {
  it("stacks a single column on every size when columns is 1", () => {
    expect(choiceTilesGridClass(1)).toBe("grid grid-cols-1 gap-3");
  });

  it("adds three columns from sm: up when columns is 3", () => {
    const className = choiceTilesGridClass(3);
    expect(className).toContain("grid-cols-1");
    expect(className).toContain("sm:grid-cols-3");
  });
});
