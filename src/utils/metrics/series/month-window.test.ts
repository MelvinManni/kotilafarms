// Tests for the months a report's monthly chart covers
import { describe, expect, it } from "vitest";
import { monthWindow } from "@/utils/metrics/series/month-window";

describe("monthWindow", () => {
  it("Set 3: 20 Jul to 14 Sep covers Jul, Aug and Sep", () => {
    expect(monthWindow("2026-07-20", "2026-09-14", ["2026-07-20", "2026-09-01"])).toEqual({ months: 3, today: "2026-09-14", capped: false });
  });

  it("widens to sawdust bought before the day-olds and a bill paid after closing", () => {
    expect(monthWindow("2026-07-02", "2026-08-10", ["2026-06-28", "2026-09-03"])).toEqual({ months: 4, today: "2026-09-03", capped: false });
  });

  it("one month when the whole period sits in it", () => {
    expect(monthWindow("2026-09-02", "2026-09-26", [])).toEqual({ months: 1, today: "2026-09-26", capped: false });
  });

  it("keeps the last 12 months of a longer period, across a year boundary", () => {
    expect(monthWindow("2025-01-10", "2026-09-26", [])).toEqual({ months: 12, today: "2026-09-26", capped: true });
    expect(monthWindow("2025-11-10", "2026-02-01", [])).toEqual({ months: 4, today: "2026-02-01", capped: false });
  });

  it("exactly 12 months is not capped", () => {
    expect(monthWindow("2025-10-01", "2026-09-26", [])).toEqual({ months: 12, today: "2026-09-26", capped: false });
  });
});
