"use client";
// Confirm removing a farm loan or a repayment, with a reason kept in the history
import { useState } from "react";
import { Button } from "@/components/kotila/button";
import { TextInput } from "@/components/kotila/fields/text-input";
import { Notice } from "@/components/kotila/notice";
import { Sheet } from "@/components/kotila/sheet";

type Props = { title: string; description: string; confirm: string; pending: boolean; error: Error | null; onRemove: (reason: string) => void; onClose: () => void };

export function RemoveWithReasonSheet({ title, description, confirm, pending, error, onRemove, onClose }: Props) {
  const [reason, setReason] = useState("");
  return (
    <Sheet title={title} description={description} onClose={onClose}
      footer={<><Button onClick={onClose}>Keep it</Button><Button variant="danger" disabled={reason.trim().length < 3 || pending} onClick={() => onRemove(reason)}>{confirm}</Button></>}>
      {error ? <Notice tone="alert" compact>{error.message}</Notice> : null}
      <TextInput label="Why is it being removed?" required value={reason} onChange={setReason} placeholder="Entered twice" />
    </Sheet>
  );
}
