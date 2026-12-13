"use client";
// Owners remove a vet visit with a reason; its expense goes too, and both stay in the activity log
import { useState } from "react";
import { RemoveWithReasonSheet } from "@/components/kotila/remove-with-reason-sheet";
import { useRemoveVetVisit } from "@/hooks/queries/use-health";
import { checkForm } from "@/schemas/field-errors";
import { vetVisitRemoveSchema } from "@/schemas/vet-visit";
import type { VetVisitRow } from "@/types/health";
import { shortDate } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";

type RemoveVetVisitSheetProps = { visit: VetVisitRow; onRemoved: () => void; onClose: () => void };

export function RemoveVetVisitSheet({ visit, onRemoved, onClose }: RemoveVetVisitSheetProps) {
  const remove = useRemoveVetVisit();
  const [invalid, setInvalid] = useState<string | null>(null);
  const what = `The visit from ${visit.vetName} on ${shortDate(visit.date)}`;
  const submit = (reason: string) => {
    const check = checkForm(vetVisitRemoveSchema, { reason });
    setInvalid(check.errors.reason ?? null);
    if (check.body) remove.mutate({ id: visit.id, ...check.body }, { onSuccess: onRemoved });
  };
  return (
    <RemoveWithReasonSheet
      title="Remove this vet visit?"
      description={visit.cost ? `${what} and its ${naira(visit.cost)} expense leave every total. Both stay in the activity log.` : `${what} leaves the list. It stays in the activity log.`}
      confirm="Remove vet visit"
      pending={remove.isPending}
      error={invalid ? new Error(invalid) : remove.error}
      onRemove={submit}
      onClose={onClose}
    />
  );
}
