// The phone top bar's title: the active section's label, or a page outside the rail
import { activeNavId, RAIL_NAV } from "@/constants/nav";

// Ids activeNavId can return that aren't plain rail items
const EXTRA_LABELS: Record<string, string> = { settings: "Settings", history: "History" };

export function sectionTitle(pathname: string): string {
  if (pathname === "/profile") return "Your profile";
  const id = activeNavId(pathname);
  if (!id) return "Kotila Farms";
  return RAIL_NAV.find((n) => n.id === id)?.label ?? EXTRA_LABELS[id] ?? "Kotila Farms";
}
