// Tests for grouping rows into weeks of age
import { describe, expect, it } from "vitest";
import { groupByWeek } from "@/utils/metrics/series/group-by-week";

describe("groupByWeek", () => {
  it("day 0 falls in week 1, day 7 starts week 2", () => {
    const rows = [
      { date: "2026-09-02", deaths: 1 }, // day 0, week 1
      { date: "2026-09-08", deaths: 2 }, // day 6, week 1
      { date: "2026-09-09", deaths: 3 }, // day 7, week 2
    ];
    const weeks = groupByWeek(rows, "2026-09-02", (r) => r.deaths);
    expect(weeks).toEqual([
      { week: 1, value: 3 },
      { week: 2, value: 3 },
    ]);
  });

  it("zero-fills a week with no rows, up to the last week present", () => {
    const rows = [
      { date: "2026-09-02", deaths: 2 }, // week 1
      { date: "2026-09-23", deaths: 5 }, // day 21, week 4
    ];
    const weeks = groupByWeek(rows, "2026-09-02", (r) => r.deaths);
    expect(weeks).toEqual([
      { week: 1, value: 2 },
      { week: 2, value: 0 },
      { week: 3, value: 0 },
      { week: 4, value: 5 },
    ]);
  });

  it("ignores rows before the start date", () => {
    const rows = [
      { date: "2026-09-01", deaths: 9 }, // before the start
      { date: "2026-09-02", deaths: 1 },
    ];
    expect(groupByWeek(rows, "2026-09-02", (r) => r.deaths)).toEqual([{ week: 1, value: 1 }]);
  });

  it("no rows gives no weeks", () => {
    expect(groupByWeek([], "2026-09-02", () => 0)).toEqual([]);
  });
});
