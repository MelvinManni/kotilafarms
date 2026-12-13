"use client";
// Record a vet visit in a sheet; it saves through the outbox, so it works with no signal
import { useState } from "react";
import { VetVisitFields } from "@/components/health/vet-visit-fields";
import { checkVetVisit, emptyVetVisit } from "@/components/health/vet-visit-form";
import { Button } from "@/components/kotila/button";
import { Notice } from "@/components/kotila/notice";
import { Sheet } from "@/components/kotila/sheet";
import { SavedOnPhone } from "@/components/offline/saved-on-phone";
import { FARM_TIMEZONE } from "@/constants/farm";
import { useAddVetVisit } from "@/hooks/queries/use-health";
import { useOutboxResult } from "@/hooks/use-outbox-result";
import type { SetSummary } from "@/types/sets";
import { todayInZone } from "@/utils/dates/today-in-zone";

export function VetVisitSheet({ sets, onClose }: { sets: SetSummary[]; onClose: () => void }) {
  const add = useAddVetVisit();
  const saved = useOutboxResult(onClose);
  const [clientId] = useState(() => crypto.randomUUID());
  const [values, setValues] = useState(() => emptyVetVisit(todayInZone(FARM_TIMEZONE)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const error = saved.rejected ?? add.error?.message ?? null;

  const save = async () => {
    const check = checkVetVisit(values, clientId);
    setErrors(check.errors);
    if (!check.body) return;
    saved.clear();
    await saved.handle(await add.mutateAsync(check.body));
  };

  return (
    <Sheet wide title="Record a vet visit" description="Only who it was for, the day and the vet's name are needed. A cost is saved as an expense." onClose={onClose}
      footer={saved.onPhone ? null : <><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" onClick={save} disabled={add.isPending}>{add.isPending ? "Saving…" : "Save vet visit"}</Button></>}>
      {saved.onPhone ? (
        <SavedOnPhone what={`the visit from ${values.vetName.trim() || "the vet"}`} more={{ label: "Close", onClick: onClose }} />
      ) : (
        <>
          {error ? <Notice tone="alert" compact>{error}</Notice> : null}
          <VetVisitFields value={values} onChange={setValues} errors={errors} sets={sets} />
        </>
      )}
    </Sheet>
  );
}
