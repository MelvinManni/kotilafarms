// The phone top bar's title for every kind of page
import { describe, expect, it } from "vitest";
import { sectionTitle } from "@/utils/nav/section-title";

describe("sectionTitle", () => {
  it("names the active rail section", () => {
    expect(sectionTitle("/today")).toBe("Today");
    expect(sectionTitle("/log")).toBe("Daily log");
    expect(sectionTitle("/sets/abc")).toBe("Sets");
  });

  it("names Settings for any settings tab", () => {
    expect(sectionTitle("/settings/users")).toBe("Settings");
  });

  it("names Your profile", () => {
    expect(sectionTitle("/profile")).toBe("Your profile");
  });

  it("names History", () => {
    expect(sectionTitle("/log/history")).toBe("History");
  });

  it("falls back to Kotila Farms", () => {
    expect(sectionTitle("/dev/components")).toBe("Kotila Farms");
  });
});
