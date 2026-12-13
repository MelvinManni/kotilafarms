// Sets as the API returns them; money fields are absent for recorders
import type { SetStatus } from "@/types/set-status";

export type SetMoney = { spend: number; revenue: number; profit: number; margin: number | null };

export type SetSummary = {
  id: string;
  number: number;
  name: string | null;
  pen: string | null;
  status: SetStatus;
  startDate: string;
  closedOn: string | null;
  intake: number;
  dayOfAge: number;
  deaths: number;
  mortalityRate: number;
  birdsSold: number;
  liveBirds: number;
  // Deaths this week and last week, the weekly average, and how many days each week has a log
  trend: { thisWeek: number; lastWeek: number; perWeekAverage: number; logsThisWeek: number; logsLastWeek: number };
  money?: SetMoney;
};

export type SetDetail = SetSummary & {
  dayOldSupplier: string | null;
  dayOldUnitCost?: number | null;
  spendByCategory?: { label: string; value: number }[];
  deathsByDay: { date: string; deaths: number }[];
  counts: { logs: number; weights: number; sales: number; expenses: number };
};

// The next new Set's number, and the lowest it may be moved to
export type NextSetNumber = { next: number; lowest: number };
