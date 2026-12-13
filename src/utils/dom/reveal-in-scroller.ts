// Scrolls one box just enough to show a child inside it; the page and every other box stay put
type Box = Pick<HTMLElement, "getBoundingClientRect" | "scrollTop" | "scrollLeft">;

// `room` keeps the child clear of the edge so its 3px focus ring isn't cut
export function revealInScroller(box: Box, child: Pick<Element, "getBoundingClientRect"> | null | undefined, room = 4): void {
  if (!child) return;
  const b = box.getBoundingClientRect();
  const c = child.getBoundingClientRect();
  if (c.top < b.top + room) box.scrollTop -= b.top + room - c.top;
  else if (c.bottom > b.bottom - room) box.scrollTop += c.bottom - (b.bottom - room);
  if (c.left < b.left + room) box.scrollLeft -= b.left + room - c.left;
  else if (c.right > b.right - room) box.scrollLeft += c.right - (b.right - room);
}
