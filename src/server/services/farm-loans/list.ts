// Farm loans with their schedule, payments and where each stands today
import "server-only";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import type { Executor } from "@/db";
import { farmLoanPayments, farmLoans, users } from "@/db/schema";
import { env } from "@/lib/env";
import { queries } from "@/server/queries";
import type { FarmLoanRow, FarmLoansPayload } from "@/types/farm-loan";
import { addDays } from "@/utils/dates/add-days";
import { todayInZone } from "@/utils/dates/today-in-zone";
import { loanPosition } from "@/utils/metrics/loan-position";

export async function farmLoanRows(db: Executor, today: string): Promise<FarmLoanRow[]> {
  const [loans, payments] = await queries(db, [
    () => db.select().from(farmLoans).where(isNull(farmLoans.deletedAt)).orderBy(desc(farmLoans.receivedOn), desc(farmLoans.createdAt)),
    () =>
      db
        .select({ id: farmLoanPayments.id, loanId: farmLoanPayments.loanId, date: farmLoanPayments.date, amount: farmLoanPayments.amount, note: farmLoanPayments.note, recordedBy: users.name })
        .from(farmLoanPayments)
        .innerJoin(users, eq(users.id, farmLoanPayments.createdBy))
        .innerJoin(farmLoans, eq(farmLoans.id, farmLoanPayments.loanId))
        .where(and(isNull(farmLoanPayments.deletedAt), isNull(farmLoans.deletedAt)))
        .orderBy(asc(farmLoanPayments.date), asc(farmLoanPayments.createdAt)),
  ]);
  return loans.map((l) => {
    const mine = payments.filter((p) => p.loanId === l.id).map(({ loanId: _l, ...p }) => p);
    return {
      id: l.id, version: l.version, lender: l.lender, amount: l.amount, receivedOn: l.receivedOn, annualRate: l.annualRate, frequency: l.frequency,
      installment: l.installment, installments: l.installments, firstDueOn: l.firstDueOn, note: l.note, enteredOn: todayInZone(env().FARM_TIMEZONE, l.createdAt),
      position: loanPosition(l, mine, today),
      payments: mine.reverse(),
    };
  });
}

export async function farmLoansFor(db: Executor, today: string): Promise<FarmLoansPayload> {
  const loans = await farmLoanRows(db, today);
  const soon = addDays(today, 30);
  const sum = (f: (l: FarmLoanRow) => number) => loans.reduce((a, l) => a + f(l), 0);
  return {
    loans,
    totals: {
      borrowed: sum((l) => (l.position.paidOff ? 0 : l.amount)),
      left: sum((l) => l.position.left),
      missedAmount: sum((l) => l.position.missed.amount),
      missedCount: sum((l) => l.position.missed.count),
      dueIn30Days: sum((l) => l.position.installments.filter((i) => i.owed > 0 && i.status !== "missed" && i.dueOn <= soon).reduce((a, i) => a + i.owed, 0)),
    },
  };
}
