// Phone app tokens: 30 days, sent as "Authorization: Bearer", checked against the person's row on every request
import "server-only";
import { decode, encode, type JWT } from "next-auth/jwt";
import * as z from "zod/mini";
import { THIRTY_DAYS } from "@/constants/session";
import type { Executor } from "@/db";
import { env } from "@/lib/env";
import { currentStatus } from "@/server/services/sign-in";
import { issuedBeforeCutoff } from "@/server/token-cutoff";
import type { SessionUser } from "@/types/session";

const BEARER = /^bearer(?:\s+(.*))?$/i;
const authorization = (headers: Headers) => headers.get("authorization")?.trim() ?? "";

// Made like the web session token and read with the same secret; "kind" keeps the two apart
export function issueMobileToken(user: SessionUser): Promise<string> {
  const token = { kind: "phone" as const, id: user.id, role: user.role, active: true, mustChangePassword: Boolean(user.mustChangePassword), name: user.name, email: user.email, checkedAt: Date.now() };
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

// The person behind a phone token, read fresh each time: null (401) for a web token, a missing or deactivated person, or a token from before their cut-off
export async function sessionFromBearer(db: Executor, headers: Headers): Promise<SessionUser | null> {
  const token = await readBearer(headers);
  if (token?.kind !== "phone") return null;
  const id = z.guid().safeParse(token.id);
  if (!id.success) return null;
  const status = await currentStatus(db, id.data);
  if (!status?.active || issuedBeforeCutoff(token.iat, status.tokensValidAfter)) return null;
  // Emails can't be changed in the app, so the token's email is still the row's
  return { id: id.data, name: status.name, email: token.email ?? "", role: status.role, mustChangePassword: status.mustChangePassword };
}
