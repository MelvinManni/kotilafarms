// Comparing payloads: same values in any key order are the same; how an entry travels doesn't count
import { describe, expect, it } from "vitest";
import { samePayload } from "@/lib/offline/same-payload";

describe("samePayload", () => {
  it("ignores key order and the version, amends and follows bookkeeping", () => {
    expect(samePayload({ deaths: 2, tags: ["wet_litter"] }, { tags: ["wet_litter"], deaths: 2 })).toBe(true);
    expect(samePayload({ deaths: 2, baseVersion: 1, amends: "m1", follows: "m1" }, { deaths: 2 })).toBe(true);
  });

  it("tells different values apart", () => {
    expect(samePayload({ deaths: 2 }, { deaths: 3 })).toBe(false);
    expect(samePayload({ deaths: 2, note: null }, { deaths: 2 })).toBe(false);
  });
});
