"use client";
// Phone top bar: back to the parent page (or the logo), the section's name, sync status, account
import { IconButton } from "@/components/kotila/icon-button";
import { SyncStatus } from "@/components/kotila/sync-status";
import { Tooltip } from "@/components/kotila/tooltip";
import { KotilaIcon } from "@/svgs/kotila-icon";
import { ROLE_LABEL, type Role } from "@/types/role";
import type { SyncSummary } from "@/types/sync-state";
import { initials } from "@/utils/format/initials";

type SyncWithAction = SyncSummary & { onClick?: () => void };

type TopBarProps = {
  title?: string;
  // `label` names the parent page for screen readers and the tooltip, e.g. "Back to Sets"
  back?: { label: string; href: string };
  sync?: SyncWithAction;
  user?: { name: string; role: Role };
  onAccount?: () => void;
};

export function TopBar({ title, back, sync, user, onAccount }: TopBarProps) {
  return (
    <header className="flex h-14 items-center gap-2 border-b border-border bg-background pr-2 pl-2">
      {back ? (
        <IconButton icon="chevron-left" label={back.label} href={back.href} variant="ghost" tooltipPlacement="below" />
      ) : (
        <span className="flex size-11 shrink-0 items-center justify-center">
          <KotilaIcon className="w-8" title="Kotila Farms" />
        </span>
      )}
      <span className="min-w-0 grow truncate font-sans text-title-5 font-medium text-foreground">{title}</span>
      {sync ? <SyncStatus tooltipPlacement="below" {...sync} /> : null}
      {user ? (
        <Tooltip label={`${user.name} · ${ROLE_LABEL[user.role]}`} placement="below">
          <button
            type="button"
            onClick={onAccount}
            aria-label={`Your profile: ${user.name}`}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-secondary font-sans text-label font-medium text-foreground outline-none hover-fine:bg-surface-selected focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {initials(user.name)}
          </button>
        </Tooltip>
      ) : null}
    </header>
  );
}
