// One default vaccine dose: what, which dose, day of age, how it's given, with remove
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { IconButton } from "@/components/kotila/icon-button";
import { CellInput } from "@/components/kotila/fields/cell-input";
import type { VaccineSchedule } from "@/schemas/health";

type Props = { index: number; register: UseFormRegister<VaccineSchedule>; errors?: FieldErrors<VaccineSchedule["rows"][number]>; onRemove: () => void };

export function VaccineRow({ index, register, errors, onRemove }: Props) {
  const n = index + 1;
  const message = errors?.item?.message ?? errors?.method?.message ?? errors?.doseNo?.message ?? errors?.dueAgeDays?.message;
  return (
    <div className="flex flex-col gap-1 max-sm:rounded-md max-sm:border max-sm:border-line-soft max-sm:p-2.5">
      {/* Phones: vaccine and remove, then dose and day, then how it is given */}
      <div className="grid grid-cols-[1fr_1fr_44px] items-end gap-2 sm:items-center sm:grid-cols-[1.4fr_0.7fr_0.8fr_1.4fr_44px]">
        <CellInput label={`Row ${n}: vaccine`} placeholder="Vaccine" caption="Vaccine" className="max-sm:col-span-2" aria-invalid={Boolean(errors?.item)} {...register(`rows.${index}.item`)} />
        <CellInput numeric label={`Row ${n}: dose`} placeholder="Dose" caption="Dose" {...register(`rows.${index}.doseNo`, { valueAsNumber: true })} />
        <CellInput numeric label={`Row ${n}: day of age`} placeholder="Day of age" caption="Day of age" {...register(`rows.${index}.dueAgeDays`, { valueAsNumber: true })} />
        <CellInput label={`Row ${n}: how it is given`} placeholder="How it is given" caption="How it is given" className="max-sm:col-span-2" aria-invalid={Boolean(errors?.method)} {...register(`rows.${index}.method`)} />
        <div className="max-sm:col-start-3 max-sm:row-start-1">
          <IconButton icon="x" label={`Remove row ${n}`} onClick={onRemove} />
        </div>
      </div>
      {message ? <span className="text-caption font-medium text-alert">{message}</span> : null}
    </div>
  );
}
