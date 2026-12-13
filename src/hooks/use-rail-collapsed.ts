"use client";
// Desktop rail open or collapsed, remembered on this device; ⌘B / Ctrl+B toggles it outside text fields
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { readRailCollapsed, writeRailCollapsed } from "@/utils/rail/rail-state";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
}

export function useRailCollapsed() {
  const collapsed = useSyncExternalStore(subscribe, () => readRailCollapsed(window.localStorage), () => false);
  const toggle = useCallback(() => {
    writeRailCollapsed(window.localStorage, !readRailCollapsed(window.localStorage));
    listeners.forEach((listener) => listener());
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!window.matchMedia("(min-width: 64rem)").matches) return;
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "b" && !isTyping(e.target)) {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);
  return { collapsed, toggle };
}
