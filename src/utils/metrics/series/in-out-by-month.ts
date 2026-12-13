// Money in and money out side by side for the last `months` calendar months, zero-filled
import { groupByMonth } from "@/utils/metrics/series/group-by-month";

export type InOutMonth = { month: string; label: string; in: number; out: number };

type Dated = { date: string; amount: number };

export function inOutByMonth(moneyIn: Dated[], moneyOut: Dated[], options: { months: number; today: string }): InOutMonth[] {
  const value = (row: Dated) => row.amount;
  const outs = groupByMonth(moneyOut, { ...options, value });
  return groupByMonth(moneyIn, { ...options, value }).map((m, i) => ({ month: m.month, label: m.label, in: m.value, out: outs[i]!.value }));
}
