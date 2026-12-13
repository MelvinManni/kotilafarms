"use client";
// Phone "More": the sections not in the tab bar, grouped like the rail, then Settings and your profile
import Link from "next/link";
import { Person } from "@/components/kotila/person";
import { Sheet } from "@/components/kotila/sheet";
import { RAIL_GROUPS } from "@/constants/nav";
import { Icon } from "@/svgs/icon";
import type { TabItem } from "@/types/nav";
import type { Role } from "@/types/role";

const rowClasses =
  "flex min-h-14 items-center gap-4 rounded-2xl px-3 text-body font-medium text-foreground no-underline outline-none hover-fine:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-secondary aria-[current=page]:hover-fine:bg-secondary";

type MoreSheetProps = {
  user: { name: string; role: Role };
  // The tab bar's items: anything linked there is left out here
  tabs: TabItem[];
  active?: string;
  open: boolean;
  onClose: () => void;
};

export function MoreSheet({ user, tabs, active, open, onClose }: MoreSheetProps) {
  const inTabs = new Set(tabs.map((t) => t.href).filter(Boolean));
  // Groups left empty for this role (or fully in the tab bar) are dropped
  const groups = RAIL_GROUPS.map((g) => ({ ...g, items: g.items.filter((n) => (!n.roles || n.roles.includes(user.role)) && !inTabs.has(n.href)) })).filter((g) => g.items.length > 0);
  const current = (id: string) => (active === id ? ("page" as const) : undefined);
  return (
    <Sheet title="More" open={open} onClose={onClose}>
      <nav aria-label="All sections" className="-mx-2 flex flex-col pb-safe-bottom-3">
        {groups.map((g) => (
          <div key={g.id} role={g.label ? "group" : undefined} aria-label={g.label} className="flex flex-col">
            {g.label ? (
              <p aria-hidden className="px-3 pt-3 pb-1 text-caption text-fg-secondary select-none">
                {g.label}
              </p>
            ) : null}
            {g.items.map((it) => (
              <Link key={it.id} href={it.href} onClick={onClose} aria-current={current(it.id)} className={rowClasses}>
                <Icon name={it.icon} size={22} />
                {it.label}
                <Icon name="chevron-right" size={18} className="ml-auto text-fg-disabled" />
              </Link>
            ))}
          </div>
        ))}
        <hr className="mx-3 my-3 border-border" />
        <Link href="/settings" onClick={onClose} aria-current={current("settings")} className={rowClasses}>
          <Icon name="settings" size={22} />
          Settings
          <Icon name="chevron-right" size={18} className="ml-auto text-fg-disabled" />
        </Link>
        <Link href="/profile" onClick={onClose} aria-label={`Your profile: ${user.name}`} aria-current={current("profile")} className={rowClasses}>
          <Person name={user.name} role={user.role} />
          <Icon name="chevron-right" size={18} className="ml-auto text-fg-disabled" />
        </Link>
      </nav>
    </Sheet>
  );
}
