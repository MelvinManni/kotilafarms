"use client";
// One pill in the desktop rail: icon, label, optional badge; icon only with a tooltip when the rail is collapsed
import Link from "next/link";
import { Tooltip } from "@/components/kotila/tooltip";
import { Icon } from "@/svgs/icon";
import type { IconName } from "@/svgs/icon-paths";
import { cn } from "@/utils/cn";

export type Badge = number | { count: number; title: string };

export const itemClasses =
  "relative flex h-11 w-full items-center gap-3 rounded-full p-3 text-label font-medium text-foreground no-underline outline-none hover-fine:bg-white focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-white";

type RailItemProps = { href: string; icon: IconName; label: string; current: boolean; badge?: Badge; collapsed: boolean };

export function RailItem({ href, icon, label, current, badge, collapsed }: RailItemProps) {
  const count = typeof badge === "object" ? badge.count : badge;
  const title = typeof badge === "object" ? badge.title : undefined;
  const link = (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      aria-label={collapsed ? (title ? `${label}, ${title}` : label) : undefined}
      className={cn(itemClasses, collapsed && "justify-center")}
    >
      <Icon name={icon} size={20} />
      {collapsed ? null : label}
      {count ? (
        !collapsed ? (
          <span title={title} className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-warning-bg px-1.5 text-small font-medium text-warning-fg tabular-nums">
            {count}
          </span>
        ) : (
          <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-attention" aria-hidden />
        )
      ) : null}
    </Link>
  );
  if (!collapsed) return link;
  return <Tooltip label={title ? `${label} · ${title}` : label}>{link}</Tooltip>;
}
