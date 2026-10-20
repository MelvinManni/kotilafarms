"use client";
// Record a loan the farm took: who lent it, how much, the yearly interest, and how it's repaid
import { useState } from "react";
import { Button } from "@/components/kotila/button";
import { DateInput } from "@/components/kotila/fields/date-input";
import { MoneyInput } from "@/components/kotila/fields/money-input";
import { TextInput } from "@/components/kotila/fields/text-input";
import { Notice } from "@/components/kotila/notice";
import { Rows } from "@/components/kotila/rows";
import { Segmented } from "@/components/kotila/segmented";
import { Sheet } from "@/components/kotila/sheet";
import { FARM_TIMEZONE } from "@/constants/farm";
import { FREQUENCY_LABEL, FREQUENCY_PER, LOAN_FREQUENCIES, type LoanFrequency } from "@/constants/loan-frequencies";
import { useAddFarmLoan } from "@/hooks/queries/use-farm-loans";
import { farmLoanCreateSchema } from "@/schemas/farm-loan";
import { fieldErrors } from "@/schemas/field-errors";
import { addMonths } from "@/utils/dates/add-months";
import { todayInZone } from "@/utils/dates/today-in-zone";
import { naira } from "@/utils/format/naira";
import { evenRepayment } from "@/utils/metrics/loan-terms";
import { parseNumber } from "@/utils/parse/parse-number";

const FREQUENCIES = LOAN_FREQUENCIES.map((value) => ({ value, label: FREQUENCY_LABEL[value] }));

export function FarmLoanSheet({ onClose }: { onClose: () => void }) {
  const add = useAddFarmLoan();
  const [clientId] = useState(() => crypto.randomUUID());
  const [lender, setLender] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [receivedOn, setReceivedOn] = useState(() => todayInZone(FARM_TIMEZONE));
  const [rate, setRate] = useState("");
  const [frequency, setFrequency] = useState<LoanFrequency>("monthly");
  const [count, setCount] = useState("");
  const [firstDueOn, setFirstDueOn] = useState(() => addMonths(todayInZone(FARM_TIMEZONE), 1));
  const [installment, setInstallment] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const ratePct = parseNumber(rate);
  const n = parseNumber(count);
  const even = amount && ratePct !== null && n && Number.isInteger(n) && n > 0 ? evenRepayment(amount, ratePct / 100, frequency, n) : null;
  const total = installment && n ? installment * n : null;
  const save = () => {
    const result = farmLoanCreateSchema.safeParse({
      clientId, lender, amount: amount ?? undefined, receivedOn, annualRate: ratePct === null ? undefined : ratePct / 100,
      frequency, installment: installment ?? undefined, installments: n ?? undefined, firstDueOn, note: note.trim() || null,
    });
    if (!result.success) return setErrors(fieldErrors(result.error));
    add.mutate(result.data, { onSuccess: onClose });
  };
  return (
    <Sheet wide title="Record a farm loan" description="Money the farm borrowed from a bank or lender, and how it's paid back. Owners get an email when a repayment is missed." onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" onClick={save} disabled={add.isPending}>Save loan</Button></>}>
      {add.error ? <Notice tone="alert" compact>{add.error.message}</Notice> : null}
      <TextInput label="Lender" required value={lender} onChange={setLender} placeholder="e.g. LAPO Microfinance Bank" error={errors.lender} />
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyInput label="Amount borrowed" required value={amount} onChange={setAmount} error={errors.amount} />
        <DateInput label="Money came in on" value={receivedOn} onChange={setReceivedOn} error={errors.receivedOn} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Interest a year" required inputMode="decimal" suffix="%" value={rate} onChange={setRate} placeholder="24" error={errors.annualRate} />
        <TextInput label="Number of repayments" required inputMode="numeric" value={count} onChange={setCount} placeholder="12" error={errors.installments} />
      </div>
      <Segmented label="Repaid" options={FREQUENCIES} value={frequency} onChange={(v) => setFrequency(v as LoanFrequency)} />
      <DateInput label="First repayment due" value={firstDueOn} onChange={setFirstDueOn} error={errors.firstDueOn} />
      <MoneyInput label="Each repayment" required value={installment} onChange={setInstallment} error={errors.installment}
        hint={even ? `At this interest, ${naira(even)} ${FREQUENCY_PER[frequency]} pays it off.` : "From the loan papers."}
        aside={even && even !== installment ? <button type="button" onClick={() => setInstallment(even)} className="cursor-pointer text-sm font-semibold text-green-700 hover:text-green-800">Use {naira(even)}</button> : undefined} />
      {total && amount ? <Rows items={[{ label: "Total to repay", value: naira(total) }, { label: "Interest and charges", value: naira(total - amount), total: true }]} /> : null}
      <TextInput label="Note" optional value={note} onChange={setNote} placeholder="Loan reference, security given" />
    </Sheet>
  );
}
