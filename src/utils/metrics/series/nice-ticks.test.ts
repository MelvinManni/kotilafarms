// Tests for chart axis ticks
import { describe, expect, it } from "vitest";
import { niceMax, niceTicks } from "@/utils/metrics/series/nice-ticks";

describe("niceTicks", () => {
  it("a zero or negative max gives a single step up to 1", () => {
    expect(niceTicks(0)).toEqual([0, 1]);
    expect(niceTicks(-5)).toEqual([0, 1]);
  });

  it("picks the step 2 x 10^n when that just covers the max", () => {
    expect(niceTicks(7, 4)).toEqual([0, 2, 4, 6, 8]);
  });

  it("picks the step 2.5 x 10^n", () => {
    expect(niceTicks(100, 4)).toEqual([0, 25, 50, 75, 100]);
  });

  it("picks the step 5 x 10^n", () => {
    expect(niceTicks(18, 4)).toEqual([0, 5, 10, 15, 20]);
  });

  it("works below 1 (a mortality rate, as a ratio)", () => {
    expect(niceTicks(0.07, 4)).toEqual([0, 0.02, 0.04, 0.06, 0.08]);
  });

  it("the top tick is always at or above the max", () => {
    for (const max of [3, 9, 42, 999, 1234, 0.3]) {
      const ticks = niceTicks(max, 4);
      expect(ticks.at(-1)!).toBeGreaterThanOrEqual(max);
    }
  });

  it("honours a different tick count", () => {
    expect(niceTicks(10, 5)).toEqual([0, 2, 4, 6, 8, 10]);
  });

  it("a count below 1 or with a fraction still gives whole steps", () => {
    expect(niceTicks(10, 0)).toEqual([0, 10]);
    expect(niceTicks(10, -3)).toEqual([0, 10]);
    expect(niceTicks(10, 2.7)).toEqual([0, 5, 10]);
  });
});

describe("niceMax", () => {
  it("is the top tick", () => expect(niceMax(7)).toBe(8));
});
