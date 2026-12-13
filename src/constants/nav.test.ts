// Which nav item is active for a path, and the shape of the grouped rail and phone tabs
import { describe, expect, it } from "vitest";
import { MANAGER_TABS, RAIL_GROUPS, RAIL_NAV, RECORDER_TABS, activeNavId } from "@/constants/nav";

describe("activeNavId", () => {
  it("matches the section", () => expect(activeNavId("/sets/abc")).toBe("sets"));
  it("prefers the longer match", () => expect(activeNavId("/log/history")).toBe("history"));
  it("finds settings", () => expect(activeNavId("/settings/users")).toBe("settings"));
  it("finds the profile", () => expect(activeNavId("/profile")).toBe("profile"));
  it("lights the recorder's Weigh tab on a Set's weights", () => {
    const id = activeNavId("/weigh/abc");
    expect(id).toBe("weights");
    expect(RECORDER_TABS.some((t) => t.id === id)).toBe(true);
  });
  it("is undefined elsewhere", () => expect(activeNavId("/dev/components")).toBeUndefined());
});

describe("RAIL_GROUPS", () => {
  it("has each nav item exactly once", () => {
    const ids = RAIL_NAV.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("puts Today alone in the first, unlabelled group", () => {
    expect(RAIL_GROUPS[0].label).toBeUndefined();
    expect(RAIL_GROUPS[0].items.map((n) => n.id)).toEqual(["today"]);
  });

  it("groups Quick access, Farm and Money", () => {
    const byId = Object.fromEntries(RAIL_GROUPS.map((g) => [g.id, g.items.map((n) => n.id)]));
    expect(byId.quick).toEqual(["log", "expenses", "health", "sales"]);
    expect(byId.farm).toEqual(["sets", "feed", "weights"]);
    expect(byId.money).toEqual(["finance", "reports"]);
  });
});

describe("RECORDER_TABS", () => {
  it("is Today, Daily log, Quick actions, Weigh, History", () => {
    expect(RECORDER_TABS.map((t) => t.id)).toEqual(["today", "log", "quick", "weights", "history"]);
  });

  it("has no href on the Quick actions tab", () => {
    expect(RECORDER_TABS.find((t) => t.id === "quick")?.href).toBeUndefined();
  });
});

describe("MANAGER_TABS", () => {
  it("is Today, Daily log, Quick actions, Sales, More", () => {
    expect(MANAGER_TABS.map((t) => t.id)).toEqual(["today", "log", "quick", "sales", "more"]);
  });

  it("has no href on the Quick actions tab", () => {
    const quick = MANAGER_TABS.find((t) => t.id === "quick");
    expect(quick?.href).toBeUndefined();
    expect(quick?.primary).toBe(true);
  });
});
