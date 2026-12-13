// Tests for line chart geometry, end labels and arrow-key moves
import { describe, expect, it } from "vitest";
import { lineLayout, spreadLabels } from "@/components/kotila/charts/line-chart-layout";
import { stepPoint } from "@/components/kotila/charts/line-chart-keys";

const set = (id: string, ys: number[]) => ({ id, label: id, points: ys.map((y, x) => ({ x, y })) });

describe("lineLayout", () => {
  it("is empty when no series has points", () => {
    expect(lineLayout([], 260).empty).toBe(true);
    expect(lineLayout([{ id: "a", label: "Set 5", points: [] }], 260).empty).toBe(true);
  });

  it("numbers points across series and places them inside the plot", () => {
    const layout = lineLayout([set("Set 3", [0, 0.01, 0.02]), set("Set 4", [0, 0.03])], 260);
    expect(layout.lines.flat().map((p) => p.index)).toEqual([0, 1, 2, 3, 4]);
    for (const p of layout.lines.flat()) {
      expect(p.px).toBeGreaterThanOrEqual(layout.left);
      expect(p.px).toBeLessThanOrEqual(layout.right);
      expect(p.py).toBeGreaterThanOrEqual(layout.top);
      expect(p.py).toBeLessThanOrEqual(layout.bottom);
    }
  });

  it("maxX and maxY widen the axes but never cut data off", () => {
    const layout = lineLayout([set("Set 3", [0, 5, 9])], 260, 42, 4);
    expect(layout.xTicks.at(-1)).toBe(40);
    expect(layout.yTicks.at(-1)!).toBeGreaterThanOrEqual(9);
  });

  it("a new Set with one log and no deaths: whole-day ticks and a zero baseline", () => {
    const layout = lineLayout([set("Set 3", [0]), set("Set 4", [0])], 260);
    expect(layout.xTicks).toEqual([0, 1]);
    expect(layout.yTicks).toEqual([0]);
    expect(layout.lines[0]![0]!.py).toBe(layout.bottom);
  });
});

describe("spreadLabels", () => {
  it("pushes labels that would overlap apart, keeping their order", () => {
    const out = spreadLabels([{ series: 0, text: "a", x: 600, y: 100 }, { series: 1, text: "b", x: 600, y: 104 }], 16, 226, 28);
    expect(out[1]!.y - out[0]!.y).toBeGreaterThanOrEqual(28);
    expect(out[0]!.series).toBe(0);
  });

  it("leaves labels far apart on x alone", () => {
    const out = spreadLabels([{ series: 0, text: "a", x: 200, y: 100 }, { series: 1, text: "b", x: 600, y: 104 }], 16, 226, 28);
    expect(out.map((l) => l.y)).toEqual([100, 104]);
  });

  it("moves a stack back up when it runs off the bottom", () => {
    const out = spreadLabels([{ series: 0, text: "a", x: 600, y: 220 }, { series: 1, text: "b", x: 600, y: 222 }], 16, 226, 28);
    expect(out[1]!.y).toBeLessThanOrEqual(226);
    expect(out[1]!.y - out[0]!.y).toBeGreaterThanOrEqual(28);
  });
});

describe("stepPoint", () => {
  const { lines } = lineLayout([set("Set 3", [0, 1, 2, 3]), set("Set 4", [0, 1])], 260);
  const at = (s: number, p: number) => lines[s]![p]!;

  it("moves along a line and stops at its ends", () => {
    expect(stepPoint(lines, at(0, 1), "ArrowRight")).toBe(at(0, 2));
    expect(stepPoint(lines, at(0, 0), "ArrowLeft")).toBeNull();
    expect(stepPoint(lines, at(0, 1), "End")).toBe(at(0, 3));
    expect(stepPoint(lines, at(0, 2), "Home")).toBe(at(0, 0));
  });

  it("moves to the nearest point on the next or previous line", () => {
    expect(stepPoint(lines, at(0, 3), "ArrowDown")).toBe(at(1, 1));
    expect(stepPoint(lines, at(1, 0), "ArrowUp")).toBe(at(0, 0));
    expect(stepPoint(lines, at(1, 0), "ArrowDown")).toBeNull();
  });

  it("ignores other keys", () => {
    expect(stepPoint(lines, at(0, 0), "Enter")).toBeNull();
  });
});
