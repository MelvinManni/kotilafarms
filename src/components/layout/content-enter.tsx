"use client";
// New page content sharpens out of the skeleton; the very first paint is left alone
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { cn } from "@/utils/cn";

// Module-scoped, not a ref: flips once per tab, after the app's very first paint
let pastFirstPaint = false;

export function ContentEnter({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  useEffect(() => {
    pastFirstPaint = true;
  }, []);
  return (
    <div key={pathname} className={cn("flex flex-col gap-4 lg:gap-6", pastFirstPaint && "animate-sharpen-in")}>
      {children}
    </div>
  );
}
