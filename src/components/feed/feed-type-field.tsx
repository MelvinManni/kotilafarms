"use client";
// Pick a feed by typing or tapping; add a new one or change the picked one without leaving the form
import { useId, useState } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { ChevronDownIcon } from "lucide-react";
import { Button } from "@/components/kotila/button";
import { Field } from "@/components/kotila/fields/field";
import { inputClasses } from "@/components/kotila/fields/input-classes";
import { IconButton } from "@/components/kotila/icon-button";
import { FeedTypeSheet } from "@/components/settings/feed-type-sheet";
import { useOnline } from "@/hooks/use-online";
import type { FeedType } from "@/hooks/queries/use-feed-types";
import { useCurrentUser } from "@/lib/auth/current-user";
import { OWNER_MANAGER } from "@/lib/auth/roles";
import { cn } from "@/utils/cn";
import { feedName } from "@/utils/format/feed-name";

type Props = { label?: string; feeds: FeedType[]; value: string | null; onChange: (id: string) => void; required?: boolean; optional?: boolean; error?: string; hint?: string };

type Sheet = { feed?: FeedType; brand?: string } | null;

export function FeedTypeField({ label = "Feed type", feeds, value, onChange, required, optional, error, hint }: Props) {
  const id = useId();
  const online = useOnline();
  const canManage = (OWNER_MANAGER as readonly string[]).includes(useCurrentUser().role);
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const picked = feeds.find((f) => f.id === value) ?? null;
  const editable = canManage && online;
  const why = !canManage ? "Ask a manager to add or change feeds." : !online ? "Adding or changing a feed needs a connection." : undefined;
  const startAdd = () => (setOpen(false), setSheet({ brand: picked && typed === feedName(picked) ? "" : typed.trim() }));

  return (
    <Field label={label} required={required} optional={optional} error={error} hint={hint ?? why} htmlFor={id} messageId={`${id}-message`}>
      <div className="flex items-center gap-2">
        <Combobox.Root<FeedType>
          items={feeds}
          value={picked}
          onValueChange={(f) => f && onChange(f.id)}
          itemToStringLabel={feedName}
          isItemEqualToValue={(a, b) => a.id === b.id}
          open={open}
          onOpenChange={setOpen}
          onInputValueChange={setTyped}
          openOnInputClick
          autoHighlight
        >
          <div className="relative min-w-0 flex-1">
            <Combobox.Input
              id={id}
              placeholder={feeds.length ? "Type or choose the feed" : "No feeds yet"}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${id}-message`}
              className={cn(inputClasses, "pr-12 outline-none")}
            />
            <Combobox.Trigger aria-label="Show every feed" className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center border-0 bg-transparent text-fg-secondary">
              <ChevronDownIcon className="size-5" aria-hidden />
            </Combobox.Trigger>
          </div>
          <Combobox.Portal>
            <Combobox.Positioner sideOffset={6} align="start" className="isolate z-50">
              <Combobox.Popup className="max-h-(--available-height) w-(--anchor-width) min-w-64 overflow-y-auto rounded-xl bg-popover p-1 text-popover-foreground shadow-float outline-none">
                <Combobox.Empty className="px-3 py-3 font-reading text-body-dense text-fg-secondary empty:hidden">{typed ? `No feed matches "${typed}".` : "No feeds yet."}</Combobox.Empty>
                <Combobox.List>
                  {(f: FeedType) => (
                    <Combobox.Item key={f.id} value={f} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-label font-medium text-foreground outline-none select-none data-highlighted:bg-surface-hover">
                      <span className="truncate">{feedName(f)}</span>
                      <span className="shrink-0 text-caption text-fg-secondary">{f.kgPerBag} kg bag</span>
                    </Combobox.Item>
                  )}
                </Combobox.List>
                {editable ? (
                  <div className="mt-1 border-t border-border-soft pt-1">
                    <Button variant="quiet" icon="plus" full className="justify-start" onClick={startAdd}>
                      {typed.trim() && !feeds.some((f) => feedName(f) === typed) ? `Add "${typed.trim()}" as a feed` : "Add a new feed type"}
                    </Button>
                  </div>
                ) : null}
              </Combobox.Popup>
            </Combobox.Positioner>
          </Combobox.Portal>
        </Combobox.Root>
        {editable && picked ? <IconButton icon="edit" label={`Change ${feedName(picked)}`} tooltip="Change or delete this feed" onClick={() => setSheet({ feed: picked })} /> : null}
        {editable && !picked ? <IconButton icon="plus" label="Add a new feed type" onClick={() => setSheet({ brand: typed.trim() })} /> : null}
      </div>
      {sheet ? <FeedTypeSheet feed={sheet.feed} brand={sheet.brand} onSaved={(f) => onChange(f.id)} onDeleted={() => onChange("")} onClose={() => setSheet(null)} /> : null}
    </Field>
  );
}
