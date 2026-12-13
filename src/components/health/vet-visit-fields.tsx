"use client";
// Vet visit fields: which Set or the whole farm, date and vet; why they came, what they found and cost under More details
import type { VetVisitValues } from "@/components/health/vet-visit-form";
import { AttributionField } from "@/components/kotila/attribution-field";
import { DateInput } from "@/components/kotila/fields/date-input";
import { MoneyInput } from "@/components/kotila/fields/money-input";
import { MoreDetails } from "@/components/kotila/fields/more-details";
import { TextInput } from "@/components/kotila/fields/text-input";
import type { SetSummary } from "@/types/sets";
import { attributionSets } from "@/utils/sets/attribution-sets";

type VetVisitFieldsProps = {
  value: VetVisitValues;
  onChange: (value: VetVisitValues) => void;
  errors: Record<string, string>;
  // Every Set; only those running on the chosen day are offered
  sets: SetSummary[];
};

export function VetVisitFields({ value, onChange, errors, sets }: VetVisitFieldsProps) {
  const set = (patch: Partial<VetVisitValues>) => onChange({ ...value, ...patch });
  return (
    <>
      <AttributionField label="Who was the visit for?" sets={attributionSets(sets, value.date)} value={value.attribution || undefined} onChange={(attribution) => set({ attribution })} showError={Boolean(errors.setId)} overheadHint="The whole farm" />
      <div className="grid gap-4 sm:grid-cols-2">
        <DateInput label="Date" required value={value.date} onChange={(date) => set({ date })} error={errors.date} />
        <TextInput label="Vet's name" required value={value.vetName} onChange={(vetName) => set({ vetName })} placeholder="e.g. Dr Okafor" autoComplete="off" error={errors.vetName} />
      </div>
      <MoreDetails summary="Why they came, what they found, cost" hasError={Boolean(errors.reason ?? errors.findings ?? errors.cost)}>
        <div className="flex flex-col gap-4 pt-2">
          <TextInput label="Why they came" optional value={value.reason} onChange={(reason) => set({ reason })} placeholder="e.g. Coughing in Set 4, routine check" error={errors.reason} />
          <TextInput label="What they found or advised" optional multiline value={value.findings} onChange={(findings) => set({ findings })} placeholder="e.g. Mild CRD. Give Tylosin for 5 days and improve air flow." error={errors.findings} />
          <MoneyInput label="Cost" optional value={value.cost} onChange={(cost) => set({ cost })} error={errors.cost} hint="Saved as a Vet visits expense on the Set or the farm" />
        </div>
      </MoreDetails>
    </>
  );
}
