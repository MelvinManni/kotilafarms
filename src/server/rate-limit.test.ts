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

  it("forgets the least recently used keys past 10,000", () => {
    const t = 2_000_000;
    for (let i = 0; i < 5; i++) allowAttempt("oldest", t);
    expect(allowAttempt("oldest", t)).toBe(false);
    for (let i = 0; i < 10_000; i++) allowAttempt(`filler-${i}`, t);
    expect(allowAttempt("oldest", t)).toBe(true);
  });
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
