"use client";
// One block of rail links: a small caption above it when the rail is open, a hairline above it when collapsed
import { RailItem } from "@/components/layout/rail-item";
import type { Badge } from "@/components/layout/rail-item";
import type { NavItem } from "@/types/nav";

type RailGroupProps = {
  label?: string;
  items: NavItem[];
  active?: string;
  badges: Record<string, Badge>;
  collapsed: boolean;
  // The first group (Today) never has a caption or a hairline above it
  first: boolean;
};

export function RailGroup({ label, items, active, badges, collapsed, first }: RailGroupProps) {
  const named = !first && !!label;
  return (
    <div role={named ? "group" : undefined} aria-label={named ? label : undefined} className="flex flex-col gap-0.5">
      {named && !collapsed ? (
        <p aria-hidden className="px-3 pt-3 pb-0.5 text-caption text-fg-secondary select-none">
          {label}
        </p>
      ) : null}
      {!first && collapsed ? <hr className="mx-3 my-2 border-border" /> : null}
      {items.map((it) => (
        <RailItem key={it.id} href={it.href} icon={it.icon} label={it.label} current={active === it.id} badge={badges[it.id]} collapsed={collapsed} />
      ))}
    </div>
  );
}
