"use client";
// Fades one view out and the next in (tabs, segments): 10px up on enter, 6px up on exit, 240ms; instant under reduced motion
import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export function ViewSwap({ viewKey, children, className }: { viewKey: string; children: ReactNode; className?: string }) {
  const still = useReducedMotion();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={viewKey}
        className={className}
        initial={{ opacity: 0, y: still ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: still ? 0 : -6 }}
        transition={{ duration: still ? 0 : 0.24, ease: [0.23, 1, 0.32, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
