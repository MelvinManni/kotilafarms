"use client";
// Ingredient fields: what, sold by, quantity × cost each = total, date, which Set; where from under More details
import { costEachLabel, type IngredientUnit, type IngredientValues } from "@/components/feed/ingredient-form";
import { AttributionField } from "@/components/kotila/attribution-field";
import { DateInput } from "@/components/kotila/fields/date-input";
import { MoreDetails } from "@/components/kotila/fields/more-details";
import { TextInput } from "@/components/kotila/fields/text-input";
import { LinkedAmounts } from "@/components/kotila/linked-amounts";
import { Notice } from "@/components/kotila/notice";
import { Segmented } from "@/components/kotila/segmented";
import { INGREDIENT_UNITS } from "@/schemas/feed";
import type { SetSummary } from "@/types/sets";
import { attributionSets } from "@/utils/sets/attribution-sets";

type IngredientFieldsProps = {
  value: IngredientValues;
  onChange: (value: IngredientValues) => void;
  errors: Record<string, string>;
  sets: SetSummary[];
};

export function IngredientFields({ value, onChange, errors, sets }: IngredientFieldsProps) {
  const set = (patch: Partial<IngredientValues>) => onChange({ ...value, ...patch });
  const amountError = errors.quantity ?? errors.unitCost ?? errors.total;
  const { quantity, unitPrice, total } = value.amounts;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Ingredient" required value={value.ingredient} onChange={(ingredient) => set({ ingredient })} placeholder="e.g. Maize" error={errors.ingredient} />
        <Segmented label="Sold by the" options={INGREDIENT_UNITS.map((u) => ({ value: u, label: u }))} value={value.unit} onChange={(unit) => set({ unit: unit as IngredientUnit })} />
      </div>
      <LinkedAmounts quantityLabel="Quantity" quantityUnit={value.unit} unitLabel={costEachLabel(value.unit)} totalLabel="Total cost" note="Fill any two; the third is worked out."
        defaultQuantity={quantity ?? undefined} defaultUnitPrice={unitPrice ?? undefined} defaultTotal={total ?? undefined} onChange={(amounts) => set({ amounts })} />
      {amountError ? <Notice tone="alert" compact>{amountError}</Notice> : null}
      <DateInput label="Date" required value={value.date} onChange={(date) => set({ date })} error={errors.date} />
      <AttributionField label="Which Set does it feed?" sets={attributionSets(sets, value.date)} value={value.setId || undefined} onChange={(setId) => set({ setId })} showError={Boolean(errors.setId)} allowOverhead={false} />
      <MoreDetails summary="Where it came from" hasError={Boolean(errors.supplier)}>
        <div className="pt-2">
          <TextInput label="Where from" optional value={value.supplier} onChange={(supplier) => set({ supplier })} placeholder="e.g. Ogige market" error={errors.supplier} />
        </div>
      </MoreDetails>
    </>
  );
}
