"use client";
// Phone top bar: back or logo, page title, sync status, account
import Link from "next/link";
import { SyncStatus } from "@/components/kotila/sync-status";
import { Tooltip } from "@/components/kotila/tooltip";
import { KotilaIcon } from "@/svgs/kotila-icon";
import { Icon } from "@/svgs/icon";
import { ROLE_LABEL, type Role } from "@/types/role";
import type { SyncSummary } from "@/types/sync-state";

type SyncWithAction = SyncSummary & { onClick?: () => void };
import { initials } from "@/utils/format/initials";

type TopBarProps = {
  title?: string;
  back?: { label: string; href: string };
  sync?: SyncWithAction;
  user?: { name: string; role: Role };
  onAccount?: () => void;
};

export function TopBar({ title, back, sync, user, onAccount }: TopBarProps) {
  return (
    <header className="flex h-14 items-center gap-2.5 border-b border-border bg-background pr-2 pl-3.5">
      {back ? (
        <Tooltip label={back.label} placement="below">
          <Link href={back.href} aria-label={back.label} className="inline-flex size-11 items-center justify-center rounded-full text-foreground outline-none hover-fine:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
            <Icon name="chevron-left" />
          </Link>
        </Tooltip>
      ) : (
        <KotilaIcon className="w-8" title="Kotila Farms" />
      )}
      <span className="min-w-0 grow truncate font-sans text-label font-bold text-foreground">{title}</span>
      {sync ? <SyncStatus tooltipPlacement="below" {...sync} /> : null}
      {user ? (
        <Tooltip label={`${user.name} · ${ROLE_LABEL[user.role]}`} placement="below">
          <button
            type="button"
            onClick={onAccount}
            aria-label={`Your profile: ${user.name}`}
            className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-secondary font-sans text-label font-medium text-foreground outline-none hover-fine:bg-surface-selected focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {initials(user.name)}
          </button>
        </Tooltip>
      ) : null}
    </header>
  );
}
