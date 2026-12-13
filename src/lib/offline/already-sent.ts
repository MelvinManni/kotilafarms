// The turn-down for a change the server can no longer take through the outbox
export const ALREADY_SENT = {
  code: "ALREADY_SENT",
  message: "This entry was already sent, so this change wasn't saved. Open the saved entry to change it.",
} as const;
