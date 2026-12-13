"use client";
// Record a feed purchase in a sheet; it saves through the outbox, so it works with no signal
import { useState } from "react";
import { checkFeedPurchase, emptyFeedPurchase } from "@/components/feed/feed-purchase-form";
import { FeedPurchaseFields } from "@/components/feed/feed-purchase-fields";
import { Button } from "@/components/kotila/button";
import { Notice } from "@/components/kotila/notice";
import { Sheet } from "@/components/kotila/sheet";
import { SavedOnPhone } from "@/components/offline/saved-on-phone";
import { FARM_TIMEZONE } from "@/constants/farm";
import { useAddFeedPurchase } from "@/hooks/queries/use-feed";
import { useFeedTypes } from "@/hooks/queries/use-feed-types";
import { useSets } from "@/hooks/queries/use-sets";
import { useOutboxResult } from "@/hooks/use-outbox-result";
import { todayInZone } from "@/utils/dates/today-in-zone";
import { bags } from "@/utils/format/bags";
import { feedName } from "@/utils/format/feed-name";

export function FeedPurchaseSheet({ onClose }: { onClose: () => void }) {
  const types = useFeedTypes();
  const sets = useSets();
  const add = useAddFeedPurchase();
  const saved = useOutboxResult(onClose);
  // Fixed per open form, so a double tap or retry records it once
  const [clientId] = useState(() => crypto.randomUUID());
  const [values, setValues] = useState(() => emptyFeedPurchase(todayInZone(FARM_TIMEZONE)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const error = saved.rejected ?? add.error?.message ?? null;
  const chosen = types.data?.find((t) => t.id === values.feedTypeId);

  const save = async () => {
    const check = checkFeedPurchase(values, clientId);
    setErrors(check.errors);
    if (!check.body) return;
    saved.clear();
    await saved.handle(await add.mutateAsync(check.body));
  };

  return (
    <Sheet wide title="Record a feed purchase" description="Only the feed, the bags and their cost, the day and the Set are needed." onClose={onClose}
      footer={saved.onPhone ? null : <><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" onClick={save} disabled={add.isPending || !types.data}>{add.isPending ? "Saving…" : "Save purchase"}</Button></>}>
      {saved.onPhone ? (
        <SavedOnPhone what={chosen && values.amounts.quantity ? `${bags(values.amounts.quantity)} of ${feedName(chosen)}` : "the feed purchase"} more={{ label: "Close", onClick: onClose }} />
      ) : (
        <>
          {error ? <Notice tone="alert" compact>{error}</Notice> : null}
          <FeedPurchaseFields value={values} onChange={setValues} errors={errors} sets={sets.data ?? []} feedTypes={types.data ?? []} />
        </>
      )}
    </Sheet>
  );
}
