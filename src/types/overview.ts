// Reports Overview: how the farm is doing right now (no money fields for recorders)
import type { SetReportPayload } from "@/types/report";
import type { SetStatus } from "@/types/set-status";
import type { SetSummary } from "@/types/sets";
import type { PricePoint } from "@/utils/metrics/price-trend";

export type OverviewSetRow = {
  id: string;
  number: number;
  status: SetStatus;
  closedOn: string | null;
  dayOfAge: number;
  liveBirds: number;
  mortalityRate: number;
  // Deaths this week and last week, and how many days each week has a log
  trend: SetSummary["trend"];
  spend?: number;
  revenue?: number;
  profit?: number;
  // Profit ÷ revenue; null while there is no revenue
  margin?: number | null;
};

export type OverviewDeathsByWeek = { setNumber: number; points: { week: number; value: number }[] };

export type OverviewMonth = { month: string; label: string; in: number; out: number };

// dayOfAge marks today on the chart
export type OverviewGrowth = NonNullable<SetReportPayload["growth"]> & { setNumber: number; dayOfAge: number };

export type OverviewFeedPrice = { feedName: string; points: PricePoint[] };

export type OverviewPayload = {
  summary: string;
  sets: OverviewSetRow[];
  deathsByWeek: OverviewDeathsByWeek[];
  // Last six months; null for roles that don't see money
  moneyByMonth: OverviewMonth[] | null;
  growth: OverviewGrowth | null;
  // Null for roles that don't see money, or when no feed was bought
  feedPrice: OverviewFeedPrice | null;
};
