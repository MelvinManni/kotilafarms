// The class merger must know our type and shadow tokens, or a later colour class silently drops a size
import { describe, expect, it } from "vitest";
import { cn } from "@/utils/cn";

describe("cn", () => {
  it("lets a later type step replace an earlier one", () => {
    expect(cn("text-label", "text-title-6")).toBe("text-title-6");
    expect(cn("text-body-dense", "text-caption")).toBe("text-caption");
  });
  it("keeps a type step next to a colour", () => {
    expect(cn("text-label text-foreground")).toBe("text-label text-foreground");
    expect(cn("text-page-title", "text-fg-secondary")).toBe("text-page-title text-fg-secondary");
  });
  it("lets a later shadow token replace an earlier one", () => {
    expect(cn("shadow-float", "shadow-soft-sm")).toBe("shadow-soft-sm");
  });
  it("lets a later easing replace an earlier one", () => {
    expect(cn("ease-out-strong", "ease-drawer")).toBe("ease-drawer");
  });
});
