"use client";
// Add an expense › Ingredients: the raw ingredients form, saved through the outbox so it works with no signal
import { useState } from "react";
import { checkIngredient, emptyIngredient } from "@/components/feed/ingredient-form";
import { IngredientFields } from "@/components/feed/ingredient-fields";
import { FieldSkeletons } from "@/components/kotila/field-skeletons";
import { Notice } from "@/components/kotila/notice";
import { StepSave } from "@/components/kotila/step-flow/step-save";
import { SavedOnPhone } from "@/components/offline/saved-on-phone";
import { FARM_TIMEZONE } from "@/constants/farm";
import { useAddIngredientPurchase } from "@/hooks/queries/use-feed";
import { useSets } from "@/hooks/queries/use-sets";
import { useOutboxResult } from "@/hooks/use-outbox-result";
import type { ExpenseStepProps } from "@/types/expense-step";
import { todayInZone } from "@/utils/dates/today-in-zone";

export function IngredientStep({ onDone, presetSet }: ExpenseStepProps) {
  const sets = useSets();
  const add = useAddIngredientPurchase();
  const saved = useOutboxResult(onDone);
  const [clientId] = useState(() => crypto.randomUUID());
  const [values, setValues] = useState(() => ({ ...emptyIngredient(todayInZone(FARM_TIMEZONE)), setId: presetSet ?? "" }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const error = saved.rejected ?? add.error?.message ?? null;

  const save = async () => {
    const check = checkIngredient(values, clientId);
    setErrors(check.errors);
    if (!check.body) return;
    saved.clear();
    await saved.handle(await add.mutateAsync(check.body));
  };

  if (saved.onPhone) return <SavedOnPhone what={values.ingredient.trim() || "the ingredients"} more={{ label: "Close", onClick: onDone }} />;
  if (sets.error) return <Notice tone="alert" action={{ label: "Try again", onClick: () => void sets.refetch() }}>{sets.error.message}</Notice>;
  if (!sets.data) return <FieldSkeletons count={4} />;
  return (
    <>
      {error ? <Notice tone="alert" compact>{error}</Notice> : null}
      <IngredientFields value={values} onChange={setValues} errors={errors} sets={sets.data} />
      <StepSave label="Save ingredients" pending={add.isPending} onSave={save} />
    </>
  );
}
