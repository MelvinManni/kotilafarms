// Partner capital and loans page data
import type { ActivityItem } from "@/types/activity";
import type { LoanInterest } from "@/utils/metrics/loans";

// removedOn: the farm day they left the register (their shares no longer count)
export type ShareholderRow = { id: string; version: number; name: string; shares: number; ownership: number; contributed: number; withdrawn: number; net: number; removedOn: string | null };

export type LoanRow = { id: string; lender: { id: string; name: string }; amount: number; advancedOn: string; repaidOn: string | null; rate: number; whtRate: number; interest: LoanInterest; version: number };

export type CapitalPayload = {
  shareholders: ShareholderRow[];
  removed: ShareholderRow[];
  totals: { shares: number; contributed: number; withdrawn: number; net: number };
  loans: LoanRow[];
  capacity: { outstanding: number; equity: number; capPct: number; cap: number; headroom: number; ratio: number | null; overCap: boolean };
};

// One naira movement: + put in, − taken out
export type CapitalEntryRow = { id: string; date: string; amount: number; note: string | null; recordedBy: string };

// /finance/capital/[id]: one shareholder; `capital` feeds the record sheets opened from the page
export type ShareholderDetail = {
  shareholder: ShareholderRow;
  addedOn: string;
  entries: CapitalEntryRow[];
  loans: LoanRow[];
  loansOutstanding: number;
  activity: ActivityItem[];
  capital: CapitalPayload;
};
