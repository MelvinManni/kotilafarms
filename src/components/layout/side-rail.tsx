"use client";
// Desktop side rail: wordmark, role-filtered nav in groups with badges, the Quick actions menu, sync status, settings and the signed-in person. Collapses to icons.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Person } from "@/components/kotila/person";
import { SyncStatus } from "@/components/kotila/sync-status";
import { Tooltip } from "@/components/kotila/tooltip";
import { Wordmark } from "@/components/kotila/wordmark";
import { QuickActionsMenu } from "@/components/layout/quick-actions-menu";
import { RailGroup } from "@/components/layout/rail-group";
import { RailItem } from "@/components/layout/rail-item";
import type { Badge } from "@/components/layout/rail-item";
import { useRailCollapsed } from "@/hooks/use-rail-collapsed";
import { KotilaIcon } from "@/svgs/kotila-icon";
import { Icon } from "@/svgs/icon";
import type { NavGroup, NavItem, QuickAction } from "@/types/nav";
import type { Role } from "@/types/role";
import type { SyncSummary } from "@/types/sync-state";
import { cn } from "@/utils/cn";
import { revealInScroller } from "@/utils/dom/reveal-in-scroller";

type SyncWithAction = SyncSummary & { onClick?: () => void };

type SideRailProps = {
  groups?: NavGroup[];
  // Flat list for older callers: shown as one group with no caption
  items?: NavItem[];
  active?: string;
  badges?: Record<string, Badge>;
  user?: { name: string; role: Role };
  sync?: SyncWithAction;
  settingsHref?: string;
  // Listed in the menu at the foot of the rail; no menu when empty
  quickActions?: QuickAction[];
};

export function SideRail({ groups, items = [], active, badges = {}, user, sync, settingsHref = "/settings", quickActions = [] }: SideRailProps) {
  const { collapsed, toggle } = useRailCollapsed();
  // No width animation on the very first paint, only once the rail has mounted
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot mount flag, not syncing with anything external
  useEffect(() => setMounted(true), []);
  const links = useRef<HTMLDivElement>(null);
  // On a short screen the links scroll: keep the current page's link in view when the page changes or the rail opens or closes
  useEffect(() => {
    const box = links.current;
    if (box) revealInScroller(box, box.querySelector('[aria-current="page"]'));
  }, [active, collapsed]);
  const allowed = (it: NavItem) => !it.roles || !user || it.roles.includes(user.role);
  // Groups left empty for this role are dropped, so no caption sits over nothing
  const visible = (groups ?? [{ id: "main", items }]).map((g) => ({ ...g, items: g.items.filter(allowed) })).filter((g) => g.items.length > 0);
  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex h-full flex-col bg-sidebar px-3 py-3 shadow-md",
        mounted && "transition-width duration-200 ease-out-strong",
        collapsed ? "w-20" : "w-65",
      )}
    >
      <div className={cn("flex items-center gap-2.5 px-2", collapsed && "justify-center px-0")}>
        {collapsed ? null : <KotilaIcon className="w-9 shrink-0" title="Kotila Farms" />}
        {collapsed ? null : <Wordmark />}
        <Tooltip label={collapsed ? "Open the menu (⌘B)" : "Collapse the menu (⌘B)"}>
          <button
            type="button"
            onClick={toggle}
            aria-keyshortcuts="Meta+B Control+B"
            aria-label={collapsed ? "Open menu" : "Collapse menu"}
            className={cn(
              "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground outline-none hover-fine:bg-white focus-visible:ring-3 focus-visible:ring-ring/50",
              !collapsed && "ml-auto",
            )}
          >
            <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={20} />
          </button>
        </Tooltip>
      </div>
      {/* The 4px inside the scroll box keeps focus rings from being cut off */}
      <div ref={links} className="-mx-1 mt-1 flex min-h-0 flex-1 flex-col overflow-y-auto scroll-thin px-1 py-1">
        {visible.map((g, i) => (
          <RailGroup key={g.id} label={g.label} items={g.items} active={active} badges={badges} collapsed={collapsed} first={i === 0} />
        ))}
      </div>
      <div className="mt-auto flex flex-col gap-1">
        {quickActions.length > 0 ? <QuickActionsMenu actions={quickActions} collapsed={collapsed} /> : null}
        {sync ? <SyncStatus variant={collapsed ? "pill" : "block"} compact={collapsed} {...sync} /> : null}
        <RailItem href={settingsHref} icon="settings" label="Settings" current={active === "settings"} collapsed={collapsed} />
        {user ? (
          collapsed ? (
            <Tooltip label={`Your profile: ${user.name}`}>
              <Link
                href="/profile"
                aria-label={`Your profile: ${user.name}`}
                aria-current={active === "profile" ? "page" : undefined}
                className="flex justify-center rounded-full p-1 outline-none hover-fine:bg-white focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-white"
              >
                <Person name={user.name} role={user.role} hideText />
              </Link>
            </Tooltip>
          ) : (
            <Link
              href="/profile"
              aria-label={`Your profile: ${user.name}`}
              aria-current={active === "profile" ? "page" : undefined}
              className="flex rounded-full p-1 outline-none hover-fine:bg-white focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-white"
            >
              <Person name={user.name} role={user.role} />
            </Link>
          )
        ) : null}
      </div>
    </nav>
  );
}
