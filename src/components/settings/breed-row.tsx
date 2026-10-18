// One point on the breed curve: day of age and grams, with remove
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { IconButton } from "@/components/kotila/icon-button";
import { CellInput } from "@/components/kotila/fields/cell-input";

type Values = { points: { day: number; grams: number }[] };

type BreedRowProps = { index: number; register: UseFormRegister<Values>; errors?: FieldErrors<Values["points"][number]>; onRemove?: () => void };

export function BreedRow({ index, register, errors, onRemove }: BreedRowProps) {
  const message = errors?.day?.message ?? errors?.grams?.message;
  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-[1fr_1fr_44px] items-center gap-2">
        <CellInput numeric label={`Row ${index + 1}: day of age`} aria-invalid={Boolean(errors?.day)} {...register(`points.${index}.day`, { valueAsNumber: true })} />
        <CellInput numeric label={`Row ${index + 1}: standard grams`} aria-invalid={Boolean(errors?.grams)} {...register(`points.${index}.grams`, { valueAsNumber: true })} />
        {onRemove ? <IconButton icon="x" label={`Remove row ${index + 1}`} onClick={onRemove} /> : <span />}
      </div>
      {message ? <span className="text-caption font-medium text-alert">{message}</span> : null}
    </div>
  );
}
