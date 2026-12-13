// Tests for bar chart geometry
import { describe, expect, it } from "vitest";
import { barLayout } from "@/components/kotila/charts/bar-chart-layout";

const weeks = ["Week 1", "Week 2", "Week 3"];

describe("barLayout", () => {
  it("is empty with no categories, or only unknown values", () => {
    expect(barLayout([], [{ id: "a", label: "Set 5", values: [] }], 200, false).empty).toBe(true);
    expect(barLayout(weeks, [{ id: "a", label: "Set 5", values: [null, null, null] }], 200, false).empty).toBe(true);
    expect(barLayout(weeks, [{ id: "a", label: "Set 5", values: [null, 0, 3] }], 200, false).empty).toBe(false);
  });

  it("only zeros are real figures: a zero baseline and no bars", () => {
    const layout = barLayout(weeks, [{ id: "a", label: "Set 5", values: [0, null, 0] }], 200, false);
    expect(layout.empty).toBe(false);
    expect(layout.ticks).toEqual([0]);
    expect(layout.zero).toBe(layout.bottom);
    expect(layout.bars.every((b) => b.height === 0)).toBe(true);
  });

  it("an unknown value draws no bar but keeps its slot", () => {
    const layout = barLayout(weeks, [{ id: "a", label: "Set 5", values: [12, null, 4] }], 200, false);
    expect(layout.bars).toHaveLength(3);
    expect(layout.bars[1]).toMatchObject({ value: null, height: 0 });
    expect(layout.bars[0]!.height).toBeGreaterThan(layout.bars[2]!.height);
  });

  it("a small value still shows", () => {
    const layout = barLayout(weeks, [{ id: "a", label: "Set 5", values: [10000, 1, 0] }], 200, false);
    expect(layout.bars[1]!.height).toBeGreaterThanOrEqual(2);
    expect(layout.bars[2]!.height).toBe(0);
  });

  it("orders bars category by category and groups series side by side", () => {
    const layout = barLayout(weeks, [
      { id: "a", label: "Set 3", values: [1, 2, 3] },
      { id: "b", label: "Set 4", values: [4, 5, 6] },
    ], 200, false);
    expect(layout.bars.map((b) => [b.category, b.series])).toEqual([[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]]);
    expect(layout.bars[1]!.x).toBeGreaterThan(layout.bars[0]!.x + layout.bars[0]!.width);
    expect(layout.bars.map((b) => b.index)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("bars sit on the zero line, below it when negative", () => {
    const layout = barLayout(["Set 3", "Set 4"], [{ id: "m", label: "Margin", values: [800, -300] }], 200, false);
    const [up, down] = layout.bars;
    expect(up!.top + up!.height).toBeCloseTo(layout.zero);
    expect(down!.top).toBeCloseTo(layout.zero);
    expect(layout.ticks[0]!).toBeLessThan(0);
  });

  it("hides every other category label on small charts past 4, always past 8", () => {
    const five = barLayout(["a", "b", "c", "d", "e"], [{ id: "s", label: "S", values: [1, 1, 1, 1, 1] }], 200, false);
    expect(five.labels.map((l) => l.hide)).toEqual(["never", "narrow", "never", "narrow", "never"]);
    const nine = barLayout(Array.from({ length: 9 }, (_, i) => `${i}`), [{ id: "s", label: "S", values: Array(9).fill(1) }], 200, false);
    expect(nine.labels[1]!.hide).toBe("always");
    expect(nine.labels[2]!.hide).toBe("never");
  });

  it("value labels fit on a few wide bars, not on many thin ones", () => {
    const three = [{ id: "a", label: "Cost", values: [1, 2, 3] }, { id: "b", label: "Revenue", values: [1, 2, 3] }, { id: "c", label: "Margin", values: [1, 2, 3] }];
    expect(barLayout(["Set 3", "Set 4", "Set 5"], three, 260, true).labelsFit).toBe(true);
    const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const two = [{ id: "in", label: "In", values: [1, 2, 3, 4, 5, 6] }, { id: "out", label: "Out", values: [1, 2, 3, 4, 5, 6] }];
    expect(barLayout(months, two, 260, true).labelsFit).toBe(false);
  });

  it("leaves room above the bars for value labels", () => {
    expect(barLayout(weeks, [{ id: "a", label: "S", values: [1, 2, 3] }], 200, true).top).toBeGreaterThan(
      barLayout(weeks, [{ id: "a", label: "S", values: [1, 2, 3] }], 200, false).top,
    );
  });
});
