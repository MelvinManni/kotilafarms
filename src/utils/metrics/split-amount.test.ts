// splitAmount: even shares in whole naira that always add back up
import { describe, expect, it } from "vitest";
import { splitAmount } from "@/utils/metrics/split-amount";

describe("splitAmount", () => {
  it("splits evenly when it divides", () => {
    expect(splitAmount(30_000, 2)).toEqual([15_000, 15_000]);
    expect(splitAmount(9_000, 3)).toEqual([3_000, 3_000, 3_000]);
  });

  it("gives the naira left over to the first shares, so the shares add up to the bill", () => {
    expect(splitAmount(10_000, 3)).toEqual([3_334, 3_333, 3_333]);
    expect(splitAmount(5, 7)).toEqual([1, 1, 1, 1, 1, 0, 0]);
    for (const [amount, parts] of [[12_345, 4], [1, 2], [999_999, 7]] as const) expect(splitAmount(amount, parts).reduce((a, b) => a + b, 0)).toBe(amount);
  });

  it("gives nothing for no parts", () => {
    expect(splitAmount(100, 0)).toEqual([]);
  });
});
