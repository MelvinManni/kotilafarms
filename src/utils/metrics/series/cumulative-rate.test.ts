// Tests for the running mortality rate by day of age
import { describe, expect, it } from "vitest";
import { cumulativeRate } from "@/utils/metrics/series/cumulative-rate";

describe("cumulativeRate", () => {
  it("Set 3: 500 intake, 35 deaths over the cycle, ends at 7.0%", () => {
    const deathsByDay = [
      { date: "2026-01-01", deaths: 5 }, // day 0
      { date: "2026-01-03", deaths: 10 }, // day 2
      { date: "2026-01-06", deaths: 20 }, // day 5
    ];
    const points = cumulativeRate(deathsByDay, 500, "2026-01-01");
    expect(points).toEqual([
      { day: 0, rate: 0.01 },
      { day: 1, rate: 0.01 }, // no log: carries day 0 forward
      { day: 2, rate: 0.03 },
      { day: 3, rate: 0.03 },
      { day: 4, rate: 0.03 },
      { day: 5, rate: 0.07 },
    ]);
  });

  it("day 0 starts at 0 when nothing died yet", () => {
    const points = cumulativeRate([{ date: "2026-01-03", deaths: 4 }], 100, "2026-01-01");
    expect(points[0]).toEqual({ day: 0, rate: 0 });
    expect(points.at(-1)).toEqual({ day: 2, rate: 0.04 });
  });

  it("an optional toDay carries the last rate on past the last log", () => {
    const deathsByDay = [{ date: "2026-01-01", deaths: 7 }];
    const points = cumulativeRate(deathsByDay, 100, "2026-01-01", 3);
    expect(points).toEqual([
      { day: 0, rate: 0.07 },
      { day: 1, rate: 0.07 },
      { day: 2, rate: 0.07 },
      { day: 3, rate: 0.07 },
    ]);
  });

  it("ignores a row logged before the start date", () => {
    const deathsByDay = [{ date: "2025-12-31", deaths: 9 }, { date: "2026-01-01", deaths: 1 }];
    expect(cumulativeRate(deathsByDay, 100, "2026-01-01")).toEqual([{ day: 0, rate: 0.01 }]);
  });

  it("no deaths logged at all still gives day 0", () => {
    expect(cumulativeRate([], 500, "2026-01-01")).toEqual([{ day: 0, rate: 0 }]);
  });
});
