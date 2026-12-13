"use client";
// Feed purchase fields: feed, date, bags × price = total, Set or store; supplier, bag weight and transport under More details
import { FeedTypeField } from "@/components/feed/feed-type-field";
import type { FeedPurchaseValues } from "@/components/feed/feed-purchase-form";
import { AttributionField } from "@/components/kotila/attribution-field";
import { DateInput } from "@/components/kotila/fields/date-input";
import { MoneyInput } from "@/components/kotila/fields/money-input";
import { MoreDetails } from "@/components/kotila/fields/more-details";
import { TextInput } from "@/components/kotila/fields/text-input";
import { LinkedAmounts } from "@/components/kotila/linked-amounts";
import { Notice } from "@/components/kotila/notice";
import type { FeedType } from "@/hooks/queries/use-feed-types";
import type { SetSummary } from "@/types/sets";
import { attributionSets } from "@/utils/sets/attribution-sets";

type FeedPurchaseFieldsProps = {
  value: FeedPurchaseValues;
  onChange: (value: FeedPurchaseValues) => void;
  errors: Record<string, string>;
  sets: SetSummary[];
  feedTypes: FeedType[];
};

export function FeedPurchaseFields({ value, onChange, errors, sets, feedTypes }: FeedPurchaseFieldsProps) {
  const set = (patch: Partial<FeedPurchaseValues>) => onChange({ ...value, ...patch });
  const chosen = feedTypes.find((t) => t.id === value.feedTypeId);
  const amountError = errors.bags ?? errors.pricePerBag ?? errors.total;
  const { quantity, unitPrice, total } = value.amounts;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FeedTypeField label="Feed" required feeds={feedTypes} value={value.feedTypeId || null} onChange={(feedTypeId) => set({ feedTypeId })} error={errors.feedTypeId} />
        <DateInput label="Date" required value={value.date} onChange={(date) => set({ date })} error={errors.date} />
      </div>
      <LinkedAmounts quantityLabel="Bags" quantityUnit="bags" unitLabel="Price per bag" totalLabel="Total cost" note="Fill any two; the third is worked out."
        defaultQuantity={quantity ?? undefined} defaultUnitPrice={unitPrice ?? undefined} defaultTotal={total ?? undefined} onChange={(amounts) => set({ amounts })} />
      {amountError ? <Notice tone="alert" compact>{amountError}</Notice> : null}
      <AttributionField label="Which Set will eat this?" sets={attributionSets(sets, value.date)} value={value.attribution || undefined} onChange={(attribution) => set({ attribution })} showError={Boolean(errors.setId)} overheadHint="The store, for any Set" />
      <MoreDetails summary="Supplier, bag weight, transport" hasError={Boolean(errors.supplier ?? errors.kgPerBag ?? errors.transportCost)}>
        <div className="grid gap-4 pt-2 sm:grid-cols-2">
          <TextInput label="Supplier" optional value={value.supplier} onChange={(supplier) => set({ supplier })} placeholder="e.g. Breedwell depot" error={errors.supplier} />
          <TextInput label="Weight per bag" optional suffix="kg" inputMode="decimal" value={value.kgPerBag} placeholder={chosen ? String(chosen.kgPerBag) : "25"} onChange={(kgPerBag) => set({ kgPerBag })} error={errors.kgPerBag}
            hint={chosen ? `Leave empty for ${chosen.kgPerBag} kg, the usual bag` : "Leave empty for the usual bag size"} />
          <MoneyInput label="Transport (separate line)" optional value={value.transport} onChange={(transport) => set({ transport })} error={errors.transportCost} hint="Saved as its own Transportation expense" />
        </div>
      </MoreDetails>
    </>
  );
}
