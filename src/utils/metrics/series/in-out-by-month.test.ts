// Tests for money in and out by month
import { describe, expect, it } from "vitest";
import { inOutByMonth } from "@/utils/metrics/series/in-out-by-month";

describe("inOutByMonth", () => {
  it("Set 3: spend in Jul and Sep, sales in Sep, nothing in Aug", () => {
    const moneyIn = [{ date: "2026-09-10", amount: 3_547_650 }, { date: "2026-09-12", amount: 15_900 }];
    const moneyOut = [{ date: "2026-07-20", amount: 445_000 }, { date: "2026-09-01", amount: 2_549_800 }];
    expect(inOutByMonth(moneyIn, moneyOut, { months: 3, today: "2026-09-26" })).toEqual([
      { month: "2026-07", label: "Jul 2026", in: 0, out: 445_000 },
      { month: "2026-08", label: "Aug 2026", in: 0, out: 0 },
      { month: "2026-09", label: "Sep 2026", in: 3_563_550, out: 2_549_800 },
    ]);
  });

  it("leaves out lines older than the window", () => {
    const months = inOutByMonth([{ date: "2026-01-05", amount: 10 }], [], { months: 2, today: "2026-09-26" });
    expect(months.map((m) => m.in)).toEqual([0, 0]);
  });
});
