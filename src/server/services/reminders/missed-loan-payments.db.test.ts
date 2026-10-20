// Missed-loan email: from 9am the day after a repayment is due, once per repayment, never for repayments due before the loan was entered
import { beforeEach, describe, expect, it, vi } from "vitest";
import { farmLoanPayments, farmLoans, reminderRuns } from "@/db/schema";
import { sendMail } from "@/server/mail/send-mail";
import { runMissedLoanReminder } from "@/server/services/reminders/missed-loan-payments";
import { farmWithSet, made } from "@test/db/factories";
import { inRollback } from "@test/db/test-db";

vi.mock("@/server/mail/send-mail", () => ({ sendMail: vi.fn() }));
const mailed = vi.mocked(sendMail);

const LOAN = { lender: "LAPO Bank", amount: 300_000, receivedOn: "2026-06-01", annualRate: 0.24, frequency: "monthly" as const, installment: 110_000, installments: 3, firstDueOn: "2026-07-01" };
// Lagos is UTC+1: 08:00 UTC is 9am on the farm
const at = (day: string, hourUtc = 8) => new Date(`${day}T${String(hourUtc).padStart(2, "0")}:00:00Z`);

beforeEach(() => {
  mailed.mockReset();
  mailed.mockResolvedValue({ sent: true });
});

describe("missed loan repayment email", () => {
  it("waits for 9am the day after, emails once, then again for the next miss", async () => {
    await inRollback(async (tx) => {
      const { ownerId } = await farmWithSet(tx);
      const [loan] = await tx.insert(farmLoans).values({ ...made(ownerId), ...LOAN, createdAt: at("2026-06-01") }).returning();
      expect(await runMissedLoanReminder(tx, at("2026-07-01"))).toBe("none");
      expect(await runMissedLoanReminder(tx, at("2026-07-02", 7))).toBe("too_early");
      expect(await runMissedLoanReminder(tx, at("2026-07-02"))).toBe("sent");
      const mail = mailed.mock.calls[0]![0];
      expect(mail.subject).toBe("Missed loan repayment to LAPO Bank");
      expect(mail.text).toContain("repayment 1 of 3, due 1 Jul 2026. ₦110,000 not paid. ₦330,000 left on the loan.");
      expect(mail.text).toContain("/finance/loans");
      expect(await runMissedLoanReminder(tx, at("2026-07-03"))).toBe("none");
      // Paid late: no email for the second repayment once it's covered in time
      await tx.insert(farmLoanPayments).values({ ...made(ownerId), loanId: loan!.id, date: "2026-07-20", amount: 220_000 });
      expect(await runMissedLoanReminder(tx, at("2026-08-02"))).toBe("none");
      expect(await runMissedLoanReminder(tx, at("2026-09-02"))).toBe("sent");
      expect(mailed.mock.calls[1]![0].text).toContain("repayment 3 of 3");
      expect(mailed).toHaveBeenCalledTimes(2);
    });
  });

  it("stays quiet about repayments due before the loan was entered", async () => {
    await inRollback(async (tx) => {
      const { ownerId } = await farmWithSet(tx);
      await tx.insert(farmLoans).values({ ...made(ownerId), ...LOAN, createdAt: at("2026-08-15") });
      expect(await runMissedLoanReminder(tx, at("2026-08-16"))).toBe("none");
      expect(await runMissedLoanReminder(tx, at("2026-09-02"))).toBe("sent");
      expect(mailed.mock.calls[0]![0].text).toContain("repayment 3 of 3");
      expect(mailed.mock.calls[0]![0].text).not.toContain("repayment 1 of 3");
    });
  });

  it("releases the claim when the email fails, so the next check tries again", async () => {
    await inRollback(async (tx) => {
      const { ownerId } = await farmWithSet(tx);
      await tx.insert(farmLoans).values({ ...made(ownerId), ...LOAN, createdAt: at("2026-06-01") });
      mailed.mockResolvedValueOnce({ sent: false, reason: "Resend answered 500" });
      expect(await runMissedLoanReminder(tx, at("2026-07-02"))).toBe("failed");
      expect(await tx.select().from(reminderRuns)).toHaveLength(0);
      expect(await runMissedLoanReminder(tx, at("2026-07-02"))).toBe("sent");
    });
  });
});
