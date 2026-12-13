"use client";
// Treatment fields: Set, date, what was given (quick picks), dose and cost; why under More details
import type { TreatmentValues } from "@/components/health/treatment-form";
import { ChipGroup } from "@/components/kotila/chip-group";
import { DateInput } from "@/components/kotila/fields/date-input";
import { MoneyInput } from "@/components/kotila/fields/money-input";
import { MoreDetails } from "@/components/kotila/fields/more-details";
import { Select } from "@/components/kotila/fields/select";
import { TextInput } from "@/components/kotila/fields/text-input";
import { HEALTH_ITEMS } from "@/constants/health-items";
import type { SetSummary } from "@/types/sets";

type TreatmentFieldsProps = {
  value: TreatmentValues;
  onChange: (value: TreatmentValues) => void;
  errors: Record<string, string>;
  // Running Sets only
  sets: SetSummary[];
};

export function TreatmentFields({ value, onChange, errors, sets }: TreatmentFieldsProps) {
  const set = (patch: Partial<TreatmentValues>) => onChange({ ...value, ...patch });
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Set" required placeholder="Choose the Set" options={sets.map((s) => ({ value: s.id, label: `Set ${s.number} · day ${s.dayOfAge}` }))} value={value.setId || undefined} onChange={(setId) => set({ setId })} error={errors.setId} />
        <DateInput label="Date" required value={value.date} onChange={(date) => set({ date })} error={errors.date} />
      </div>
      <ChipGroup label="Usual items" optional size="sm" options={HEALTH_ITEMS} value={HEALTH_ITEMS.includes(value.item) ? value.item : null} onChange={(item) => set({ item: String(item ?? "") })} />
      <TextInput label="What was given" required value={value.item} onChange={(item) => set({ item })} placeholder="e.g. Oxytetracycline" error={errors.item} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Amount / dose" optional value={value.dose} onChange={(dose) => set({ dose })} placeholder="e.g. 100 g in drinking water · 3 days" error={errors.dose} />
        <MoneyInput label="Cost" optional value={value.cost} onChange={(cost) => set({ cost })} error={errors.cost} hint="Saved as a Medicine and vaccines expense on the Set" />
      </div>
      <MoreDetails summary="Why it was given" hasError={Boolean(errors.reason)}>
        <div className="pt-2">
          <TextInput label="Why" optional multiline value={value.reason} onChange={(reason) => set({ reason })} placeholder="e.g. Wet litter 3 days, 4 deaths this week" error={errors.reason} />
        </div>
      </MoreDetails>
    </>
  );
}
