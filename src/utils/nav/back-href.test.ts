// Where the phone top bar's back chevron goes, for every nested page in the spec
import { describe, expect, it } from "vitest";
import { backHref, backLabel } from "@/utils/nav/back-href";

describe("backHref", () => {
  it("goes from a Set to Sets", () => expect(backHref("/sets/abc")).toBe("/sets"));
  it("goes from a Set's logs to Daily log", () => expect(backHref("/log/abc")).toBe("/log"));
  it("goes from a day's log to the Set's logs", () => expect(backHref("/log/abc/2026-12-13")).toBe("/log/abc"));
  it("leaves History as a tab", () => expect(backHref("/log/history")).toBeUndefined());
  it("goes from a Set's weights to Weigh", () => expect(backHref("/weigh/abc")).toBe("/weigh"));
  it("goes from a buyer to Buyers", () => expect(backHref("/sales/buyers/abc")).toBe("/sales/buyers"));
  it("goes from Buyers to Sales", () => expect(backHref("/sales/buyers")).toBe("/sales"));
  it("goes from a shareholder to Partner capital", () => expect(backHref("/finance/capital/abc")).toBe("/finance/capital"));
  it("leaves Partner capital as a tab", () => expect(backHref("/finance/capital")).toBeUndefined());
  it("goes from a loan to Farm loans", () => expect(backHref("/finance/loans/abc")).toBe("/finance/loans"));
  it("leaves Farm loans as a tab", () => expect(backHref("/finance/loans")).toBeUndefined());
  it("leaves every Settings tab alone", () => expect(backHref("/settings/users")).toBeUndefined());
  it("goes from the profile to Today", () => expect(backHref("/profile")).toBe("/today"));
  it("has no back on a top-level page", () => {
    expect(backHref("/today")).toBeUndefined();
    expect(backHref("/sets")).toBeUndefined();
    expect(backHref("/log")).toBeUndefined();
    expect(backHref("/expenses")).toBeUndefined();
  });
});

describe("backLabel", () => {
  it("names the parent section", () => {
    expect(backLabel("/sets/abc")).toBe("Back to Sets");
    expect(backLabel("/log/abc/2026-12-13")).toBe("Back to Daily log");
    expect(backLabel("/profile")).toBe("Back to Today");
  });

  it("names a parent page inside a section by the page", () => {
    expect(backLabel("/sales/buyers/abc")).toBe("Back to Buyers");
    expect(backLabel("/finance/capital/abc")).toBe("Back to Capital and loans");
    expect(backLabel("/finance/loans/abc")).toBe("Back to Farm loans");
  });

  it("still names a section parent by the section", () => expect(backLabel("/sales/buyers")).toBe("Back to Sales"));

  it("is undefined when there is no back", () => {
    expect(backLabel("/today")).toBeUndefined();
    expect(backLabel("/log/history")).toBeUndefined();
  });
});
