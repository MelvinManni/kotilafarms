"use client";
// Change the next new Set's number; never onto or below a number in use
import { useState } from "react";
import { Button } from "@/components/kotila/button";
import { TextInput } from "@/components/kotila/fields/text-input";
import { Notice } from "@/components/kotila/notice";
import { Sheet } from "@/components/kotila/sheet";
import { useChangeNextSetNumber } from "@/hooks/queries/use-next-set-number";
import { setNumberSchema } from "@/schemas/set";
import type { NextSetNumber } from "@/types/sets";
import { parseNumber } from "@/utils/parse/parse-number";

export function NextSetNumberSheet({ current, onClose }: { current: NextSetNumber; onClose: () => void }) {
  const [text, setText] = useState(String(current.next));
  const save = useChangeNextSetNumber();
  const value = parseNumber(text);
  const checked = setNumberSchema.safeParse({ number: value ?? undefined });
  const tooLow = value !== null && value < current.lowest;
  const error = text.trim() === "" ? undefined : tooLow ? `Set ${current.lowest - 1} already exists. Use ${current.lowest} or more.` : checked.success ? undefined : checked.error.issues[0]?.message;
  const ready = checked.success && !tooLow && value !== current.next;
  return (
    <Sheet
      title="Change the next Set number"
      description="Only new Sets get it. Sets you already have keep their numbers."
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
      <TextInput label="Next Set number" value={text} onChange={setText} inputMode="numeric" error={error} hint={`${current.lowest} or more.`} />
    </Sheet>
  );
}
