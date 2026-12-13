// One sign-in try for the web form and the phone app: limits, password check, activity log; then a phone token
import "server-only";
import type { Executor } from "@/db";
import { describeDbError } from "@/db/describe-db-error";
import type { MobileSignInInput, SignInInput } from "@/schemas/auth";
import { recordAuthEvent } from "@/server/auth-events";
import { ApiError } from "@/server/errors";
import { issueMobileToken } from "@/server/mobile-token";
import { allowSignIn, clearSignIn } from "@/server/rate-limit";
import { checkCredentials } from "@/server/services/sign-in";
import type { SessionUser } from "@/types/session";

// The person on the right password, null on a wrong one; 429 past the limits, 503 when the database can't be read
export async function attemptSignIn(db: Executor, input: SignInInput, ip: string): Promise<SessionUser | null> {
  if (!allowSignIn(input.email, ip)) throw new ApiError(429, "rate_limited", "Too many tries. Wait 15 minutes, then try again.");
  const user = await checkCredentials(db, input.email, input.password).catch((error: unknown) => {
    // Log the real reason; the person only gets "db_unavailable", never the query
    console.error(`Sign-in could not read the database: ${describeDbError(error)}`);
    throw new ApiError(503, "db_unavailable", "Sign-in isn't working right now: the app can't reach its database. Try again in a few minutes.");
  });
  if (user) clearSignIn(input.email, ip);
  await recordAuthEvent(db, { kind: user ? "sign_in" : "sign_in_failed", email: input.email, userId: user?.id, ip });
  return user;
}

// The phone app's sign-in: the same try as the web, then a 30-day token
export async function signInForPhone(db: Executor, input: MobileSignInInput, ip: string) {
  const user = await attemptSignIn(db, input, ip);
  if (!user) throw new ApiError(401, "unauthorized", "Email or password is wrong.");
  const { id, name, email, role } = user;
  return { token: await issueMobileToken(user), user: { id, name, email, role, mustChangePassword: Boolean(user.mustChangePassword) } };
}
