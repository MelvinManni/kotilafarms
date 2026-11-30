// splitNote names the other Sets and the whole bill
import { describe, expect, it } from "vitest";
import { splitNote } from "@/utils/format/split-note";

describe("splitNote", () => {
  it("names one other Set", () => {
    expect(splitNote({ sets: [4, 5], total: 30_000 }, 4)).toBe("Shared with Set 5 · ₦30,000 in all");
  });

  it("lists several other Sets", () => {
    expect(splitNote({ sets: [3, 4, 5], total: 10_000 }, 4)).toBe("Shared with Sets 3 and 5 · ₦10,000 in all");
    expect(splitNote({ sets: [2, 3, 4, 5], total: 10_000 }, 5)).toBe("Shared with Sets 2, 3 and 4 · ₦10,000 in all");
  });
});
