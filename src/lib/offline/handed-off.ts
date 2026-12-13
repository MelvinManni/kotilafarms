// Has this entry ever left the phone? Then the server may already hold its mutationId, so its payload must never change
import type { OutboxItem } from "@/lib/offline/outbox-types";

// Entries saved before the flag existed: anything tried once, or past "pending", counts as handed off
export const wasHandedOff = (item: OutboxItem): boolean => item.handedOff ?? (item.status !== "pending" || item.attempts > 0);
