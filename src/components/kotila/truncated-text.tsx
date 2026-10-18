"use client";
// One line of text that ends in "…" when it doesn't fit; the full text shows in a tooltip only when cut
import { useCallback, useState, type ElementType, type ReactNode } from "react";
import { Tooltip } from "@/components/kotila/tooltip";
import { cn } from "@/utils/cn";

type TruncatedTextProps = {
  children: ReactNode;
  // What the tooltip says; defaults to the text itself
  full?: string;
  as?: ElementType;
  className?: string;
};

export function TruncatedText({ children, full, as: Tag = "span", className }: TruncatedTextProps) {
  const [cut, setCut] = useState(false);
  // Re-measure whenever the box changes size (a wider screen may fit it all)
  const measure = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const check = () => setCut(node.scrollWidth > node.clientWidth + 1);
    check();
    const watch = new ResizeObserver(check);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  const text = <Tag ref={measure} className={cn("block min-w-0 truncate", className)}>{children}</Tag>;
  const label = full ?? (typeof children === "string" || typeof children === "number" ? String(children) : undefined);
  if (!cut || !label) return text;
  return <Tooltip label={label}>{text}</Tooltip>;
}
