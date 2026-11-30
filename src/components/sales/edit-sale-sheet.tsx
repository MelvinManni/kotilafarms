"use client";
// Change a sale: Set, date, buyer, birds × price = total, paid now, deposit and method; changes after the day need a reason
import { useState } from "react";
import { checkSale, saleChanges, saleToForm, type SaleFormState } from "@/components/sales/sale-form-state";
import { Button } from "@/components/kotila/button";
import { MoneyInput } from "@/components/kotila/fields/money-input";
import { Select } from "@/components/kotila/fields/select";
import { DateInput } from "@/components/kotila/fields/date-input";
import { TextInput } from "@/components/kotila/fields/text-input";
import { LinkedAmounts } from "@/components/kotila/linked-amounts";
import { Notice } from "@/components/kotila/notice";
import { Segmented } from "@/components/kotila/segmented";
import { Sheet } from "@/components/kotila/sheet";
import { FARM_TIMEZONE } from "@/constants/farm";
import { PAYMENT_METHODS } from "@/constants/payment-methods";
import { useBuyers, useEditSale } from "@/hooks/queries/use-sales";
import { useSets } from "@/hooks/queries/use-sets";
import type { SaleRow } from "@/types/sale";
import { todayInZone } from "@/utils/dates/today-in-zone";
import { naira } from "@/utils/format/naira";
import { saleBalance } from "@/utils/metrics/money";
import { saleSetOptions } from "@/utils/sets/sale-set-options";

export function EditSaleSheet({ sale, bulkRate, onClose }: { sale: SaleRow; bulkRate: number | null; onClose: () => void }) {
  const sets = useSets();
  const buyers = useBuyers();
  const edit = useEditSale();
  const [form, setForm] = useState<SaleFormState>(() => saleToForm(sale));
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (patch: Partial<SaleFormState>) => setForm((f) => ({ ...f, ...patch }));
  const late = sale.date < todayInZone(FARM_TIMEZONE);
  const chosenSet = sets.data?.find((s) => s.id === form.setId);
  const paidLater = sale.payments.map((p) => p.amount);
  const owed = form.total === null ? null : Math.max(0, saleBalance({ total: form.total, deposit: form.deposit ?? 0, paidAtSale: form.paidAtSale ?? 0 }, paidLater));

  const save = () => {
    const check = checkSale(form, sale.clientId, form.buyerId);
    if (!check.body) return setErrors(check.errors);
    const changes = saleChanges(sale, check.body);
    if (!Object.keys(changes).length) return onClose();
    if (late && Object.keys(changes).some((k) => k !== "method") && !reason.trim()) return setErrors({ reason: "Say why you're changing this sale after the day." });
    setErrors({});
    edit.mutate({ id: sale.id, ...changes, baseVersion: sale.version, reason: reason.trim() || undefined }, { onSuccess: onClose });
  };

  return (
    <Sheet wide title="Change this sale" description="Balances, the Set's birds and its money are worked out again from what you save." onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" onClick={save} disabled={edit.isPending || !sets.data || !buyers.data}>{edit.isPending ? "Saving…" : "Save changes"}</Button></>}>
      {edit.error ? <Notice tone="alert" compact>{edit.error.message}</Notice> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Set" required options={saleSetOptions(sets.data ?? [])} value={form.setId} onChange={(setId) => set({ setId })} error={errors.setId} hint={chosenSet ? `${chosenSet.liveBirds} live birds on the books${chosenSet.id === sale.set.id ? `, after this sale's ${sale.birds}` : ""}` : undefined} />
        <DateInput label="Date of sale" value={form.date} onChange={(date) => set({ date })} error={errors.date} />
      </div>
      <Select label="Buyer" required options={(buyers.data ?? []).map((b) => ({ value: b.id, label: b.name }))} value={form.buyerId} onChange={(buyerId) => set({ buyerId })} error={errors.buyerId} />
      <LinkedAmounts quantityLabel="Birds" quantityUnit="birds" unitLabel="Price per bird" totalLabel="Sale total"
        defaultQuantity={sale.birds} defaultUnitPrice={sale.pricePerBird} defaultTotal={sale.total}
        note={`Change any two.${bulkRate ? ` Bulk rate is ${naira(bulkRate)} a bird.` : ""}`}
        onChange={(v) => set({ birds: v.quantity, pricePerBird: v.unitPrice, total: v.total })} />
      {errors.birds ?? errors.total ?? errors.pricePerBird ? <Notice tone="alert" compact>{errors.birds ?? errors.total ?? errors.pricePerBird}</Notice> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyInput label="Paid at the sale" required value={form.paidAtSale} onChange={(paidAtSale) => set({ paidAtSale })} error={errors.paidAtSale} />
        <MoneyInput label="Still owed" value={owed} calculated readOnly hint={paidLater.length ? `After ${naira(paidLater.reduce((n, a) => n + a, 0))} paid since` : "Sale total less what is paid"} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Segmented label="Payment method" options={[...PAYMENT_METHODS]} value={form.method} onChange={(m) => set({ method: m as SaleFormState["method"] })} />
        <MoneyInput label="Deposit taken earlier" value={form.deposit} onChange={(deposit) => set({ deposit })} hint="Leave empty if none" />
      </div>
      {late ? <TextInput label="Why is it changing?" required multiline value={reason} onChange={setReason} placeholder="e.g. Counted the birds again" error={errors.reason} /> : null}
    </Sheet>
  );
}
