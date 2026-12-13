// Net money over the months shown: everything in minus everything out
import type { OverviewMonth } from "@/types/overview";

export function netOverMonths(months: OverviewMonth[]): number {
  return months.reduce((net, m) => net + m.in - m.out, 0);
}
