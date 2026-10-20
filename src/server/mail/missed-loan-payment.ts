// Email to owners when the farm misses a loan repayment: which loan, which repayment, how much is owed, and a link to record it
import "server-only";
import { button, escapeHtml, frame } from "@/server/mail/layout";
import type { Mail } from "@/server/mail/send-mail";
import { shortDate } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";

export type MissedRepayment = { lender: string; no: number; of: number; dueOn: string; owed: number; left: number };

const line = (m: MissedRepayment) => `${m.lender}: repayment ${m.no} of ${m.of}, due ${shortDate(m.dueOn)}. ${naira(m.owed)} not paid. ${naira(m.left)} left on the loan.`;

export function missedLoanPaymentMail(to: string[], missed: MissedRepayment[], appUrl: string): Mail {
  const subject = missed.length === 1 ? `Missed loan repayment to ${missed[0]!.lender}` : `${missed.length} loan repayments missed`;
  const link = new URL("/finance/loans", appUrl).toString();
  const rows = missed.map((m) => `<p style="margin:0 0 12px">${escapeHtml(line(m))}</p>`).join("");
  const after = "If it was paid, record the payment in the app so the schedule is right.";
  const html = frame(subject, `<p style="margin:0 0 16px">The farm has missed a loan repayment:</p>${rows}<p style="margin:0 0 16px">${button("Open farm loans", link)}</p><p style="margin:0;color:#5b645f">${escapeHtml(after)}</p>`);
  const text = ["The farm has missed a loan repayment:", "", ...missed.map(line), "", `Open farm loans: ${link}`, "", after].join("\n");
  return { to, subject, html, text };
}
