"use client";
// Desktop side rail: wordmark, role-filtered nav as pills with badges, the main action, sync status, settings and the signed-in person. Collapses to icons.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/kotila/button";
import { Person } from "@/components/kotila/person";
import { SyncStatus } from "@/components/kotila/sync-status";
import { Tooltip } from "@/components/kotila/tooltip";
import { Wordmark } from "@/components/kotila/wordmark";
import { RailItem } from "@/components/layout/rail-item";
import type { Badge } from "@/components/layout/rail-item";
import { useRailCollapsed } from "@/hooks/use-rail-collapsed";
import { KotilaIcon } from "@/svgs/kotila-icon";
import { Icon } from "@/svgs/icon";
import type { IconName } from "@/svgs/icon-paths";
import type { NavItem } from "@/types/nav";
import type { Role } from "@/types/role";
import type { SyncSummary } from "@/types/sync-state";
import { cn } from "@/utils/cn";

type SyncWithAction = SyncSummary & { onClick?: () => void };

type SideRailProps = {
  items: NavItem[];
  active?: string;
  badges?: Record<string, Badge>;
  user?: { name: string; role: Role };
  sync?: SyncWithAction;
  settingsHref?: string;
  // The one main action at the foot of the rail
  action?: { label: string; href: string; icon?: IconName };
};

export function SideRail({ items, active, badges = {}, user, sync, settingsHref = "/settings", action }: SideRailProps) {
  const { collapsed, toggle } = useRailCollapsed();
  // No width animation on the very first paint, only once the rail has mounted
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot mount flag, not syncing with anything external
  useEffect(() => setMounted(true), []);
  const visible = items.filter((it) => !it.roles || !user || it.roles.includes(user.role));
  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex h-full flex-col bg-sidebar px-3 py-5 shadow-md",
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
      <div className="mt-6 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto scroll-thin">
        {visible.map((it) => (
          <RailItem key={it.id} href={it.href} icon={it.icon} label={it.label} current={active === it.id} badge={badges[it.id]} collapsed={collapsed} />
        ))}
      </div>
      <div className="mt-auto flex flex-col gap-1.5">
        {action ? (
          collapsed ? (
            <Tooltip label={action.label}>
              <Button variant="inverse" icon={action.icon} href={action.href} full className="px-0">
                <span className="sr-only">{action.label}</span>
              </Button>
            </Tooltip>
          ) : (
            <Button variant="inverse" icon={action.icon} href={action.href} full>
              {action.label}
            </Button>
          )
        ) : null}
        {sync ? <SyncStatus variant={collapsed ? "pill" : "block"} compact={collapsed} {...sync} /> : null}
        <RailItem href={settingsHref} icon="settings" label="Settings" current={active === "settings"} collapsed={collapsed} />
        {user ? (
          collapsed ? (
            <Tooltip label={`Your profile: ${user.name}`}>
              <Link
                href="/profile"
                aria-label={`Your profile: ${user.name}`}
                aria-current={active === "profile" ? "page" : undefined}
                className="flex justify-center rounded-full p-1.5 outline-none hover-fine:bg-white focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-white"
              >
                <Person name={user.name} role={user.role} hideText />
              </Link>
            </Tooltip>
          ) : (
            <Link
              href="/profile"
              aria-label={`Your profile: ${user.name}`}
              aria-current={active === "profile" ? "page" : undefined}
              className="flex rounded-full p-1.5 outline-none hover-fine:bg-white focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-white"
            >
              <Person name={user.name} role={user.role} />
            </Link>
          )
        ) : null}
      </div>
    </nav>
  );
}
