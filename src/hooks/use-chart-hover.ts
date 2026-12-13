// Which chart mark shows its tooltip: mouse hover, keyboard focus, or a tap that toggles it
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

export function useChartHover() {
  const [active, setActive] = useState<number | null>(null);
  // The pointer that started the current press, so a tap's focus doesn't fight its toggle
  const pointer = useRef<string | null>(null);
  const clear = (index: number) => setActive((current) => (current === index ? null : current));

  const bind = (index: number) => ({
    onPointerDown: (event: PointerEvent) => {
      pointer.current = event.pointerType;
    },
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType === "mouse") setActive(index);
    },
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === "mouse") clear(index);
    },
    onClick: () => {
      if (pointer.current !== null && pointer.current !== "mouse") setActive((current) => (current === index ? null : index));
      pointer.current = null;
    },
    onFocus: () => {
      if (pointer.current === null) setActive(index);
    },
    onBlur: () => {
      pointer.current = null;
      clear(index);
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    },
  });

  return { active, bind };
}
