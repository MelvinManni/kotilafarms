"use client";
// Entries of some kinds saved on this phone that haven't reached the farm records yet
import { Panel } from "@/components/kotila/panel";
import { Tag } from "@/components/kotila/tag";
import { useSets } from "@/hooks/queries/use-sets";
import { unsent, useOutboxItems } from "@/hooks/use-outbox-items";
import { useCurrentUser } from "@/lib/auth/current-user";
import { describeItem } from "@/lib/offline/describe-item";
import type { MutationType } from "@/schemas/sync";

export function OnThisPhone({ types }: { types: MutationType[] }) {
  const items = unsent(useOutboxItems(useCurrentUser().id)).filter((i) => types.includes(i.type));
  const sets = useSets();
  if (!items.length) return null;
  const setNumber = (id: string) => sets.data?.find((s) => s.id === id)?.number;
  return (
    <Panel title="On this phone" subtitle="Saved here. They send by themselves when there's signal.">
      {items.map((i) => (
        <div key={i.mutationId} className="flex items-center justify-between gap-3 border-t border-border-soft py-2.5 first:border-t-0">
          <span className="text-body">{describeItem(i, setNumber)}</span>
          <Tag dot tone="warning">{i.status === "sending" ? "Sending" : "On this phone"}</Tag>
        </div>
      ))}
    </Panel>
  );
}
