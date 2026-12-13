// Rows grouped into calendar months, the last `months` months up to today, zero-filled
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type MonthTotal = { month: string; label: string; value: number };

// The calendar month (YYYY-MM) a farm day falls in
export function monthKey(date: string): string {
  return date.slice(0, 7);
}

// "Jul 2026" for a YYYY-MM month key, parsed by hand so it never drifts across a time zone
function monthLabel(month: string): string {
  const [year, m] = month.split("-").map(Number) as [number, number];
  return `${SHORT_MONTHS[m - 1]} ${year}`;
}

export function groupByMonth<T extends { date: string }>(
  rows: T[],
  options: { months: number; today: string; value: (row: T) => number },
): MonthTotal[] {
  const { months, today, value } = options;
  const totals = new Map<string, number>();
  for (const row of rows) {
    const key = monthKey(row.date);
    totals.set(key, (totals.get(key) ?? 0) + value(row));
  }
  const keys: string[] = [];
  let [year, m] = monthKey(today).split("-").map(Number) as [number, number];
  for (let i = 0; i < months; i++) {
    keys.unshift(`${year}-${String(m).padStart(2, "0")}`);
    m -= 1;
    if (m === 0) {
      m = 12;
      year -= 1;
    }
  }
  return keys.map((month) => ({ month, label: monthLabel(month), value: totals.get(month) ?? 0 }));
}
