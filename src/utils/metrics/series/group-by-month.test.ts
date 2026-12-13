// Tests for grouping rows into calendar months
import { describe, expect, it } from "vitest";
import { groupByMonth, monthKey } from "@/utils/metrics/series/group-by-month";

describe("monthKey", () => {
  it("reads the YYYY-MM from a farm day", () => expect(monthKey("2026-07-15")).toBe("2026-07"));
});

describe("groupByMonth", () => {
  it("labels in en-GB short month + year, oldest first", () => {
    const rows = [
      { date: "2026-05-10", amount: 100 },
      { date: "2026-07-01", amount: 50 },
      { date: "2026-07-20", amount: 25 },
    ];
    const months = groupByMonth(rows, { months: 3, today: "2026-07-31", value: (r) => r.amount });
    expect(months).toEqual([
      { month: "2026-05", label: "May 2026", value: 100 },
      { month: "2026-06", label: "Jun 2026", value: 0 },
      { month: "2026-07", label: "Jul 2026", value: 75 },
    ]);
  });

  it("goes back across a year boundary", () => {
    const months = groupByMonth([] as { date: string }[], { months: 3, today: "2026-02-10", value: () => 0 });
    expect(months.map((m) => m.month)).toEqual(["2025-12", "2026-01", "2026-02"]);
    expect(months.map((m) => m.label)).toEqual(["Dec 2025", "Jan 2026", "Feb 2026"]);
  });

  it("zero months gives no rows", () => {
    expect(groupByMonth([] as { date: string }[], { months: 0, today: "2026-07-31", value: () => 0 })).toEqual([]);
  });
});
