// Browser sessions: the web sign-in shares the phone's limits, phone tokens never act as cookies, and a cut-off ends older sessions
import { eq } from "drizzle-orm";
import type { JWT } from "next-auth/jwt";
import type { CredentialsConfig } from "next-auth/providers/credentials";
import { describe, expect, it, vi } from "vitest";
import { authEvents, users } from "@/db/schema";
import { authOptions } from "@/server/auth-options";
import { hashPassword } from "@/server/password";
import { changePassword } from "@/server/services/password";
import { attemptSignIn } from "@/server/services/sign-in-attempt";
import { checkCredentials } from "@/server/services/sign-in";
import { updateUser } from "@/server/services/users";
import { withApi } from "@test/api/with-api";
import { readyFarm } from "@test/db/farm";

vi.mock("@/lib/env", () => ({ env: () => ({ NEXTAUTH_SECRET: "auth-options-test-secret-0123456789abcdef" }) }));
vi.mock("@/server/services/sign-in", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/services/sign-in")>();
  return { ...original, checkCredentials: vi.fn(original.checkCredentials) };
});
vi.mock("@/server/services/sign-in-attempt", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/services/sign-in-attempt")>();
  return { ...original, attemptSignIn: vi.fn(original.attemptSignIn) };
});

const nowSeconds = () => Math.floor(Date.now() / 1000);
const jwt = (token: JWT, extra: { user?: unknown; trigger?: "update" } = {}) => authOptions().callbacks!.jwt!({ token, ...extra } as never);
const session = (token: JWT) => authOptions().callbacks!.session!({ session: { expires: "" }, token } as never);
// CredentialsProvider keeps our authorize under "options"
const authorize = (body: Record<string, string>, forwardedFor: string) => {
  const provider = authOptions().providers[0] as unknown as { options: Pick<CredentialsConfig, "authorize"> };
  return provider.options.authorize(body, { headers: { "x-forwarded-for": forwardedFor } });
};

describe("web sign-in (authorize)", () => {
  it("signs in on the right password and logs the proxy's address, not the made-up first hop", async () => {
    await withApi(async (tx) => {
      const { manager } = await readyFarm(tx);
      await tx.update(users).set({ passwordHash: await hashPassword("right-password-1") }).where(eq(users.id, manager.id));
      expect(await authorize({ email: manager.email, password: "right-password-1" }, "6.6.6.6, 41.60.0.1")).toMatchObject({ id: manager.id });
      expect(await authorize({ email: manager.email, password: "x".repeat(201) }, "41.60.0.1")).toBeNull();
      const events = await tx.select().from(authEvents).where(eq(authEvents.userId, manager.id));
      expect(events.map((e) => [e.kind, e.ip])).toEqual([["sign_in", "41.60.0.1"]]);
    });
  });

  it("turns the shared limit and a database failure into the codes the sign-in page knows", async () => {
    await withApi(async (tx) => {
      const { manager } = await readyFarm(tx);
      await tx.update(users).set({ passwordHash: await hashPassword("right-password-1") }).where(eq(users.id, manager.id));
      for (let i = 0; i < 5; i++) expect(await authorize({ email: manager.email, password: "wrong-password" }, `${i}.0.0.1, 41.60.0.2`)).toBeNull();
      await expect(authorize({ email: manager.email, password: "right-password-1" }, "41.60.0.2")).rejects.toThrow(/^rate_limited$/);
      const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
      vi.mocked(checkCredentials).mockRejectedValueOnce(new Error("connect ECONNREFUSED"));
      await expect(authorize({ email: manager.email, password: "right-password-1" }, "41.60.0.3")).rejects.toThrow(/^db_unavailable$/);
      logged.mockRestore();
    });
  });

  it("turns any other thrown error into db_unavailable too, logging the real one instead of putting it in the url", async () => {
    await withApi(async (tx) => {
      const { manager } = await readyFarm(tx);
      const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
      vi.mocked(attemptSignIn).mockRejectedValueOnce(new Error("a raw bug, never meant for the sign-in page"));
      await expect(authorize({ email: manager.email, password: "right-password-1" }, "41.60.0.4")).rejects.toThrow(/^db_unavailable$/);
      expect(logged).toHaveBeenCalledWith("Sign-in failed:", expect.any(Error));
      logged.mockRestore();
    });
  });
});

describe("browser session token (jwt callback)", () => {
  it("marks when the session began and never sets a kind", async () => {
    await withApi(async (tx) => {
      const { manager } = await readyFarm(tx);
      const token = await jwt({ email: manager.email }, { user: { id: manager.id, role: "manager" } });
      expect(token.kind).toBeUndefined();
      expect(Math.abs(Number(token.signedInAt) - nowSeconds())).toBeLessThanOrEqual(1);
    });
  });

  it("empties a phone app token used as a cookie, so nobody is signed in", async () => {
    await withApi(async (tx) => {
      const { owner } = await readyFarm(tx);
      const token = await jwt({ kind: "phone", id: owner.id, role: "owner", active: true, email: owner.email, checkedAt: Date.now() });
      expect(token).toEqual({});
      expect((await session(token)).user).toBeUndefined();
    });
  });

  it("ends a session that began before a password change at the next check, and keeps the one that signed in after", async () => {
    await withApi(async (tx) => {
      const { recorder } = await readyFarm(tx);
      await tx.update(users).set({ passwordHash: await hashPassword("old-password-1") }).where(eq(users.id, recorder.id));
      const before: JWT = { id: recorder.id, role: "recorder", active: true, email: recorder.email, signedInAt: nowSeconds() - 60 };
      await changePassword(tx, recorder.id, { current: "old-password-1", password: "new-password-1", confirm: "new-password-1" });
      // Not checked again for 5 minutes, as before
      expect(await jwt({ ...before, checkedAt: Date.now() })).toMatchObject({ id: recorder.id });
      expect(await jwt({ ...before, checkedAt: 0 })).toEqual({});
      expect(await jwt(before, { trigger: "update" })).toEqual({});
      const after = await jwt({ ...before, signedInAt: nowSeconds(), checkedAt: 0 });
      expect(after).toMatchObject({ id: recorder.id, role: "recorder", active: true });
      expect((await session(after)).user).toMatchObject({ id: recorder.id });
    });
  });

  it("doesn't bring a session back when a deactivated person is reactivated", async () => {
    await withApi(async (tx) => {
      const { owner, recorder } = await readyFarm(tx);
      const before: JWT = { id: recorder.id, role: "recorder", active: true, email: recorder.email, signedInAt: nowSeconds() - 60, checkedAt: 0 };
      // Sessions from before this change, with no start time, carry on while there is no cut-off
      expect(await jwt({ ...before, signedInAt: undefined })).toMatchObject({ id: recorder.id, active: true });
      await updateUser(tx, recorder.id, { active: false }, owner);
      await updateUser(tx, recorder.id, { active: true }, owner);
      expect(await jwt(before)).toEqual({});
      expect(await jwt({ ...before, signedInAt: undefined })).toEqual({});
    });
  });
});
