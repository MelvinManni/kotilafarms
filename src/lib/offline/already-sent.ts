// The turn-down for a change the server can no longer take through the outbox
export const ALREADY_SENT = {
  code: "ALREADY_SENT",
  message: "This entry is already on its way, so this change can't be added. Once it has arrived, open it and change it there.",
} as const;
