// NextAuth v4: email + password, JWT sessions with id and role; role, active and the cut-off re-read every 5 minutes
import "server-only";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { THIRTY_DAYS } from "@/constants/session";
import { env } from "@/lib/env";
import { signInSchema } from "@/schemas/auth";
import { recordAuthEvent } from "@/server/auth-events";
import { clientIp } from "@/server/client-ip";
import { getDb } from "@/server/db";
import { ApiError } from "@/server/errors";
import { attemptSignIn } from "@/server/services/sign-in-attempt";
import { currentStatus } from "@/server/services/sign-in";
import { issuedBeforeCutoff } from "@/server/token-cutoff";

const REFRESH_MS = 5 * 60 * 1000;

export function authOptions(): NextAuthOptions {
  return {
    secret: env().NEXTAUTH_SECRET,
    session: { strategy: "jwt", maxAge: THIRTY_DAYS, updateAge: 24 * 60 * 60 },
    pages: { signIn: "/sign-in" },
    providers: [
      CredentialsProvider({
        name: "Email and password",
        credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
        async authorize(raw, req) {
          const parsed = signInSchema.safeParse(raw);
          if (!parsed.success) return null;
          // The sign-in page shows its own words for "rate_limited" and "db_unavailable"; nothing else ever reaches the url
          return attemptSignIn(getDb(), parsed.data, clientIp(req?.headers ?? {})).catch((error: unknown) => {
            if (error instanceof ApiError && (error.status === 429 || error.status === 503)) throw new Error(error.code);
            console.error("Sign-in failed:", error);
            throw new Error("db_unavailable");
          });
        },
      }),
    ],
    callbacks: {
      async jwt({ token, user, trigger }) {
        // A phone app token is never a browser session: an empty token signs nobody in
        if (token.kind === "phone") return {};
        // signedInAt stays fixed; NextAuth renews iat each time it rewrites the cookie
        if (user) return { ...token, id: user.id, role: user.role, active: true, mustChangePassword: Boolean(user.mustChangePassword), checkedAt: Date.now(), signedInAt: Math.floor(Date.now() / 1000) };
        // "update" comes right after a password change, so the gate lifts at once
        if (token.id && (trigger === "update" || Date.now() - (token.checkedAt ?? 0) > REFRESH_MS)) {
          const status = await currentStatus(getDb(), token.id);
          // Deactivation, a password change or a reset ends sessions that began before it
          if (status && issuedBeforeCutoff(token.signedInAt, status.tokensValidAfter)) return {};
          return { ...token, role: status?.role, name: status?.name ?? token.name, active: Boolean(status?.active), mustChangePassword: Boolean(status?.mustChangePassword), checkedAt: Date.now() };
        }
        return token;
      },
      async session({ session, token }) {
        if (!token.id || !token.role || token.active === false) return { ...session, user: undefined as never };
        session.user = { id: token.id, name: token.name ?? "", email: token.email ?? "", role: token.role, mustChangePassword: Boolean(token.mustChangePassword) };
        return session;
      },
    },
    events: {
      async signOut({ token }) {
        if (token?.email) await recordAuthEvent(getDb(), { kind: "sign_out", email: token.email, userId: token.id });
      },
    },
  };
}
