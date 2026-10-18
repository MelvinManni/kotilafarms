"use client";
// Add a feed or change one: stage, brand and bag size; retire it when no longer bought, or delete it when no record uses it
import { useState } from "react";
import { Button } from "@/components/kotila/button";
import { Checkbox } from "@/components/kotila/fields/checkbox";
import { TextInput } from "@/components/kotila/fields/text-input";
import { Hint } from "@/components/kotila/hint";
import { Notice } from "@/components/kotila/notice";
import { Segmented } from "@/components/kotila/segmented";
import { Sheet } from "@/components/kotila/sheet";
import { useDeleteFeedType, useSaveFeedType, type FeedType } from "@/hooks/queries/use-feed-types";
import { feedTypeCreateSchema } from "@/schemas/feed";
import { fieldErrors } from "@/schemas/field-errors";
import { parseNumber } from "@/utils/parse/parse-number";

const KINDS = [{ value: "starter", label: "Starter" }, { value: "grower", label: "Grower" }, { value: "finisher", label: "Finisher" }];

type Props = { feed?: FeedType; brand?: string; onSaved?: (feed: FeedType) => void; onDeleted?: () => void; onClose: () => void };

export function FeedTypeSheet({ feed, brand: startBrand, onSaved, onDeleted, onClose }: Props) {
  const [kind, setKind] = useState<string>(feed?.kind ?? "starter");
  const [brand, setBrand] = useState(feed?.brand ?? startBrand ?? "");
  const [kg, setKg] = useState(String(feed?.kgPerBag ?? 25));
  const [active, setActive] = useState(feed?.active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);
  const save = useSaveFeedType();
  const remove = useDeleteFeedType();
  const used = (feed?.uses ?? 0) > 0;

  const submit = () => {
    const result = feedTypeCreateSchema.safeParse({ kind, brand, kgPerBag: parseNumber(kg) ?? undefined });
    if (!result.success) return setErrors(fieldErrors(result.error));
    save.mutate({ id: feed?.id, ...result.data, ...(feed ? { active } : {}) }, { onSuccess: (row) => (onSaved?.(row), onClose()) });
  };

  const deleteButton = feed ? (
    used ? (
      <Hint message={`On ${feed.uses} ${feed.uses === 1 ? "record" : "records"}, so it can't be deleted. Untick Still bought to hide it.`}>
        <span tabIndex={0} className="inline-flex outline-none focus-visible:shadow-focus max-sm:w-full">
          <Button variant="danger" disabled className="max-sm:w-full">Delete feed</Button>
        </span>
      </Hint>
    ) : (
      <Button variant="danger" onClick={() => (confirming ? remove.mutate(feed.id, { onSuccess: () => (onDeleted?.(), onClose()) }) : setConfirming(true))} disabled={remove.isPending}>
        {confirming ? "Yes, delete it" : "Delete feed"}
      </Button>
    )
  ) : null;

  return (
    <Sheet title={feed ? "Change feed" : "Add a feed"} description="Feeds show in feed purchases and the daily log." onClose={onClose}
      footer={<>{deleteButton}<Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" disabled={save.isPending} onClick={submit}>{feed ? "Save feed" : "Add feed"}</Button></>}>
      {save.error ? <Notice tone="alert" compact>{save.error.message}</Notice> : null}
      {remove.error ? <Notice tone="alert" compact>{remove.error.message}</Notice> : null}
      {confirming ? <Notice tone="warning" compact>Delete {feed?.brand} for good? Tap Yes, delete it to confirm.</Notice> : null}
      <Segmented label="Stage" options={KINDS} value={kind} onChange={setKind} />
      <TextInput label="Brand" required value={brand} onChange={setBrand} placeholder="e.g. Ultima" error={errors.brand} />
      <TextInput label="Weight per bag" suffix="kg" inputMode="decimal" value={kg} onChange={setKg} error={errors.kgPerBag} info="Used to turn bags into kilograms for stock and feed use." />
      {feed ? <Checkbox label="Still bought (untick to take it off the lists; old records keep it)" checked={active} onChange={setActive} /> : null}
    </Sheet>
  );
}
