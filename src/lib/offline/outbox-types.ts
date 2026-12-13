// An entry waiting on this device to reach the farm records (docs/07-offline-sync.md › Outbox)
import type { MutationType } from "@/schemas/sync";

export type OutboxStatus = "pending" | "sending" | "sent" | "conflict" | "rejected";

export type OutboxItem = {
  mutationId: string;
  clientId: string;
  type: MutationType;
  payload: Record<string, unknown>;
  userId: string;
  createdAt: string;
  // Insertion order; createdAt alone can tie within one millisecond
  order: number;
  enteredOfflineAt?: string;
  status: OutboxStatus;
  attempts: number;
  nextAttemptAt: string;
  sendingSince?: string;
  serverId?: string;
  conflictId?: string;
  error?: { code: string; message: string };
  sentAt?: string;
  // Has left the phone at least once, so the server may already hold this mutationId (read through wasHandedOff)
  handedOff?: boolean;
  // A daily-log change made before this earlier change was confirmed: its baseVersion comes from the version the server gives that change
  follows?: string;
  // Set when claimed: the person's own earlier change this one fixes, so the server can judge it as part of that entry
  amends?: string;
  // Version the server gave this change
  serverVersion?: number;
};
