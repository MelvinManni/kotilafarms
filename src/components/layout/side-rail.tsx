"use client";
// Desktop side rail: wordmark, role-filtered nav as pills with badges, the main action, sync status, settings and the signed-in person. Collapses to icons.
import Link from "next/link";
import { Button } from "@/components/kotila/button";
import { Person } from "@/components/kotila/person";
import { SyncStatus } from "@/components/kotila/sync-status";
import { Tooltip } from "@/components/kotila/tooltip";
import { Wordmark } from "@/components/kotila/wordmark";
import { useRailCollapsed } from "@/hooks/use-rail-collapsed";
import { KotilaIcon } from "@/svgs/kotila-icon";
import { Icon } from "@/svgs/icon";
import type { IconName } from "@/svgs/icon-paths";
import type { NavItem } from "@/types/nav";
import type { Role } from "@/types/role";
import type { SyncSummary } from "@/types/sync-state";
import { cn } from "@/utils/cn";

type SyncWithAction = SyncSummary & { onClick?: () => void };
type Badge = number | { count: number; title: string };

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

const itemClasses =
  "relative flex h-11 w-full items-center gap-3 rounded-full p-3 text-label font-medium text-foreground no-underline outline-none hover-fine:bg-white focus-visible:ring-3 focus-visible:ring-ring/15 aria-[current=page]:bg-white";

function RailItem({ href, icon, label, current, badge, collapsed }: { href: string; icon: IconName; label: string; current: boolean; badge?: Badge; collapsed: boolean }) {
  const count = typeof badge === "object" ? badge.count : badge;
  const title = typeof badge === "object" ? badge.title : undefined;
  const link = (
    <Link href={href} aria-current={current ? "page" : undefined} aria-label={collapsed ? label : undefined} className={cn(itemClasses, collapsed && "justify-center")}>
      <Icon name={icon} size={20} />
      {collapsed ? null : label}
      {count && !collapsed ? (
        <span title={title} className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-warning-bg px-1.5 text-small font-medium text-warning-fg tabular-nums">
          {count}
        </span>
      ) : null}
      {count && collapsed ? <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-attention" aria-hidden /> : null}
    </Link>
  );
  if (!collapsed) return link;
  return <Tooltip label={title ? `${label} · ${title}` : label}>{link}</Tooltip>;
}

export function SideRail({ items, active, badges = {}, user, sync, settingsHref = "/settings", action }: SideRailProps) {
  const { collapsed, toggle } = useRailCollapsed();
  const visible = items.filter((it) => !it.roles || !user || it.roles.includes(user.role));
  return (
    <nav aria-label="Main" className={cn("flex h-full flex-col bg-sidebar px-3 py-7.5 shadow-md transition-width duration-200 ease-out-strong", collapsed ? "w-20" : "w-65")}>
      <div className={cn("flex items-center gap-2.5 px-2", collapsed && "justify-center px-0")}>
        <KotilaIcon className="w-9 shrink-0" title="Kotila Farms" />
        {collapsed ? null : <Wordmark />}
      </div>
      <div className="mt-10 flex flex-col gap-0.5">
        {visible.map((it) => (
          <RailItem key={it.id} href={it.href} icon={it.icon} label={it.label} current={active === it.id} badge={badges[it.id]} collapsed={collapsed} />
        ))}
      </div>
      <div className="mt-auto flex flex-col gap-2">
        {action ? (
          <Button variant="inverse" icon={action.icon} href={action.href} full className={collapsed ? "px-0" : undefined}>
            {collapsed ? <span className="sr-only">{action.label}</span> : action.label}
          </Button>
        ) : null}
        {sync ? <SyncStatus variant={collapsed ? "pill" : "block"} compact={collapsed} {...sync} /> : null}
        <Tooltip label={collapsed ? "Open the menu (⌘B)" : "Collapse the menu (⌘B)"}>
          <button type="button" onClick={toggle} aria-keyshortcuts="Meta+B Control+B" aria-label={collapsed ? "Open the menu" : "Collapse the menu"} className={cn(itemClasses, collapsed && "justify-center")}>
            <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={20} />
            {collapsed ? null : "Collapse menu"}
          </button>
        </Tooltip>
        <RailItem href={settingsHref} icon="settings" label="Settings" current={active === "settings"} collapsed={collapsed} />
        {user ? (
          <Link
            href="/profile"
            aria-label={`Your profile: ${user.name}`}
            aria-current={active === "profile" ? "page" : undefined}
            className={cn("flex rounded-full p-1.5 outline-none hover-fine:bg-white focus-visible:ring-3 focus-visible:ring-ring/15 aria-[current=page]:bg-white", collapsed && "justify-center")}
          >
            <Person name={user.name} role={user.role} hideText={collapsed} />
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
