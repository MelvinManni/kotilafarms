// Phone app tokens on a real route: read through the real session guard, checked against the person's row every time
import { eq } from "drizzle-orm";
import { encode } from "next-auth/jwt";
import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/today/route";
import { users } from "@/db/schema";
import { issueMobileToken } from "@/server/mobile-token";
import { withApi } from "@test/api/with-api";
import { readyFarm } from "@test/db/farm";
import type { SessionUser } from "@/types/session";

const SECRET = vi.hoisted(() => "bearer-session-test-secret-0123456789abcdef");
// What the request carries: its headers (for next/headers) and the web cookie session, if any
const request = vi.hoisted(() => ({ headers: new Headers(), cookieUser: null as SessionUser | null }));

// The db tests stand in a fake session guard; these tests need the real one
vi.unmock("@/server/auth");
vi.mock("@/lib/env", () => ({ env: () => ({ NEXTAUTH_SECRET: SECRET }) }));
vi.mock("next/headers", () => ({ headers: async () => request.headers }));
vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("next-auth", () => ({ getServerSession: async () => (request.cookieUser ? { user: request.cookieUser } : null) }));

async function today(authorization?: string, cookieUser: SessionUser | null = null) {
  const req = new Request("http://test.local/api/today", { headers: authorization ? { authorization } : {} });
  request.headers = req.headers;
  request.cookieUser = cookieUser;
  const res = await GET(req, undefined);
  return { status: res.status, body: await res.json() };
}

describe("bearer tokens on /api/today", () => {
  it("gives an owner the money and a recorder none", async () => {
    await withApi(async (tx) => {
      const { owner, recorder } = await readyFarm(tx);
      const asOwner = await today(`Bearer ${await issueMobileToken(owner)}`);
      expect(asOwner.status).toBe(200);
      expect(asOwner.body.owed).toMatchObject({ buyers: 0 });
      const asRecorder = await today(`bearer ${await issueMobileToken(recorder)}`);
      expect(asRecorder.status).toBe(200);
      expect(asRecorder.body.missed).toEqual([]);
      expect(asRecorder.body.owed).toBeUndefined();
    });
  });

  it("follows the person's row, not the token: a new role counts at once, deactivation is a 401", async () => {
    await withApi(async (tx) => {
      const { owner } = await readyFarm(tx);
      const token = `Bearer ${await issueMobileToken(owner)}`;
      await tx.update(users).set({ role: "recorder" }).where(eq(users.id, owner.id));
      expect((await today(token)).body.owed).toBeUndefined();
      await tx.update(users).set({ active: false }).where(eq(users.id, owner.id));
      expect(await today(token)).toEqual({ status: 401, body: { error: { code: "unauthorized", message: "Sign in to do this." } } });
    });
  });

  it("keeps the first-password gate", async () => {
    await withApi(async (tx) => {
      const { recorder } = await readyFarm(tx);
      await tx.update(users).set({ mustChangePassword: true }).where(eq(users.id, recorder.id));
      const res = await today(`Bearer ${await issueMobileToken(recorder)}`);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("password_change_required");
    });
  });

  it("answers 401 for a garbage, expired, empty or wrongly signed token", async () => {
    await withApi(async (tx) => {
      const { owner } = await readyFarm(tx);
      const claims = { id: owner.id, role: owner.role, email: owner.email };
      const expired = await encode({ token: claims, secret: SECRET, maxAge: -60 });
      const otherSecret = await encode({ token: claims, secret: "some-other-secret-0123456789abcdefghij" });
      for (const header of ["Bearer not-a-token", `Bearer ${expired}`, "Bearer", `Bearer ${otherSecret}`]) {
        expect((await today(header)).status).toBe(401);
      }
    });
  });

  it("never falls back to the cookie when a bearer token is bad, and leaves cookie sign-in alone otherwise", async () => {
    await withApi(async (tx) => {
      const { owner } = await readyFarm(tx);
      expect((await today("Bearer not-a-token", owner)).status).toBe(401);
      expect((await today(undefined, owner)).status).toBe(200);
      // Basic auth from a proxy in front of the site isn't a phone token
      expect((await today("Basic dXNlcjpwYXNz", owner)).status).toBe(200);
      expect((await today(undefined, null)).status).toBe(401);
    });
  });
});
