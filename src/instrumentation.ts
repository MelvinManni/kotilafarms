// Runs once when the server starts: fail fast on bad env, set up the database in the container, start the 6pm reminder, warm the dummy password hash
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { env } = await import("@/lib/env");
  env();
  const { dbOnStart } = await import("@/server/db-on-start");
  await dbOnStart();
  const { startReminderTimer } = await import("@/server/reminder-timer");
  startReminderTimer();
  const { warmDummyHash } = await import("@/server/services/sign-in");
  warmDummyHash().catch((error: unknown) => console.error(`Could not warm the dummy password hash: ${error instanceof Error ? error.message : String(error)}`));
}
