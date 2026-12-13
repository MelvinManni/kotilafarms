// The phone top bar's back chevron: where a nested page returns to
import { sectionTitle } from "@/utils/nav/section-title";

// One path segment: any run of non-slash characters (a Set id, a date, …)
const SEG = "[^/]+";

// Checked in order, most specific first, so a longer path never falls through to a shorter rule
const RULES: [RegExp, (pathname: string) => string | undefined][] = [
  [/^\/log\/history$/, () => undefined],
  [new RegExp(`^/log/${SEG}/${SEG}$`), (p) => p.replace(/\/[^/]+$/, "")],
  [new RegExp(`^/log/${SEG}$`), () => "/log"],
  [new RegExp(`^/sets/${SEG}$`), () => "/sets"],
  [new RegExp(`^/weigh/${SEG}$`), () => "/weigh"],
  [new RegExp(`^/sales/buyers/${SEG}$`), () => "/sales/buyers"],
  [/^\/sales\/buyers$/, () => "/sales"],
  [new RegExp(`^/finance/capital/${SEG}$`), () => "/finance/capital"],
  [/^\/finance\/capital$/, () => undefined],
  [new RegExp(`^/finance/loans/${SEG}$`), () => "/finance/loans"],
  [/^\/finance\/loans$/, () => undefined],
  [new RegExp(`^/settings/${SEG}$`), () => undefined],
  [/^\/profile$/, () => "/today"],
];

export function backHref(pathname: string): string | undefined {
  for (const [pattern, back] of RULES) {
    if (pattern.test(pathname)) return back(pathname);
  }
  return undefined;
}

// Parents that are pages inside a section, named by the page rather than the section
const PARENT_LABELS: Record<string, string> = {
  "/sales/buyers": "Buyers",
  "/finance/capital": "Capital and loans",
  "/finance/loans": "Farm loans",
};

// The aria-label for the back chevron, e.g. "Back to Sets"
export function backLabel(pathname: string): string | undefined {
  const parent = backHref(pathname);
  if (!parent) return undefined;
  return `Back to ${PARENT_LABELS[parent] ?? sectionTitle(parent)}`;
}
