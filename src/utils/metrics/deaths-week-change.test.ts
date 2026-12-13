// When the Overview compares this week's deaths with last week's
import { describe, expect, it } from "vitest";
import { deathsWeekChange } from "@/utils/metrics/deaths-week-change";

const trend = (thisWeek: number, lastWeek: number) => ({ thisWeek, lastWeek, perWeekAverage: 0 });

describe("deathsWeekChange", () => {
  it("says how many more or fewer died this week", () => {
    expect(deathsWeekChange({ status: "growing", dayOfAge: 20, trend: trend(9, 5) })).toEqual({ direction: "up", change: 4 });
    expect(deathsWeekChange({ status: "selling", dayOfAge: 35, trend: trend(2, 6) })).toEqual({ direction: "down", change: 4 });
  });

  it("stays quiet before the Set has two whole weeks, when closed, or when level", () => {
    expect(deathsWeekChange({ status: "brooding", dayOfAge: 12, trend: trend(3, 9) })).toBeNull();
    expect(deathsWeekChange({ status: "closed", dayOfAge: 42, trend: trend(0, 4) })).toBeNull();
    expect(deathsWeekChange({ status: "growing", dayOfAge: 21, trend: trend(4, 4) })).toBeNull();
  });
});
