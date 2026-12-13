// When the Overview compares this week's deaths with last week's, and how it says so
import { describe, expect, it } from "vitest";
import { deathsWeekChange, deathsWeekChangeLabel } from "@/utils/metrics/deaths-week-change";

const trend = (thisWeek: number, lastWeek: number, logsThisWeek = 7, logsLastWeek = 7) => ({ thisWeek, lastWeek, perWeekAverage: 0, logsThisWeek, logsLastWeek });

describe("deathsWeekChange", () => {
  it("says how many more or fewer died this week", () => {
    expect(deathsWeekChange({ status: "growing", trend: trend(9, 5) })).toEqual({ direction: "up", change: 4 });
    expect(deathsWeekChange({ status: "selling", trend: trend(2, 6, 3, 5) })).toEqual({ direction: "down", change: 4 });
  });

  it("stays quiet when a week has no log, when closed, or when level", () => {
    expect(deathsWeekChange({ status: "brooding", trend: trend(3, 0, 6, 0) })).toBeNull();
    expect(deathsWeekChange({ status: "growing", trend: trend(0, 4, 0, 7) })).toBeNull();
    expect(deathsWeekChange({ status: "closed", trend: trend(0, 4) })).toBeNull();
    expect(deathsWeekChange({ status: "growing", trend: trend(4, 4) })).toBeNull();
  });
});

describe("deathsWeekChangeLabel", () => {
  it("names last week as the baseline", () => {
    expect(deathsWeekChangeLabel({ direction: "up", change: 4 })).toBe("4 more than last week");
    expect(deathsWeekChangeLabel({ direction: "down", change: 1 })).toBe("1 fewer than last week");
  });
});
