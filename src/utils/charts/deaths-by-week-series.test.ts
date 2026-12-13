// Deaths by week shaped for the bar chart
import { describe, expect, it } from "vitest";
import { deathsByWeekSeries } from "@/utils/charts/deaths-by-week-series";

describe("deathsByWeekSeries", () => {
  it("labels weeks for the longest Set and leaves later weeks empty for shorter ones", () => {
    const data = deathsByWeekSeries([
      { setNumber: 6, points: [{ week: 1, value: 11 }, { week: 2, value: 4 }] },
      { setNumber: 5, points: [{ week: 1, value: 14 }, { week: 2, value: 0 }, { week: 3, value: 3 }] },
    ]);
    expect(data.categories).toEqual(["Wk 1", "Wk 2", "Wk 3"]);
    expect(data.series).toEqual([
      { id: "set-6", label: "Set 6", values: [11, 4, null] },
      { id: "set-5", label: "Set 5", values: [14, 0, 3] },
    ]);
  });

  it("has no weeks when nothing is logged", () => {
    expect(deathsByWeekSeries([{ setNumber: 7, points: [] }])).toEqual({ categories: [], series: [{ id: "set-7", label: "Set 7", values: [] }] });
    expect(deathsByWeekSeries([])).toEqual({ categories: [], series: [] });
  });
});
