// Sign-in tries are limited per email + IP and per email from anywhere; the store can't grow without end
import { describe, expect, it } from "vitest";
import { allowAttempt, allowSignIn, clearAttempts, clearSignIn } from "@/server/rate-limit";

const MINUTE = 60 * 1000;

describe("allowAttempt", () => {
  it("allows five tries in 15 minutes, then refuses until the window passes", () => {
    const key = "a@b.c|1.2.3.4";
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) expect(allowAttempt(key, t + i)).toBe(true);
    expect(allowAttempt(key, t + 10)).toBe(false);
    expect(allowAttempt(key, t + 16 * MINUTE)).toBe(true);
    clearAttempts(key);
  });

  // These three spray past the 50,000-key cap on purpose; give them room on a busy machine
  it("never evicts a locked key, even under a spray of more fresh keys than the cap", () => {
    const t = 2_000_000;
    for (let i = 0; i < 5; i++) allowAttempt("victim", t);
    expect(allowAttempt("victim", t)).toBe(false); // locked
    for (let i = 0; i < 50_100; i++) allowAttempt(`spray-${i}`, t);
    expect(allowAttempt("victim", t)).toBe(false); // still locked: the spray couldn't push it out
  }, 20_000);

  it("drops a key once its lock has aged out of the window, but not a key that's still locked", () => {
    const t = 7_000_000;
    // "stale-lock" was at its limit a while ago; by the second check its 15 minutes are long up
    for (let i = 0; i < 5; i++) allowAttempt("stale-lock", t);
    const later = t + 20 * MINUTE;
    // "victim" is locked right now, at the same moment we're about to flood the store
    for (let i = 0; i < 5; i++) allowAttempt("victim2", later);
    expect(allowAttempt("victim2", later)).toBe(false);
    for (let i = 0; i < 50_100; i++) allowAttempt(`spray2-${i}`, later);
    expect(allowAttempt("victim2", later)).toBe(false); // still locked
    expect(allowAttempt("stale-lock", later)).toBe(true); // its old lock had already lifted, so it was fair game
  }, 20_000);

  it("stays bounded when nothing is locked", () => {
    const t = 8_000_000;
    allowAttempt("warm", t); // one try, nowhere near its limit of 5
    for (let i = 0; i < 50_100; i++) allowAttempt(`spray3-${i}`, t);
    // Pushed out to make room, "warm" is back to a clean slate: a full 5 tries before it locks
    for (let i = 0; i < 5; i++) expect(allowAttempt("warm", t)).toBe(true);
    expect(allowAttempt("warm", t)).toBe(false);
  }, 20_000);
});

describe("allowSignIn", () => {
  it("allows five tries per email + IP, and another IP has its own count", () => {
    const t = 3_000_000;
    for (let i = 0; i < 5; i++) expect(allowSignIn("ada@farm.ng", "41.0.0.1", t)).toBe(true);
    expect(allowSignIn("ADA@farm.ng ", "41.0.0.1", t)).toBe(false);
    expect(allowSignIn("ada@farm.ng", "41.0.0.2", t)).toBe(true);
  });

  it("stops an email after 20 tries spread over many IPs", () => {
    const t = 4_000_000;
    for (let i = 0; i < 20; i++) expect(allowSignIn("chi@farm.ng", `41.1.0.${i}`, t)).toBe(true);
    expect(allowSignIn("chi@farm.ng", "41.1.1.1", t)).toBe(false);
    expect(allowSignIn("chi@farm.ng", "41.1.1.1", t + 16 * MINUTE)).toBe(true);
  });

  it("starts the email + IP count again after the right password, and doesn't count it against the email", () => {
    const t = 5_000_000;
    for (let i = 0; i < 4; i++) allowSignIn("emeka@farm.ng", "41.2.0.1", t);
    expect(allowSignIn("emeka@farm.ng", "41.2.0.1", t)).toBe(true);
    clearSignIn("emeka@farm.ng", "41.2.0.1");
    for (let i = 0; i < 5; i++) expect(allowSignIn("emeka@farm.ng", "41.2.0.1", t)).toBe(true);
    // 4 + 5 wrong tries count against the email, the right one doesn't: 11 more from other IPs are allowed
    for (let i = 0; i < 11; i++) expect(allowSignIn("emeka@farm.ng", `41.2.1.${i}`, t)).toBe(true);
    expect(allowSignIn("emeka@farm.ng", "41.2.2.1", t)).toBe(false);
  });

  it("doesn't count a try refused for its email + IP against the email", () => {
    const t = 6_000_000;
    for (let i = 0; i < 5; i++) allowSignIn("kosi@farm.ng", "41.3.0.1", t);
    for (let i = 0; i < 50; i++) expect(allowSignIn("kosi@farm.ng", "41.3.0.1", t)).toBe(false);
    for (let i = 0; i < 15; i++) expect(allowSignIn("kosi@farm.ng", `41.3.1.${i}`, t)).toBe(true);
  });
});

// Runs last: it leaves 50,000 live lockouts in the shared store
describe("a store full of lockouts", () => {
  it("keeps counting a new key even when every other key in a full store is locked", () => {
    const t = 100_000_000;
    // Fill the store with 50,000 live lockouts (older keys from the tests above have aged out)
    for (let i = 0; i < 50_000; i++) for (let n = 0; n < 5; n++) allowAttempt(`locked-${i}`, t);
    // A fresh key must still lock after five tries, not be dropped each time it's written
    for (let i = 0; i < 5; i++) expect(allowAttempt("fresh", t)).toBe(true);
    expect(allowAttempt("fresh", t)).toBe(false);
  }, 30_000);
});
