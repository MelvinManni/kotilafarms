"use client";
// Phone Quick actions: the daily jobs this role can start, as big rows in a bottom sheet
import Link from "next/link";
import { Sheet } from "@/components/kotila/sheet";
import { quickActionsFor } from "@/constants/quick-actions";
import { Icon } from "@/svgs/icon";
import type { Role } from "@/types/role";

type QuickActionsSheetProps = { role: Role; open: boolean; onClose: () => void };

export function QuickActionsSheet({ role, open, onClose }: QuickActionsSheetProps) {
  return (
    <Sheet title="Quick actions" open={open} onClose={onClose}>
      <nav aria-label="Quick actions" className="-mx-2 flex flex-col pb-safe-bottom-3">
        {quickActionsFor(role).map((a) => (
          <Link
            key={a.id}
            href={a.href}
            onClick={onClose}
            className="flex min-h-14 items-center gap-4 rounded-2xl px-3 text-title-6 font-medium text-foreground no-underline outline-none hover-fine:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Icon name={a.icon} size={24} />
            {a.label}
            <Icon name="chevron-right" size={20} className="ml-auto text-fg-disabled" />
          </Link>
        ))}
      </nav>
    </Sheet>
  );
}
