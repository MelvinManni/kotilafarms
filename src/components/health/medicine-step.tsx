"use client";
// Add an expense › Medicine or vaccine: the treatment form for a running Set, saved through the outbox so it works with no signal
import { useState } from "react";
import { TreatmentFields } from "@/components/health/treatment-fields";
import { checkTreatment, emptyTreatment } from "@/components/health/treatment-form";
import { FieldSkeletons } from "@/components/kotila/field-skeletons";
import { Notice } from "@/components/kotila/notice";
import { StepSave } from "@/components/kotila/step-flow/step-save";
import { SavedOnPhone } from "@/components/offline/saved-on-phone";
import { FARM_TIMEZONE } from "@/constants/farm";
import { useAddHealthRecord } from "@/hooks/queries/use-health";
import { useSets } from "@/hooks/queries/use-sets";
import { useOutboxResult } from "@/hooks/use-outbox-result";
import type { ExpenseStepProps } from "@/types/expense-step";
import { todayInZone } from "@/utils/dates/today-in-zone";

export function MedicineStep({ onDone, presetSet }: ExpenseStepProps) {
  const sets = useSets();
  const add = useAddHealthRecord();
  const saved = useOutboxResult(onDone);
  const [clientId] = useState(() => crypto.randomUUID());
  const [typed, setValues] = useState(() => emptyTreatment(todayInZone(FARM_TIMEZONE)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const running = (sets.data ?? []).filter((s) => s.status !== "closed");
  // Until a Set is picked: the Set it opened for, or the only one running
  const fallbackSet = running.find((s) => s.id === presetSet)?.id ?? (running.length === 1 ? running[0]!.id : "");
  const values = typed.setId ? typed : { ...typed, setId: fallbackSet };
  const error = saved.rejected ?? add.error?.message ?? null;

  const save = async () => {
    const check = checkTreatment(values, clientId);
    setErrors(check.errors);
    if (!check.body) return;
    saved.clear();
    await saved.handle(await add.mutateAsync(check.body));
  };

  if (saved.onPhone) return <SavedOnPhone what={values.item.trim() || "the treatment"} more={{ label: "Close", onClick: onDone }} />;
  if (sets.error) return <Notice tone="alert" action={{ label: "Try again", onClick: () => void sets.refetch() }}>{sets.error.message}</Notice>;
  if (!sets.data) return <FieldSkeletons count={4} />;
  if (!running.length) {
    return <Notice tone="neutral" title="No Set is running" action={{ label: "Start a new Set", href: "/sets" }}>Medicine is recorded against a running Set. A vet visit can still be recorded for the whole farm.</Notice>;
  }
  return (
    <>
      {error ? <Notice tone="alert" compact>{error}</Notice> : null}
      <TreatmentFields value={values} onChange={setValues} errors={errors} sets={running} />
      <StepSave label="Save treatment" pending={add.isPending} onSave={save} />
    </>
  );
}
