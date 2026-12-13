// Net over the Overview's months
import { describe, expect, it } from "vitest";
import { netOverMonths } from "@/utils/metrics/net-over-months";

describe("netOverMonths", () => {
  it("adds money in and takes away money out", () => {
    expect(netOverMonths([{ month: "2026-11", label: "Nov", in: 3563550, out: 1250000 }, { month: "2026-12", label: "Dec", in: 0, out: 640000 }])).toBe(1673550);
  });

  it("goes below zero when more went out", () => {
    expect(netOverMonths([{ month: "2026-12", label: "Dec", in: 100000, out: 250000 }])).toBe(-150000);
  });

  it("is zero with no months", () => {
    expect(netOverMonths([])).toBe(0);
  });
});
