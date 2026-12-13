// Phone app sign-in: a 30-day token sent as "Authorization: Bearer", checked against the person's row on every request
import "server-only";
import { decode, encode, type JWT } from "next-auth/jwt";
import * as z from "zod/mini";
import type { Executor } from "@/db";
import { describeDbError } from "@/db/describe-db-error";
import { env } from "@/lib/env";
import type { MobileSignInInput } from "@/schemas/auth";
import { recordAuthEvent } from "@/server/auth-events";
import { ApiError } from "@/server/errors";
import { allowAttempt, clearAttempts } from "@/server/rate-limit";
import { checkCredentials, currentStatus } from "@/server/services/sign-in";
import type { SessionUser } from "@/types/session";

const THIRTY_DAYS = 30 * 24 * 60 * 60;
const BEARER = /^bearer(?:\s+(.*))?$/i;
const authorization = (headers: Headers) => headers.get("authorization")?.trim() ?? "";

// Made like the web session token, so the same secret reads both
export function issueMobileToken(user: SessionUser): Promise<string> {
  const token = { id: user.id, role: user.role, active: true, mustChangePassword: Boolean(user.mustChangePassword), name: user.name, email: user.email, checkedAt: Date.now() };
  return encode({ token, secret: env().NEXTAUTH_SECRET, maxAge: THIRTY_DAYS });
}

// True when the request says "Authorization: Bearer …" (the phone app); then the cookie is never read
export function hasBearer(headers: Headers): boolean {
  return BEARER.test(authorization(headers));
}

// The token from "Authorization: Bearer <token>"; null when missing, tampered with or expired
export async function readBearer(headers: Headers): Promise<JWT | null> {
  const raw = BEARER.exec(authorization(headers))?.[1]?.trim();
  if (!raw) return null;
  return decode({ token: raw, secret: env().NEXTAUTH_SECRET }).catch(() => null);
}

// The person behind a bearer token, read fresh each time: missing or deactivated people get null (401)
export async function sessionFromBearer(db: Executor, headers: Headers): Promise<SessionUser | null> {
  const token = await readBearer(headers);
  const id = z.guid().safeParse(token?.id);
  if (!token || !id.success) return null;
  const status = await currentStatus(db, id.data);
  if (!status?.active) return null;
  // Emails can't be changed in the app, so the token's email is still the row's
  return { id: id.data, name: status.name, email: token.email ?? "", role: status.role, mustChangePassword: status.mustChangePassword };
}

// Same checks as the web sign-in (limit per email + IP, password, activity log), then a token
export async function signInForPhone(db: Executor, input: MobileSignInInput, ip: string) {
  const key = `${input.email.toLowerCase()}|${ip}`;
  if (!allowAttempt(key)) throw new ApiError(429, "rate_limited", "Too many tries. Wait 15 minutes, then try again.");
  const user = await checkCredentials(db, input.email, input.password).catch((error: unknown) => {
    // Log the real reason; the phone only gets "db_unavailable", never the query
    console.error(`Phone sign-in could not read the database: ${describeDbError(error)}`);
    throw new ApiError(503, "db_unavailable", "Sign-in isn't working right now: the app can't reach its database. Try again in a few minutes.");
  });
  if (user) clearAttempts(key);
  await recordAuthEvent(db, { kind: user ? "sign_in" : "sign_in_failed", email: input.email, userId: user?.id, ip });
  if (!user) throw new ApiError(401, "unauthorized", "Email or password is wrong.");
  const { id, name, email, role } = user;
  return { token: await issueMobileToken(user), user: { id, name, email, role, mustChangePassword: Boolean(user.mustChangePassword) } };
}
