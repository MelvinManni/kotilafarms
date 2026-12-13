// Phone app sign-in: a token on the right password, 401 on a wrong one, 429 after five tries, every try logged
import { eq } from "drizzle-orm";
import { decode } from "next-auth/jwt";
import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/mobile/sign-in/route";
import type { Tx } from "@/db";
import { authEvents, users } from "@/db/schema";
import { hashPassword } from "@/server/password";
import { withApi } from "@test/api/with-api";
import { makePerson } from "@test/db/people";

const SECRET = vi.hoisted(() => "mobile-sign-in-test-secret-0123456789abcdef");
vi.mock("@/lib/env", () => ({ env: () => ({ NEXTAUTH_SECRET: SECRET }) }));

async function personWithPassword(tx: Tx, password: string, extra: Partial<typeof users.$inferInsert> = {}) {
  const person = await makePerson(tx, "manager", "Adaeze Nwankwo");
  await tx.update(users).set({ passwordHash: await hashPassword(password), ...extra }).where(eq(users.id, person.id));
  return person;
}

async function signIn(body: unknown, ip: string) {
  const req = new Request("http://test.local/api/mobile/sign-in", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `${ip}, 10.0.0.1` }, body: JSON.stringify(body) });
  const res = await POST(req, undefined);
  return { status: res.status, body: await res.json() };
}

describe("phone app sign-in API", () => {
  it("gives a 30-day token for the person and logs the sign-in", async () => {
    await withApi(async (tx) => {
      const me = await personWithPassword(tx, "right-password-1");
      const res = await signIn({ email: me.email.toUpperCase(), password: "right-password-1", deviceName: "Chinedu's Tecno" }, "41.58.0.1");
      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({ id: me.id, name: "Adaeze Nwankwo", email: me.email, role: "manager", mustChangePassword: false });
      const token = await decode({ token: res.body.token, secret: SECRET });
      expect(token).toMatchObject({ id: me.id, role: "manager", active: true, mustChangePassword: false, email: me.email });
      expect(Number(token!.exp) - Number(token!.iat)).toBe(30 * 24 * 60 * 60);
      const events = await tx.select().from(authEvents).where(eq(authEvents.userId, me.id));
      expect(events.map((e) => [e.kind, e.ip])).toEqual([["sign_in", "41.58.0.1"]]);
    });
  });

  it("still signs in someone with an app-made password, and says so", async () => {
    await withApi(async (tx) => {
      const me = await personWithPassword(tx, "AAAA-BBBB-CCCC-DDDD", { mustChangePassword: true });
      const res = await signIn({ email: me.email, password: "AAAA-BBBB-CCCC-DDDD" }, "41.58.0.2");
      expect(res.status).toBe(200);
      expect(res.body.user.mustChangePassword).toBe(true);
    });
  });

  it("answers 401 for a wrong password or a deactivated person, and logs the failure", async () => {
    await withApi(async (tx) => {
      const me = await personWithPassword(tx, "right-password-1");
      const wrong = await signIn({ email: me.email, password: "wrong-password" }, "41.58.0.3");
      expect(wrong).toEqual({ status: 401, body: { error: { code: "unauthorized", message: "Email or password is wrong." } } });
      const gone = await personWithPassword(tx, "right-password-1", { active: false });
      expect((await signIn({ email: gone.email, password: "right-password-1" }, "41.58.0.3")).status).toBe(401);
      const events = await tx.select().from(authEvents).where(eq(authEvents.userId, me.id));
      expect(events.map((e) => e.kind)).toEqual(["sign_in_failed"]);
    });
  });

  it("refuses a missing password before checking anything", async () => {
    await withApi(async () => {
      const res = await signIn({ email: "someone@example.com", password: "" }, "41.58.0.4");
      expect(res.status).toBe(422);
      expect(res.body.error.message).toBe("Enter your password.");
    });
  });

  it("answers 429 on the sixth try from one email and IP, even with the right password", async () => {
    await withApi(async (tx) => {
      const me = await personWithPassword(tx, "right-password-1");
      for (let i = 0; i < 5; i++) expect((await signIn({ email: me.email, password: "wrong-password" }, "41.58.0.5")).status).toBe(401);
      const sixth = await signIn({ email: me.email, password: "right-password-1" }, "41.58.0.5");
      expect(sixth).toEqual({ status: 429, body: { error: { code: "rate_limited", message: "Too many tries. Wait 15 minutes, then try again." } } });
      // Another IP has its own count
      expect((await signIn({ email: me.email, password: "right-password-1" }, "41.58.0.6")).status).toBe(200);
    });
  });
});
