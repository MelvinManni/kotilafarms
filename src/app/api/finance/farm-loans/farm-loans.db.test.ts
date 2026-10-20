// Farm loans API: record a loan and payments, the schedule and missed repayments, cash, removal, owners only
import { describe, expect, it } from "vitest";
import { DELETE as removePayment } from "@/app/api/finance/farm-loan-payments/[id]/route";
import { DELETE as removeLoan } from "@/app/api/finance/farm-loans/[id]/route";
import { POST as pay } from "@/app/api/finance/farm-loans/[id]/payments/route";
import { GET as list, POST as addLoan } from "@/app/api/finance/farm-loans/route";
import { GET as cash } from "@/app/api/finance/cash/route";
import { signInAs } from "@test/api/state";
import { call, withApi } from "@test/api/with-api";
import { readyFarm } from "@test/db/farm";

// Test "today" is 26 Sep 2026: July, August and September repayments are due; October's is next
const LOAN = { lender: "LAPO Bank", amount: 1_000_000, receivedOn: "2026-06-01", annualRate: 0.24, frequency: "monthly", installment: 94_560, installments: 12, firstDueOn: "2026-07-01" };

describe("farm loans API", () => {
  it("records a loan once, fills repayments oldest first and names the missed one", async () => {
    await withApi(async (tx) => {
      const { owner, manager } = await readyFarm(tx);
      signInAs(owner);
      const body = { clientId: crypto.randomUUID(), ...LOAN };
      const loan = (await call(addLoan, { method: "POST", body })).body;
      expect((await call(addLoan, { method: "POST", body })).body.id).toBe(loan.id);
      const params = { id: loan.id };
      expect((await call(pay, { method: "POST", params, body: { clientId: crypto.randomUUID(), date: "2026-07-01", amount: 94_560 } })).status).toBe(201);
      expect((await call(pay, { method: "POST", params, body: { clientId: crypto.randomUUID(), date: "2026-08-05", amount: 50_000 } })).status).toBe(201);
      // Never more than is left
      expect((await call(pay, { method: "POST", params, body: { clientId: crypto.randomUUID(), date: "2026-09-01", amount: 2_000_000 } })).status).toBe(422);

      const { body: data } = await call(list);
      const row = data.loans[0];
      expect(row.position.installments.slice(0, 3).map((i: { status: string; owed: number }) => [i.status, i.owed])).toEqual([["paid", 0], ["missed", 44_560], ["missed", 94_560]]);
      expect(row.position).toMatchObject({ total: 1_134_720, paid: 144_560, left: 990_160, interestCost: 134_720 });
      expect(data.totals).toMatchObject({ missedAmount: 139_120, missedCount: 2, dueIn30Days: 94_560 });

      // Money in when borrowed, out as it's repaid
      const c = (await call(cash)).body;
      expect(c.inRows).toEqual(expect.arrayContaining([{ label: "Loan from LAPO Bank", value: 1_000_000 }]));
      expect(c.outRows).toEqual(expect.arrayContaining([{ label: "Loan repayments to LAPO Bank", value: 144_560 }]));

      signInAs(manager);
      expect((await call(list)).status).toBe(403);
      expect((await call(pay, { method: "POST", params, body: { clientId: crypto.randomUUID(), date: "2026-09-01", amount: 1 } })).status).toBe(403);
    });
  });

  it("refuses repayments that don't cover the loan or start before the money came in", async () => {
    await withApi(async (tx) => {
      const { owner } = await readyFarm(tx);
      signInAs(owner);
      expect((await call(addLoan, { method: "POST", body: { clientId: crypto.randomUUID(), ...LOAN, installment: 50_000 } })).status).toBe(422);
      expect((await call(addLoan, { method: "POST", body: { clientId: crypto.randomUUID(), ...LOAN, firstDueOn: "2026-05-01" } })).status).toBe(422);
      expect((await call(addLoan, { method: "POST", body: { clientId: crypto.randomUUID(), ...LOAN, receivedOn: "2026-10-01", firstDueOn: "2026-11-01" } })).status).toBe(422);
    });
  });

  it("removes a payment or a loan with a reason", async () => {
    await withApi(async (tx) => {
      const { owner } = await readyFarm(tx);
      signInAs(owner);
      const loan = (await call(addLoan, { method: "POST", body: { clientId: crypto.randomUUID(), ...LOAN } })).body;
      const payment = (await call(pay, { method: "POST", params: { id: loan.id }, body: { clientId: crypto.randomUUID(), date: "2026-07-01", amount: 94_560 } })).body;
      expect((await call(removePayment, { method: "DELETE", params: { id: payment.id }, body: {} })).status).toBe(422);
      expect((await call(removePayment, { method: "DELETE", params: { id: payment.id }, body: { reason: "Entered twice" } })).status).toBe(204);
      expect((await call(list)).body.loans[0].position.paid).toBe(0);
      expect((await call(removeLoan, { method: "DELETE", params: { id: loan.id }, body: { reason: "Wrong lender" } })).status).toBe(204);
      expect((await call(list)).body.loans).toEqual([]);
    });
  });
});
