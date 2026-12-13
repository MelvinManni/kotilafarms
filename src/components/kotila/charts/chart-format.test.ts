// Tests for chart value and tick labels
import { describe, expect, it } from "vitest";
import { formatLabel, formatTick, formatValue, shortNaira } from "@/components/kotila/charts/chart-format";

describe("formatValue", () => {
  it("unknown is a dash, never 0", () => {
    expect(formatValue(null, "plain")).toBe("—");
    expect(formatValue(undefined, "naira")).toBe("—");
  });

  it("keeps every naira and whole counts", () => {
    expect(formatValue(568750, "naira")).toBe("₦568,750");
    expect(formatValue(1284, "plain")).toBe("1,284");
    expect(formatValue(0, "plain")).toBe("0");
  });

  it("shows a ratio as a percent and a fraction with two places", () => {
    expect(formatValue(0.07, "percent")).toBe("7.0%");
    expect(formatValue(1.74, "plain")).toBe("1.74");
  });
});

describe("shortNaira", () => {
  it("shortens thousands and millions", () => {
    expect(shortNaira(2_500_000)).toBe("₦2.5M");
    expect(shortNaira(1_250_000)).toBe("₦1.25M");
    expect(shortNaira(750_000)).toBe("₦750K");
    expect(shortNaira(900)).toBe("₦900");
    expect(shortNaira(0)).toBe("₦0");
  });

  it("money out keeps its minus sign", () => {
    expect(shortNaira(-1_500_000)).toBe("−₦1.5M");
  });
});

describe("formatTick", () => {
  it("percent ticks show only the places the step needs", () => {
    expect(formatTick(0.04, "percent", 0.02)).toBe("4%");
    expect(formatTick(0.025, "percent", 0.025)).toBe("2.5%");
  });

  it("plain ticks are whole numbers unless the step is a fraction", () => {
    expect(formatTick(1500, "plain", 500)).toBe("1,500");
    expect(formatTick(1.5, "plain", 0.5)).toBe("1.5");
  });
});

describe("formatLabel", () => {
  it("shortens big naira over a bar and keeps small amounts whole", () => {
    expect(formatLabel(3_563_550, "naira")).toBe("₦3.6M");
    expect(formatLabel(568_750, "naira")).toBe("₦569K");
    expect(formatLabel(6440, "naira")).toBe("₦6,440");
    expect(formatLabel(-1189, "naira")).toBe("−₦1,189");
  });

  it("unknown is still a dash", () => {
    expect(formatLabel(null, "naira")).toBe("—");
    expect(formatLabel(null, "plain")).toBe("—");
  });
});
