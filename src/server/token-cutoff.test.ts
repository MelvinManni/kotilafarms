// A token from before the person's cut-off is refused; one from the same second or later is kept
import { describe, expect, it } from "vitest";
import { issuedBeforeCutoff } from "@/server/token-cutoff";

describe("issuedBeforeCutoff", () => {
  const cutoff = new Date("2026-12-13T10:00:00.750Z");
  const second = Math.floor(cutoff.getTime() / 1000);

  it("keeps every token while there is no cut-off", () => {
    expect(issuedBeforeCutoff(0, null)).toBe(false);
    expect(issuedBeforeCutoff(undefined, undefined)).toBe(false);
  });

  it("refuses a token from an earlier second, or with no time at all", () => {
    expect(issuedBeforeCutoff(second - 1, cutoff)).toBe(true);
    expect(issuedBeforeCutoff(undefined, cutoff)).toBe(true);
    expect(issuedBeforeCutoff("1797000000", cutoff)).toBe(true);
  });

  it("keeps a sign-in made in the same second as the change, or later", () => {
    expect(issuedBeforeCutoff(second, cutoff)).toBe(false);
    expect(issuedBeforeCutoff(second + 60, cutoff)).toBe(false);
  });
});
