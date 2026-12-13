// Set report: the full picture for one Set or several together
import type { PnlPayload } from "@/types/finance";

export type SetReportPayload = PnlPayload & {
  prepared: string;
  period: { from: string; to: string | null };
  deaths: number;
  liveBirds: number;
  saleWeight: { averageGrams: number; day: number } | null;
  performance: { feedKg: number; feedSpend: number; liveKg: number | null; fcr: number | null; feedCostPerKg: number | null };
  // One Set only: its samples against the standard
  growth: { samples: { day: number; grams: number }[]; standard: { day: number; grams: number }[] } | null;
  // One Set only: deaths in each week of age
  deathsByWeek: { week: number; value: number }[] | null;
  // Spend in each month of the period (at most the last 12), counted the way the category list counts it
  spendByMonth: { label: string; value: number }[];
  // The period ran past 12 months, so spendByMonth holds only the last 12
  spendCapped: boolean;
  largestExpenses: { rows: { date: string; description: string; category: string; amount: number }[]; of: number };
  unpaid: { count: number; total: number };
};
