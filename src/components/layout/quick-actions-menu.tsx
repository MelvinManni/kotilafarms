"use client";
// Rail foot button that opens the Quick actions menu above it; icon only with a tooltip when the rail is collapsed
import Link from "next/link";
import { Menu } from "@base-ui/react/menu";
import { kotilaButtonVariants } from "@/components/kotila/button";
import { Tooltip } from "@/components/kotila/tooltip";
import { Icon } from "@/svgs/icon";
import type { QuickAction } from "@/types/nav";
import { cn } from "@/utils/cn";

const LABEL = "Quick actions";

const popupClasses =
  "z-50 flex w-max min-w-(--anchor-width) origin-(--transform-origin) flex-col rounded-2xl border border-border bg-background p-1 text-foreground shadow-float outline-hidden ease-out-strong data-open:duration-150 data-closed:duration-150 data-[side=top]:slide-in-from-bottom-2 data-[side=bottom]:slide-in-from-top-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-98 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-98";

const itemClasses =
  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-label font-medium text-foreground no-underline outline-none select-none hover-fine:bg-surface-hover data-highlighted:bg-surface-hover";

type QuickActionsMenuProps = { actions: QuickAction[]; collapsed: boolean };

export function QuickActionsMenu({ actions, collapsed }: QuickActionsMenuProps) {
  const trigger = (
    <Menu.Trigger
      aria-label={collapsed ? LABEL : undefined}
      className={cn(kotilaButtonVariants({ variant: "inverse", full: true }), "aria-expanded:bg-white/80", collapsed && "px-0")}
    >
      <Icon name="plus" size={18} strokeWidth={2.4} />
      {collapsed ? null : LABEL}
    </Menu.Trigger>
  );
  return (
    <Menu.Root>
      {collapsed ? <Tooltip label={LABEL}>{trigger}</Tooltip> : trigger}
      <Menu.Portal>
        <Menu.Positioner side="top" align="start" sideOffset={8} className="isolate z-50">
          <Menu.Popup className={popupClasses}>
            {actions.map((a) => (
              <Menu.LinkItem key={a.id} closeOnClick render={<Link href={a.href} />} className={itemClasses}>
                <Icon name={a.icon} size={20} />
                {a.label}
              </Menu.LinkItem>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
