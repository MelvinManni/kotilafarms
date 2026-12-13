"use client";
// New page content sharpens out of the skeleton; the very first paint is left alone
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";

// Module-scoped, not a ref: flips once per tab, after the app's very first paint
let pastFirstPaint = false;

export function ContentEnter({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  useEffect(() => {
    pastFirstPaint = true;
  }, []);
  return (
    <div key={pathname} className={pastFirstPaint ? "animate-sharpen-in" : undefined}>
      {children}
    </div>
  );
}
