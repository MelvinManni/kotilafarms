// Emails owners once per missed loan repayment, from 9am the day after it was due; each repayment is claimed in reminder_runs
import "server-only";
import { inArray } from "drizzle-orm";
import type { Executor } from "@/db";
import { reminderRuns } from "@/db/schema";
import { env } from "@/lib/env";
import { missedLoanPaymentMail, type MissedRepayment } from "@/server/mail/missed-loan-payment";
import { sendMail } from "@/server/mail/send-mail";
import { farmLoanRows } from "@/server/services/farm-loans/list";
import { ownerEmails } from "@/server/services/reminders/owner-emails";
import { hourInZone } from "@/utils/dates/hour-in-zone";
import { todayInZone } from "@/utils/dates/today-in-zone";

export const MISSED_LOAN_HOUR = 9;

export type MissedLoanOutcome = "too_early" | "none" | "sent" | "failed";

export async function runMissedLoanReminder(db: Executor, now = new Date()): Promise<MissedLoanOutcome> {
  const { FARM_TIMEZONE, NEXTAUTH_URL } = env();
  if (hourInZone(FARM_TIMEZONE, now) < MISSED_LOAN_HOUR) return "too_early";
  const today = todayInZone(FARM_TIMEZONE, now);
  const loans = await farmLoanRows(db, today);
  // Repayments due before a loan was entered aren't news to whoever entered it
  const missed = loans.flatMap((l) =>
    l.position.installments
      .filter((i) => i.status === "missed" && i.dueOn >= l.enteredOn)
      .map((i) => ({ kind: `loan_missed:${l.id}:${i.no}`, day: i.dueOn, mail: { lender: l.lender, no: i.no, of: l.installments, dueOn: i.dueOn, owed: i.owed, left: l.position.left } satisfies MissedRepayment })),
  );
  if (!missed.length) return "none";
  // The insert is the claim: a repayment already emailed (or being emailed by another server) is skipped
  const claimed = await db.insert(reminderRuns).values(missed.map(({ kind, day }) => ({ kind, day }))).onConflictDoNothing().returning({ id: reminderRuns.id, kind: reminderRuns.kind });
  if (!claimed.length) return "none";
  const kinds = new Set(claimed.map((c) => c.kind));
  const to = await ownerEmails(db);
  const ids = claimed.map((c) => c.id);
  const mail = await sendMail(missedLoanPaymentMail(to, missed.filter((m) => kinds.has(m.kind)).map((m) => m.mail), NEXTAUTH_URL));
  if (!mail.sent) {
    // Let the next check try again
    await db.delete(reminderRuns).where(inArray(reminderRuns.id, ids));
    return "failed";
  }
  await db.update(reminderRuns).set({ sentAt: new Date(), recipients: to }).where(inArray(reminderRuns.id, ids));
  return "sent";
}
