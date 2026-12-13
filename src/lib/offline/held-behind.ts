// Why a waiting entry can't go yet: an earlier entry for the same record was turned down or clashed, and is still here
import type { OutboxItem } from "@/lib/offline/outbox-types";

export function heldBehind(item: OutboxItem, items: OutboxItem[]): "rejected" | "conflict" | null {
  if (item.status !== "pending") return null;
  const earlier = items.find((i) => i.clientId === item.clientId && i.order < item.order && (i.status === "rejected" || i.status === "conflict"));
  if (!earlier) return null;
  return earlier.status === "rejected" ? "rejected" : "conflict";
}
