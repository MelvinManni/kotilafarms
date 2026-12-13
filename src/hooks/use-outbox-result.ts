"use client";
// What a form does after saving through the outbox: close when sent, say "saved on this phone" with no signal, explain a turn-down
import { useState } from "react";
import { removeItem } from "@/lib/offline/outbox";
import type { Submitted } from "@/lib/offline/submit";

export function useOutboxResult(onClose: () => void) {
  const [rejected, setRejected] = useState<string | null>(null);
  const [onPhone, setOnPhone] = useState(false);
  const handle = async ({ item, state }: Submitted) => {
    if (state === "on-phone") return setOnPhone(true);
    if (state !== "rejected") return onClose();
    // Turned down: say why here and drop it, so the fixed one replaces it
    setRejected(item.error?.message ?? "The farm records turned this down.");
    await removeItem(item.mutationId);
  };
  return { rejected, onPhone, handle, clear: () => setRejected(null) };
}
