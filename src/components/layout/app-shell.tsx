"use client";
// App frame: grey rail and a white canvas that scrolls inside on desktop; white top bar and tab bar on phones (recorders always get the phone frame)
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { SyncRunner } from "@/components/offline/sync-runner";
import { SyncSheet } from "@/components/offline/sync-sheet";
import { ContentEnter } from "@/components/layout/content-enter";
import { MoreSheet } from "@/components/layout/more-sheet";
import { QuickActionsSheet } from "@/components/layout/quick-actions-sheet";
import { SideRail } from "@/components/layout/side-rail";
import { TabBar } from "@/components/layout/tab-bar";
import { TopBar } from "@/components/layout/top-bar";
import { MANAGER_TABS, RAIL_GROUPS, RECORDER_TABS, activeNavId } from "@/constants/nav";
import { quickActionsFor } from "@/constants/quick-actions";
import { useConflicts } from "@/hooks/queries/use-conflicts";
import { useOutstanding } from "@/hooks/queries/use-sales";
import { useSyncSummary } from "@/hooks/use-sync-summary";
import { CurrentUserProvider } from "@/lib/auth/current-user";
import { can } from "@/lib/auth/roles";
import { rememberUser } from "@/lib/offline/remembered-user";
import type { SessionUser } from "@/types/session";
import { cn } from "@/utils/cn";
import { backHref, backLabel } from "@/utils/nav/back-href";
import { sectionTitle } from "@/utils/nav/section-title";

export function AppShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const conflicts = useConflicts(can.manageOperations(user.role));
  const sync = useSyncSummary(user.id, conflicts.data?.length ?? 0);
  const [sheet, setSheet] = useState<"quick" | "more" | "sync" | null>(null);
  const phoneOnly = user.role === "recorder";
  const tabs = phoneOnly ? RECORDER_TABS : MANAGER_TABS;
  const parent = backHref(pathname);
  const parentLabel = backLabel(pathname);
  const back = parent && parentLabel ? { href: parent, label: parentLabel } : undefined;
  const active = activeNavId(pathname);
  // Owed balances show as a badge on Sales for people who see money
  const owed = useOutstanding(can.seeMoney(user.role));
  const buyersOwing = owed.data?.buyers ?? 0;
  const badges = buyersOwing ? { sales: { count: buyersOwing, title: `${buyersOwing} ${buyersOwing === 1 ? "buyer owes" : "buyers owe"} money` } } : undefined;
  const syncWithAction = { ...sync, onClick: () => setSheet("sync") };

  // Keep this person available for offline sign-in, and ask the browser not to clear the outbox
  useEffect(() => {
    rememberUser({ id: user.id, name: user.name, email: user.email, role: user.role });
    void navigator.storage?.persist?.();
  }, [user.id, user.name, user.email, user.role]);

  return (
    <CurrentUserProvider user={user}>
      <SyncRunner userId={user.id} />
      <div className={cn("relative flex min-h-dvh bg-background", !phoneOnly && "lg:h-dvh lg:overflow-hidden")}>
        {phoneOnly ? null : (
          <div className="hidden h-full shrink-0 lg:block">
            <SideRail
              groups={RAIL_GROUPS}
              active={active}
              user={user}
              sync={syncWithAction}
              badges={badges}
              quickActions={quickActionsFor(user.role)}
            />
          </div>
        )}
        <div className={cn("relative flex min-w-0 grow flex-col", phoneOnly && "mx-auto w-full max-w-120")}>
          <div className={cn("fixed inset-x-0 top-0 z-30", phoneOnly ? "mx-auto max-w-120" : "lg:hidden")}>
            <TopBar title={sectionTitle(pathname)} back={back} sync={syncWithAction} user={user} />
          </div>
          <main className={cn("relative flex min-h-0 flex-col px-4 pt-20 pb-28", !phoneOnly && "lg:flex-1 lg:overflow-y-auto lg:px-8 lg:pt-8 lg:pb-8 lg:scroll-thin")}>
            <ContentEnter>{children}</ContentEnter>
          </main>
          <div className={cn("fixed inset-x-0 bottom-0 z-30", phoneOnly ? "mx-auto max-w-120" : "lg:hidden")}>
            <TabBar
              items={tabs}
              active={active}
              openSheet={sheet}
              more={phoneOnly ? undefined : "more"}
              onPress={(id) => {
                if (id === "quick" || id === "more") setSheet(id);
              }}
            />
          </div>
        </div>
        <QuickActionsSheet role={user.role} open={sheet === "quick"} onClose={() => setSheet(null)} />
        {/* Recorders have no More tab, so they never get the sheet */}
        {phoneOnly ? null : <MoreSheet user={user} tabs={tabs} active={active} open={sheet === "more"} onClose={() => setSheet(null)} />}
        {sheet === "sync" ? <SyncSheet user={user} onClose={() => setSheet(null)} /> : null}
      </div>
    </CurrentUserProvider>
  );
}
