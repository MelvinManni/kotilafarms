// Look people up for sign-in and for the periodic role/active refresh
import "server-only";
import { eq, sql } from "drizzle-orm";
import { users } from "@/db/schema";
import type { Executor } from "@/db";
import { hashPassword, verifyPassword } from "@/server/password";
import type { SessionUser } from "@/types/session";

// Made once, so a miss costs the same hash check as a wrong password
let dummyHash: Promise<string> | undefined;
const missHash = () =>
  (dummyHash ??= hashPassword("no-such-account-0000-0000").catch((error: unknown) => {
    dummyHash = undefined;
    throw error;
  }));

// Build the dummy hash at start-up, so the first unknown-email try after a restart isn't the slow one
export function warmDummyHash(): Promise<string> {
  return missHash();
}

// The person, if the email and password match an active account
export async function checkCredentials(db: Executor, email: string, password: string): Promise<SessionUser | null> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(sql`lower(${users.email})`, email.trim().toLowerCase()));
  // Unknown or deactivated: still check a hash, so the answer time doesn't say which emails exist
  if (!user || !user.active) {
    await verifyPassword(await missHash(), password);
    return null;
  }
  if (!(await verifyPassword(user.passwordHash, password))) return null;
  await db.update(users).set({ lastActiveAt: new Date() }).where(eq(users.id, user.id));
  return { id: user.id, name: user.name, email: user.email, role: user.role, mustChangePassword: user.mustChangePassword };
}

export async function currentStatus(db: Executor, id: string) {
  const [user] = await db
    .select({ role: users.role, active: users.active, name: users.name, mustChangePassword: users.mustChangePassword, tokensValidAfter: users.tokensValidAfter })
    .from(users)
    .where(eq(users.id, id));
  return user ?? null;
}
