// One dose on a Set's schedule: vaccine, dose number, day of age; a dose already given can't be removed
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { IconButton } from "@/components/kotila/icon-button";
import { CellInput } from "@/components/kotila/fields/cell-input";
import type { SetSchedule } from "@/schemas/health";

type Props = { index: number; given: string | null; register: UseFormRegister<SetSchedule>; errors?: FieldErrors<SetSchedule["rows"][number]>; onRemove: () => void };

export function SetDoseRow({ index, given, register, errors, onRemove }: Props) {
  const n = index + 1;
  const message = errors?.item?.message ?? errors?.doseNo?.message ?? errors?.dueAgeDays?.message;
  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-[1.6fr_0.7fr_0.9fr_44px] items-center gap-2">
        <CellInput label={`Row ${n}: vaccine`} aria-invalid={Boolean(errors?.item)} {...register(`rows.${index}.item`)} />
        <CellInput numeric label={`Row ${n}: dose`} {...register(`rows.${index}.doseNo`, { valueAsNumber: true })} />
        <CellInput numeric label={`Row ${n}: due on day`} aria-invalid={Boolean(errors?.dueAgeDays)} {...register(`rows.${index}.dueAgeDays`, { valueAsNumber: true })} />
        {given ? <span className="text-center text-caption font-semibold text-green-700">Given</span> : <IconButton icon="x" label={`Remove row ${n}`} onClick={onRemove} />}
      </div>
      {message ? <span className="text-caption font-medium text-alert">{message}</span> : null}
    </div>
  );
}
