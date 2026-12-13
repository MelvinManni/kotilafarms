// Tests for a Set's part of an expense
import { describe, expect, it } from "vitest";
import { setShareOf } from "@/utils/metrics/expense-share";

describe("setShareOf", () => {
  it("counts a plain expense in full", () => expect(setShareOf({ amount: 96_500, capital: false, spread: null })).toBe(96_500));
  it("counts one share of a capital item spread over Sets, in whole naira", () => expect(setShareOf({ amount: 100_000, capital: true, spread: 3 })).toBe(33_333));
  it("counts a capital item with no spread in full", () => expect(setShareOf({ amount: 250_000, capital: true, spread: null })).toBe(250_000));
});
