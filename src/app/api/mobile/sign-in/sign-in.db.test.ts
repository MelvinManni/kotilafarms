// Phone app sign-in: a token on the right password, the same 401 for any miss, limits per email + IP and per email, every try logged
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { decode } from "next-auth/jwt";
import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/mobile/sign-in/route";
import type { Tx } from "@/db";
import { authEvents, users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/server/password";
import { checkCredentials } from "@/server/services/sign-in";
import { withApi } from "@test/api/with-api";
import { makePerson } from "@test/db/people";

const SECRET = vi.hoisted(() => "mobile-sign-in-test-secret-0123456789abcdef");
vi.mock("@/lib/env", () => ({ env: () => ({ NEXTAUTH_SECRET: SECRET }) }));
// The real password check and lookup, watched so the tests can see them run or make them fail
vi.mock("@/server/password", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/password")>();
  return { ...original, verifyPassword: vi.fn(original.verifyPassword) };
});
vi.mock("@/server/services/sign-in", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/services/sign-in")>();
  return { ...original, checkCredentials: vi.fn(original.checkCredentials) };
});

const WRONG = { status: 401, body: { error: { code: "unauthorized", message: "Email or password is wrong." } } };
const LIMITED = { status: 429, body: { error: { code: "rate_limited", message: "Too many tries. Wait 15 minutes, then try again." } } };

async function personWithPassword(tx: Tx, password: string, extra: Partial<typeof users.$inferInsert> = {}) {
  const person = await makePerson(tx, "manager", "Adaeze Nwankwo");
  await tx.update(users).set({ passwordHash: await hashPassword(password), ...extra }).where(eq(users.id, person.id));
  return person;
}

// Each call makes up a different first hop, as an attacker would; only the last hop (the proxy's) counts
let spoof = 0;
async function signIn(body: unknown, ip: string) {
  spoof += 1;
  const headers = { "content-type": "application/json", "x-forwarded-for": `203.0.113.${spoof % 250}, ${ip}` };
  const res = await POST(new Request("http://test.local/api/mobile/sign-in", { method: "POST", headers, body: JSON.stringify(body) }), undefined);
  return { status: res.status, body: await res.json() };
}

describe("phone app sign-in API", () => {
  it("gives a 30-day phone token for the person and logs the sign-in with the proxy's address", async () => {
    await withApi(async (tx) => {
      const me = await personWithPassword(tx, "right-password-1");
      const res = await signIn({ email: me.email.toUpperCase(), password: "right-password-1", deviceName: "Chinedu's Tecno" }, "41.58.0.1");
      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({ id: me.id, name: "Adaeze Nwankwo", email: me.email, role: "manager", mustChangePassword: false });
      const token = await decode({ token: res.body.token, secret: SECRET });
      expect(token).toMatchObject({ kind: "phone", id: me.id, role: "manager", active: true, mustChangePassword: false, email: me.email });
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

  it("gives the same 401 for a wrong password, an unknown email and a deactivated person, and still checks a hash", async () => {
    await withApi(async (tx) => {
      const me = await personWithPassword(tx, "right-password-1");
      expect(await signIn({ email: me.email, password: "wrong-password" }, "41.58.0.3")).toEqual(WRONG);
      vi.mocked(verifyPassword).mockClear();
      expect(await signIn({ email: `nobody-${randomUUID()}@example.com`, password: "wrong-password" }, "41.58.0.3")).toEqual(WRONG);
      const gone = await personWithPassword(tx, "right-password-1", { active: false });
      expect(await signIn({ email: gone.email, password: "right-password-1" }, "41.58.0.3")).toEqual(WRONG);
      // Misses cost a hash check too, so the answer time doesn't say which emails exist
      expect(vi.mocked(verifyPassword)).toHaveBeenCalledTimes(2);
      expect(vi.mocked(verifyPassword).mock.calls.every(([hash]) => hash.startsWith("$argon2id$"))).toBe(true);
      const events = await tx.select().from(authEvents).where(eq(authEvents.userId, me.id));
      expect(events.map((e) => e.kind)).toEqual(["sign_in_failed"]);
    });
  });

  it("refuses a missing or too-long password, and a too-long phone name, before checking anything", async () => {
    await withApi(async () => {
      const empty = await signIn({ email: "someone@example.com", password: "" }, "41.58.0.4");
      expect([empty.status, empty.body.error.message]).toEqual([422, "Enter your password."]);
      const long = await signIn({ email: "someone@example.com", password: "x".repeat(201) }, "41.58.0.4");
      expect([long.status, long.body.error.message]).toEqual([422, "That password is too long."]);
      expect((await signIn({ email: "someone@example.com", password: "pw", deviceName: "p".repeat(81) }, "41.58.0.4")).status).toBe(422);
    });
  });

  it("answers 429 on the sixth try from one email and IP, even with the right password and a new first hop", async () => {
    await withApi(async (tx) => {
      const me = await personWithPassword(tx, "right-password-1");
      for (let i = 0; i < 5; i++) expect(await signIn({ email: me.email, password: "wrong-password" }, "41.58.0.5")).toEqual(WRONG);
      expect(await signIn({ email: me.email, password: "right-password-1" }, "41.58.0.5")).toEqual(LIMITED);
      // Another IP has its own count
      expect((await signIn({ email: me.email, password: "right-password-1" }, "41.58.0.6")).status).toBe(200);
    });
  });

  it("starts the email + IP count again after a right password", async () => {
    await withApi(async (tx) => {
      const me = await personWithPassword(tx, "right-password-1");
      for (let i = 0; i < 4; i++) expect(await signIn({ email: me.email, password: "wrong-password" }, "41.58.0.7")).toEqual(WRONG);
      expect((await signIn({ email: me.email, password: "right-password-1" }, "41.58.0.7")).status).toBe(200);
      for (let i = 0; i < 5; i++) expect(await signIn({ email: me.email, password: "wrong-password" }, "41.58.0.7")).toEqual(WRONG);
    });
  });

  it("stops one email after 20 wrong tries spread over many IPs", async () => {
    await withApi(async (tx) => {
      const me = await personWithPassword(tx, "right-password-1");
      for (let i = 0; i < 20; i++) expect(await signIn({ email: me.email, password: "wrong-password" }, `41.59.0.${i}`)).toEqual(WRONG);
      expect(await signIn({ email: me.email, password: "right-password-1" }, "41.59.1.1")).toEqual(LIMITED);
    });
  });

  it("answers 503 when the database can't be read, and logs the real reason only on the server", async () => {
    await withApi(async () => {
      const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
      vi.mocked(checkCredentials).mockRejectedValueOnce(new Error("connect ECONNREFUSED 10.0.0.5:5432"));
      const res = await signIn({ email: "someone@example.com", password: "right-password-1" }, "41.58.0.8");
      expect(res).toEqual({ status: 503, body: { error: { code: "db_unavailable", message: "Sign-in isn't working right now: the app can't reach its database. Try again in a few minutes." } } });
      expect(String(logged.mock.calls[0]?.[0])).toContain("ECONNREFUSED");
      logged.mockRestore();
    });
  });
});
