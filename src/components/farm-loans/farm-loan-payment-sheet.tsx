"use client";
// Record a repayment on a farm loan; starts at what the oldest unpaid repayment still needs
import { useState } from "react";
import { Button } from "@/components/kotila/button";
import { DateInput } from "@/components/kotila/fields/date-input";
import { MoneyInput } from "@/components/kotila/fields/money-input";
import { TextInput } from "@/components/kotila/fields/text-input";
import { Notice } from "@/components/kotila/notice";
import { Sheet } from "@/components/kotila/sheet";
import { FARM_TIMEZONE } from "@/constants/farm";
import { useAddFarmLoanPayment } from "@/hooks/queries/use-farm-loans";
import { farmLoanPaymentCreateSchema } from "@/schemas/farm-loan";
import { fieldErrors } from "@/schemas/field-errors";
import type { FarmLoanRow } from "@/types/farm-loan";
import { todayInZone } from "@/utils/dates/today-in-zone";
import { naira } from "@/utils/format/naira";

export function FarmLoanPaymentSheet({ loan, onClose }: { loan: FarmLoanRow; onClose: () => void }) {
  const add = useAddFarmLoanPayment();
  const [clientId] = useState(() => crypto.randomUUID());
  const oldest = loan.position.installments.find((i) => i.owed > 0);
  const [amount, setAmount] = useState<number | null>(oldest?.owed ?? null);
  const [date, setDate] = useState(() => todayInZone(FARM_TIMEZONE));
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = () => {
    const result = farmLoanPaymentCreateSchema.safeParse({ clientId, date, amount: amount ?? undefined, note: note.trim() || null });
    if (!result.success) return setErrors(fieldErrors(result.error));
    if (result.data.amount > loan.position.left) return setErrors({ amount: `That's more than is left to pay (${naira(loan.position.left)}).` });
    add.mutate({ loanId: loan.id, ...result.data }, { onSuccess: onClose });
  };
  return (
    <Sheet title={`Record a payment to ${loan.lender}`} description={`${naira(loan.position.left)} left to pay. A payment settles the oldest repayment first.`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" onClick={save} disabled={add.isPending}>Save payment</Button></>}>
      {add.error ? <Notice tone="alert" compact>{add.error.message}</Notice> : null}
      <MoneyInput label="Amount paid" required value={amount} onChange={setAmount} error={errors.amount} hint={oldest ? `Repayment ${oldest.no} still needs ${naira(oldest.owed)}.` : undefined} />
      <DateInput label="Paid on" value={date} onChange={setDate} error={errors.date} />
      <TextInput label="Note" optional value={note} onChange={setNote} placeholder="Bank transfer reference" />
    </Sheet>
  );
}
