"use client";
// The parent's name above a nested page's title, e.g. "Sales ›": a link back to that page on laptops (phones use the top bar's back chevron)
import Link from "next/link";
import { usePathname } from "next/navigation";
import { backHref } from "@/utils/nav/back-href";

export function BackCrumb({ children }: { children: string }) {
  const pathname = usePathname();
  const href = backHref(pathname);
  if (!href) return <>{children}</>;
  // The ::before box makes the tap area 44px tall without moving the line; the hidden prefix keeps the visible words inside the link's name
  return (
    <>
      <span className="lg:hidden">{children}</span>
      <Link
        href={href}
        className="relative rounded-sm text-fg-secondary no-underline outline-none before:absolute before:-inset-x-1 before:-top-5 before:-bottom-2.5 hover-fine:text-foreground hover-fine:underline focus-visible:ring-3 focus-visible:ring-ring/50 max-lg:hidden"
      >
        <span className="sr-only">Back to </span>
        {children}
      </Link>
    </>
  );
}
