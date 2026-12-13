"use client";
// Add an expense › Feed bags: the feed purchase form, saved through the outbox so it works with no signal
import { useState } from "react";
import { checkFeedPurchase, emptyFeedPurchase } from "@/components/feed/feed-purchase-form";
import { FeedPurchaseFields } from "@/components/feed/feed-purchase-fields";
import { FieldSkeletons } from "@/components/kotila/field-skeletons";
import { Notice } from "@/components/kotila/notice";
import { StepSave } from "@/components/kotila/step-flow/step-save";
import { SavedOnPhone } from "@/components/offline/saved-on-phone";
import { FARM_TIMEZONE } from "@/constants/farm";
import { useAddFeedPurchase } from "@/hooks/queries/use-feed";
import { useFeedTypes } from "@/hooks/queries/use-feed-types";
import { useSets } from "@/hooks/queries/use-sets";
import { useOutboxResult } from "@/hooks/use-outbox-result";
import type { ExpenseStepProps } from "@/types/expense-step";
import { todayInZone } from "@/utils/dates/today-in-zone";
import { bags } from "@/utils/format/bags";
import { feedName } from "@/utils/format/feed-name";

export function FeedPurchaseStep({ onDone, presetSet }: ExpenseStepProps) {
  const types = useFeedTypes();
  const sets = useSets();
  const add = useAddFeedPurchase();
  const saved = useOutboxResult(onDone);
  // Fixed per open form, so a double tap or retry records it once
  const [clientId] = useState(() => crypto.randomUUID());
  const [values, setValues] = useState(() => ({ ...emptyFeedPurchase(todayInZone(FARM_TIMEZONE)), attribution: presetSet ?? "" }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const error = saved.rejected ?? add.error?.message ?? null;
  const failed = types.error ?? sets.error;
  const chosen = types.data?.find((t) => t.id === values.feedTypeId);

  const save = async () => {
    const check = checkFeedPurchase(values, clientId);
    setErrors(check.errors);
    if (!check.body) return;
    saved.clear();
    await saved.handle(await add.mutateAsync(check.body));
  };

  if (saved.onPhone) return <SavedOnPhone what={chosen && values.amounts.quantity ? `${bags(values.amounts.quantity)} of ${feedName(chosen)}` : "the feed purchase"} more={{ label: "Close", onClick: onDone }} />;
  if (failed) return <Notice tone="alert" action={{ label: "Try again", onClick: () => void Promise.all([types.refetch(), sets.refetch()]) }}>{failed.message}</Notice>;
  if (!types.data || !sets.data) return <FieldSkeletons count={4} />;
  return (
    <>
      {error ? <Notice tone="alert" compact>{error}</Notice> : null}
      <FeedPurchaseFields value={values} onChange={setValues} errors={errors} sets={sets.data} feedTypes={types.data} />
      <StepSave label="Save purchase" pending={add.isPending} onSave={save} />
    </>
  );
}
