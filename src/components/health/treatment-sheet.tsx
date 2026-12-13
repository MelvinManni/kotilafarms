"use client";
// Record a treatment in a sheet; it saves through the outbox, so it works with no signal
import { useState } from "react";
import { TreatmentFields } from "@/components/health/treatment-fields";
import { checkTreatment, emptyTreatment } from "@/components/health/treatment-form";
import { Button } from "@/components/kotila/button";
import { Notice } from "@/components/kotila/notice";
import { Sheet } from "@/components/kotila/sheet";
import { SavedOnPhone } from "@/components/offline/saved-on-phone";
import { FARM_TIMEZONE } from "@/constants/farm";
import { useAddHealthRecord } from "@/hooks/queries/use-health";
import { useOutboxResult } from "@/hooks/use-outbox-result";
import type { SetSummary } from "@/types/sets";
import { todayInZone } from "@/utils/dates/today-in-zone";

export function TreatmentSheet({ sets, onClose }: { sets: SetSummary[]; onClose: () => void }) {
  const add = useAddHealthRecord();
  const saved = useOutboxResult(onClose);
  const [clientId] = useState(() => crypto.randomUUID());
  const [values, setValues] = useState(() => emptyTreatment(todayInZone(FARM_TIMEZONE), sets.length === 1 ? sets[0]!.id : ""));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const error = saved.rejected ?? add.error?.message ?? null;

  const save = async () => {
    const check = checkTreatment(values, clientId);
    setErrors(check.errors);
    if (!check.body) return;
    saved.clear();
    await saved.handle(await add.mutateAsync(check.body));
  };

  return (
    <Sheet wide title="Record a treatment" description="Medicine, vaccines outside the schedule and supplements. Only the Set, the day and what was given are needed." onClose={onClose}
      footer={saved.onPhone ? null : <><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" onClick={save} disabled={add.isPending}>{add.isPending ? "Saving…" : "Save treatment"}</Button></>}>
      {saved.onPhone ? (
        <SavedOnPhone what={values.item.trim() || "the treatment"} more={{ label: "Close", onClick: onClose }} />
      ) : (
        <>
          {error ? <Notice tone="alert" compact>{error}</Notice> : null}
          <TreatmentFields value={values} onChange={setValues} errors={errors} sets={sets} />
        </>
      )}
    </Sheet>
  );
}
