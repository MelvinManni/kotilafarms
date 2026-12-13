// The rail remembers open or collapsed on this device, and copes with storage that throws
import { describe, expect, it } from "vitest";
import { RAIL_KEY, readRailCollapsed, writeRailCollapsed } from "@/utils/rail/rail-state";

function fakeStore() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

describe("rail state", () => {
  it("starts open", () => {
    expect(readRailCollapsed(fakeStore())).toBe(false);
    expect(readRailCollapsed(undefined)).toBe(false);
  });
  it("remembers collapsed and open", () => {
    const store = fakeStore();
    writeRailCollapsed(store, true);
    expect(store.getItem(RAIL_KEY)).toBe("collapsed");
    expect(readRailCollapsed(store)).toBe(true);
    writeRailCollapsed(store, false);
    expect(readRailCollapsed(store)).toBe(false);
  });
  it("treats a throwing store as open", () => {
    const broken = { getItem: () => { throw new Error("private mode"); }, setItem: () => { throw new Error("private mode"); } };
    expect(readRailCollapsed(broken)).toBe(false);
    expect(() => writeRailCollapsed(broken, true)).not.toThrow();
  });
});
