"use client";
// Record raw ingredients in a sheet; it saves through the outbox, so it works with no signal
import { useState } from "react";
import { checkIngredient, emptyIngredient } from "@/components/feed/ingredient-form";
import { IngredientFields } from "@/components/feed/ingredient-fields";
import { Button } from "@/components/kotila/button";
import { Notice } from "@/components/kotila/notice";
import { Sheet } from "@/components/kotila/sheet";
import { SavedOnPhone } from "@/components/offline/saved-on-phone";
import { FARM_TIMEZONE } from "@/constants/farm";
import { useAddIngredientPurchase } from "@/hooks/queries/use-feed";
import { useSets } from "@/hooks/queries/use-sets";
import { useOutboxResult } from "@/hooks/use-outbox-result";
import { todayInZone } from "@/utils/dates/today-in-zone";

export function IngredientSheet({ onClose }: { onClose: () => void }) {
  const sets = useSets();
  const add = useAddIngredientPurchase();
  const saved = useOutboxResult(onClose);
  const [clientId] = useState(() => crypto.randomUUID());
  const [values, setValues] = useState(() => emptyIngredient(todayInZone(FARM_TIMEZONE)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const error = saved.rejected ?? add.error?.message ?? null;

  const save = async () => {
    const check = checkIngredient(values, clientId);
    setErrors(check.errors);
    if (!check.body) return;
    saved.clear();
    await saved.handle(await add.mutateAsync(check.body));
  };

  return (
    <Sheet wide title="Record ingredients" description="Maize, soya, red oil, ginger, garlic: anything bought to mix feed on the farm." onClose={onClose}
      footer={saved.onPhone ? null : <><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" onClick={save} disabled={add.isPending}>{add.isPending ? "Saving…" : "Save ingredients"}</Button></>}>
      {saved.onPhone ? (
        <SavedOnPhone what={values.ingredient.trim() || "the ingredients"} more={{ label: "Close", onClick: onClose }} />
      ) : (
        <>
          {error ? <Notice tone="alert" compact>{error}</Notice> : null}
          <IngredientFields value={values} onChange={setValues} errors={errors} sets={sets.data ?? []} />
        </>
      )}
    </Sheet>
  );
}
