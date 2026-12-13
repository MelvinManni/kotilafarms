// Tests for the Overview's opening sentence, one per rule
import { describe, expect, it } from "vitest";
import type { OverviewSetRow } from "@/types/overview";
import { overviewSummary } from "@/utils/metrics/overview-summary";

const TODAY = "2026-12-13";
const money = { money: true, today: TODAY };
const noMoney = { money: false, today: TODAY };

const row = (over: Partial<OverviewSetRow>): OverviewSetRow => ({
  id: crypto.randomUUID(),
  number: 1,
  status: "growing",
  closedOn: null,
  dayOfAge: 21,
  liveBirds: 480,
  mortalityRate: 0.031,
  trend: { thisWeek: 2, lastWeek: 3, perWeekAverage: 4, logsThisWeek: 7, logsLastWeek: 7 },
  ...over,
});

const set5 = row({ number: 5, status: "closed", closedOn: "2026-11-02", mortalityRate: 0.07, profit: 568_750 });

describe("overviewSummary", () => {
  it("invites starting a Set when there are none", () => {
    expect(overviewSummary({ sets: [] }, money)).toBe("No Sets yet. Start one to see the farm here.");
  });

  it("names the newest running Set against the last closed Set's mortality", () => {
    const sets = [row({ number: 6 }), row({ number: 4, dayOfAge: 40, mortalityRate: 0.09 }), set5];
    expect(overviewSummary({ sets }, money)).toBe("2 Sets running. Set 6 is on day 21 with 3.1% mortality, under the 7.0% of the last closed Set.");
  });

  it("says over when mortality is higher than the last closed Set's", () => {
    expect(overviewSummary({ sets: [row({ number: 6, mortalityRate: 0.082 }), set5] }, money)).toBe("1 Set running. Set 6 is on day 21 with 8.2% mortality, over the 7.0% of the last closed Set.");
  });

  it("says level with when both read the same", () => {
    expect(overviewSummary({ sets: [row({ number: 6, mortalityRate: 0.0701 }), set5] }, noMoney)).toBe("1 Set running. Set 6 is on day 21 with 7.0% mortality, level with the 7.0% of the last closed Set.");
  });

  it("compares with the Set that closed last, not the highest number", () => {
    const older = row({ number: 7, status: "closed", closedOn: "2026-10-01", mortalityRate: 0.02 });
    expect(overviewSummary({ sets: [row({ number: 8 }), older, set5] }, money)).toContain("under the 7.0% of the last closed Set");
  });

  it("leaves the comparison out when no Set has closed yet", () => {
    expect(overviewSummary({ sets: [row({ number: 1 })] }, money)).toBe("1 Set running. Set 1 is on day 21 with 3.1% mortality.");
  });

  it("says no deaths so far instead of 0.0%", () => {
    expect(overviewSummary({ sets: [row({ number: 6, dayOfAge: 3, mortalityRate: 0 }), set5] }, money)).toBe("1 Set running. Set 6 is on day 3 with no deaths so far.");
  });

  it("gives the last closed Set's profit when nothing is running", () => {
    expect(overviewSummary({ sets: [set5] }, money)).toBe("No Sets running. Set 5 closed on 2 Nov with a ₦568,750 profit.");
  });

  it("gives a loss as a loss", () => {
    expect(overviewSummary({ sets: [{ ...set5, profit: -120_000 }] }, money)).toBe("No Sets running. Set 5 closed on 2 Nov with a ₦120,000 loss.");
  });

  it("says broke even at no profit", () => {
    expect(overviewSummary({ sets: [{ ...set5, profit: 0 }] }, money)).toBe("No Sets running. Set 5 closed on 2 Nov and broke even.");
  });

  it("gives mortality instead of money to roles without money", () => {
    const { profit: _p, ...plain } = set5;
    expect(overviewSummary({ sets: [plain] }, noMoney)).toBe("No Sets running. Set 5 closed on 2 Nov with 7.0% mortality.");
  });

  it("adds the year when the Set closed in another year", () => {
    expect(overviewSummary({ sets: [{ ...set5, closedOn: "2025-11-02" }] }, money)).toBe("No Sets running. Set 5 closed on 2 Nov 2025 with a ₦568,750 profit.");
  });
});
