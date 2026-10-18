// Farm days survive the round trip through the calendar
import { describe, expect, it } from "vitest";
import { fromLocalDate, toLocalDate } from "@/utils/dates/local-date";

describe("local date", () => {
  it("round-trips a farm day", () => {
    for (const day of ["2026-01-01", "2026-09-26", "2026-12-31", "2028-02-29"]) expect(fromLocalDate(toLocalDate(day))).toBe(day);
  });
});
