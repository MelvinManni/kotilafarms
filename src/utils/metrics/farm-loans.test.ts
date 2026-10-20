// Farm loan maths: due days, the even repayment, and how payments settle repayments
import { describe, expect, it } from "vitest";
import { addMonths } from "@/utils/dates/add-months";
import { loanPosition } from "@/utils/metrics/loan-position";
import { dueDates, evenRepayment } from "@/utils/metrics/loan-terms";

const terms = { amount: 1_000_000, frequency: "monthly" as const, installment: 100_000, installments: 12, firstDueOn: "2026-01-31" };

describe("due days", () => {
  it("keeps the day of the month and clamps short months", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-11-15", 3)).toBe("2027-02-15");
    expect(dueDates("2026-01-31", "monthly", 3)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31"]);
    expect(dueDates("2026-01-01", "quarterly", 2)).toEqual(["2026-01-01", "2026-04-01"]);
    expect(dueDates("2026-01-01", "weekly", 2)).toEqual(["2026-01-01", "2026-01-08"]);
  });
});

describe("even repayment", () => {
  it("clears ₦1,000,000 at 24% a year over 12 months with ₦94,560 a month", () => {
    expect(evenRepayment(1_000_000, 0.24, "monthly", 12)).toBe(94_560);
  });
  it("splits evenly with no interest", () => {
    expect(evenRepayment(1_000_000, 0, "monthly", 3)).toBe(333_334);
  });
});

describe("loan position", () => {
  it("fills repayments oldest first and names the missed one", () => {
    const p = loanPosition(terms, [{ date: "2026-01-30", amount: 100_000 }, { date: "2026-03-05", amount: 60_000 }], "2026-03-10");
    expect(p.installments.slice(0, 3).map((i) => [i.status, i.owed])).toEqual([["paid", 0], ["missed", 40_000], ["upcoming", 100_000]]);
    expect(p.missed).toEqual({ count: 1, amount: 40_000, oldest: "2026-02-28" });
    expect(p.next).toMatchObject({ no: 3, dueOn: "2026-03-31" });
    expect(p).toMatchObject({ total: 1_200_000, paid: 160_000, left: 1_040_000, interestCost: 200_000, paidOff: false });
  });

  it("marks a repayment paid late once covered, and due today on its day", () => {
    const p = loanPosition(terms, [{ date: "2026-02-03", amount: 100_000 }], "2026-02-28");
    expect(p.installments[0]!.status).toBe("paid_late");
    expect(p.installments[1]!.status).toBe("due_today");
    expect(p.missed.count).toBe(0);
  });

  it("is paid off when everything is in", () => {
    const p = loanPosition({ ...terms, installments: 2 }, [{ date: "2026-01-31", amount: 200_000 }], "2026-06-01");
    expect(p.installments.map((i) => i.status)).toEqual(["paid", "paid"]);
    expect(p).toMatchObject({ left: 0, paidOff: true, next: null });
  });
});
