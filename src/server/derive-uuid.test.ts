// deriveUuid: the same inputs always give the same well-formed id; different keys give different ids
import { describe, expect, it } from "vitest";
import { deriveUuid } from "@/server/derive-uuid";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("deriveUuid", () => {
  it("is fixed for a parent and key, and well formed", () => {
    const a = deriveUuid("0b6e6c1e-2f3b-4d5c-8e9f-0a1b2c3d4e5f", "set-1");
    expect(a).toBe(deriveUuid("0b6e6c1e-2f3b-4d5c-8e9f-0a1b2c3d4e5f", "set-1"));
    expect(a).toMatch(UUID);
  });

  it("changes with the key or the parent", () => {
    const parent = "0b6e6c1e-2f3b-4d5c-8e9f-0a1b2c3d4e5f";
    expect(deriveUuid(parent, "set-1")).not.toBe(deriveUuid(parent, "set-2"));
    expect(deriveUuid(parent, "set-1")).not.toBe(deriveUuid("1b6e6c1e-2f3b-4d5c-8e9f-0a1b2c3d4e5f", "set-1"));
  });
});
