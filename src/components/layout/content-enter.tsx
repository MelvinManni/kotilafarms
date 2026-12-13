"use client";
// New page content sharpens out of the skeleton; the page a visit starts on is left alone
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cn } from "@/utils/cn";

export function ContentEnter({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The first path this visit rendered; later paths animate in
  const [firstPath] = useState(pathname);
  return (
    <div key={pathname} className={cn("flex flex-col gap-4 lg:gap-6", pathname !== firstPath && "animate-sharpen-in")}>
      {children}
    </div>
  );
}
