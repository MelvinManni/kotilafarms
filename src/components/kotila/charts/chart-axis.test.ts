// Tests for the chart scale helpers
import { describe, expect, it } from "vitest";
import { axisTicks, bandScale, linearScale, xTicks } from "@/components/kotila/charts/chart-axis";

describe("linearScale", () => {
  it("maps 0..max onto the range", () => {
    const x = linearScale(100, 0, 500);
    expect(x(0)).toBe(0);
    expect(x(50)).toBe(250);
    expect(x(100)).toBe(500);
  });

  it("runs backwards for a y axis (0 at the bottom)", () => {
    const y = linearScale(40, 180, 20);
    expect(y(0)).toBe(180);
    expect(y(40)).toBe(20);
    expect(y(10)).toBe(140);
  });

  it("takes a domain below zero", () => {
    const y = linearScale(100, 200, 0, -100);
    expect(y(-100)).toBe(200);
    expect(y(0)).toBe(100);
    expect(y(100)).toBe(0);
  });

  it("a zero domain never divides by zero", () => {
    const x = linearScale(0, 10, 110);
    expect(x(0)).toBe(10);
    expect(Number.isFinite(x(1))).toBe(true);
  });
});

describe("bandScale", () => {
  it("splits the range into equal slots", () => {
    const band = bandScale(4, 0, 400, 0);
    expect(band.step).toBe(100);
    expect(band.width).toBe(100);
    expect([0, 1, 2, 3].map(band.at)).toEqual([0, 100, 200, 300]);
  });

  it("padding leaves half the gap on each side of a band", () => {
    const band = bandScale(2, 100, 300, 0.2);
    expect(band.step).toBe(100);
    expect(band.width).toBe(80);
    expect(band.at(0)).toBe(110);
    expect(band.at(1)).toBe(210);
  });

  it("no categories gives an empty band", () => {
    const band = bandScale(0, 0, 400, 0.2);
    expect(band.width).toBe(0);
    expect(band.at(0)).toBe(0);
  });
});

describe("axisTicks", () => {
  it("is niceTicks when nothing is below zero", () => {
    expect(axisTicks(0, 18)).toEqual([0, 5, 10, 15, 20]);
  });

  it("reaches below zero in the same round step and keeps 0", () => {
    const ticks = axisTicks(-1200, 6000);
    expect(ticks).toContain(0);
    expect(ticks[0]!).toBeLessThanOrEqual(-1200);
    expect(ticks.at(-1)!).toBeGreaterThanOrEqual(6000);
    const steps = new Set(ticks.slice(1).map((t, i) => t - ticks[i]!));
    expect(steps.size).toBe(1);
  });

  it("an all-negative set still ends at 0", () => {
    expect(axisTicks(-30, -5)).toEqual([-30, -20, -10, 0]);
  });
});

describe("xTicks", () => {
  it("stops at the last value", () => {
    expect(xTicks(42)).toEqual([0, 10, 20, 30, 40]);
    expect(xTicks(6)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("an empty axis has one tick", () => {
    expect(xTicks(0)).toEqual([0]);
  });

  it("steps in whole units on a short axis", () => {
    expect(xTicks(1)).toEqual([0, 1]);
    expect(xTicks(3)).toEqual([0, 1, 2, 3]);
  });
});
