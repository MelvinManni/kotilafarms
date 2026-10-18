"use client";
// Change one Set's number; refuses numbers below 1 or already used
import { useState } from "react";
import { Button } from "@/components/kotila/button";
import { TextInput } from "@/components/kotila/fields/text-input";
import { Notice } from "@/components/kotila/notice";
import { Sheet } from "@/components/kotila/sheet";
import { useChangeSetNumber } from "@/hooks/queries/use-sets";
import { setNumberSchema } from "@/schemas/set";
import type { SetSummary } from "@/types/sets";
import { parseNumber } from "@/utils/parse/parse-number";

export function SetNumberSheet({ set, taken, onClose }: { set: SetSummary; taken: number[]; onClose: () => void }) {
  const [text, setText] = useState(String(set.number));
  const save = useChangeSetNumber(set.id);
  const value = parseNumber(text);
  const checked = setNumberSchema.safeParse({ number: value ?? undefined });
  const clash = value !== null && value !== set.number && taken.includes(value);
  const error = text.trim() === "" ? undefined : clash ? `Set ${value} already exists. Pick another number.` : checked.success ? undefined : checked.error.issues[0]?.message;
  const ready = checked.success && !clash && value !== set.number;
  return (
    <Sheet
      title={`Change Set ${set.number}'s number`}
      description="Logs, sales, expenses and reports move with it."
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!ready || save.isPending} onClick={() => save.mutate({ number: value! }, { onSuccess: onClose })}>
            Save number
          </Button>
        </>
      }
    >
      {save.error ? <Notice tone="alert" compact>{save.error.message}</Notice> : null}
      <TextInput label="Set number" value={text} onChange={setText} inputMode="numeric" error={error} hint="1 or more, and not used by another Set." />
    </Sheet>
  );
}
