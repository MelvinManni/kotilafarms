// The rail and tab strips scroll only themselves to show the current item
import { describe, expect, it } from "vitest";
import { revealInScroller } from "@/utils/dom/reveal-in-scroller";

const rect = (top: number, bottom: number, left = 0, right = 100) => ({ top, bottom, left, right, width: right - left, height: bottom - top, x: left, y: top, toJSON: () => ({}) });

function box(top: number, bottom: number, left = 0, right = 100) {
  return { scrollTop: 50, scrollLeft: 50, getBoundingClientRect: () => rect(top, bottom, left, right) };
}

describe("revealInScroller", () => {
  it("leaves a child that is already in view alone", () => {
    const b = box(0, 500);
    revealInScroller(b, { getBoundingClientRect: () => rect(100, 144, 10, 90) });
    expect(b.scrollTop).toBe(50);
    expect(b.scrollLeft).toBe(50);
  });

  it("scrolls down to a child below the fold, leaving room for the ring", () => {
    const b = box(0, 500);
    revealInScroller(b, { getBoundingClientRect: () => rect(520, 564, 10, 90) });
    expect(b.scrollTop).toBe(50 + 68);
  });

  it("scrolls up to a child above the top", () => {
    const b = box(100, 500);
    revealInScroller(b, { getBoundingClientRect: () => rect(80, 124, 10, 90) });
    expect(b.scrollTop).toBe(50 - 24);
  });

  it("scrolls sideways to a tab past the right edge", () => {
    const b = box(0, 60, 0, 300);
    revealInScroller(b, { getBoundingClientRect: () => rect(8, 52, 280, 380) });
    expect(b.scrollLeft).toBe(50 + 84);
    expect(b.scrollTop).toBe(50);
  });

  it("scrolls sideways to a tab past the left edge", () => {
    const b = box(0, 60, 0, 300);
    revealInScroller(b, { getBoundingClientRect: () => rect(8, 52, -40, 60) });
    expect(b.scrollLeft).toBe(50 - 44);
  });

  it("does nothing without a child", () => {
    const b = box(0, 500);
    revealInScroller(b, null);
    expect(b.scrollTop).toBe(50);
  });
});
