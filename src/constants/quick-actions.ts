// Quick actions: one shared list for the rail menu, the phone sheet, and later the native app
import type { QuickAction } from "@/types/nav";
import type { Role } from "@/types/role";

export const QUICK_ACTIONS: QuickAction[] = [
  { id: "log", label: "Log today", icon: "log", href: "/log" },
  { id: "expense", label: "Add an expense", icon: "plus", href: "/expenses?add=1", roles: ["owner", "manager"] },
  { id: "medicine", label: "Medicine or vaccine", icon: "health", href: "/expenses?add=1&type=medicine", roles: ["owner", "manager"] },
  { id: "vet", label: "Vet visit", icon: "health", href: "/expenses?add=1&type=vet", roles: ["owner", "manager"] },
  { id: "sale", label: "New sale", icon: "sales", href: "/sales?new=1", roles: ["owner", "manager"] },
  { id: "weigh", label: "Weigh birds", icon: "weight", href: "/weigh" },
];

// Recorders only see actions open to every role
export function quickActionsFor(role: Role): QuickAction[] {
  return QUICK_ACTIONS.filter((a) => !a.roles || a.roles.includes(role));
}
