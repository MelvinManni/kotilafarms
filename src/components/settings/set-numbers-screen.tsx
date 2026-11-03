"use client";
// Settings › Set numbers: the next new Set's number, and pick a Set to change its number
import { useState } from "react";
import { NextSetNumberPanel } from "@/components/settings/next-set-number-panel";
import { SetNumberSheet } from "@/components/settings/set-number-sheet";
import { SettingsTabs } from "@/components/settings/settings-tabs";
import { LedgerTable } from "@/components/kotila/ledger-table";
import { Notice } from "@/components/kotila/notice";
import { Panel } from "@/components/kotila/panel";
import { PageHeader } from "@/components/layout/page-header";
import { useSets } from "@/hooks/queries/use-sets";
import { useCurrentUser } from "@/lib/auth/current-user";
import type { SetSummary } from "@/types/sets";
import { shortDate } from "@/utils/format/dates";

export function SetNumbersScreen() {
  const role = useCurrentUser().role;
  const sets = useSets();
  const [editing, setEditing] = useState<SetSummary | null>(null);
  const rows = (sets.data ?? []).map((s) => ({
    id: s.id,
    set: { value: `Set ${s.number}`, sub: [s.pen, s.name].filter(Boolean).join(" · ") || undefined },
    status: { status: s.status },
    started: shortDate(s.startDate),
  }));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" />
      <SettingsTabs active="sets" role={role} />
      <NextSetNumberPanel />
      {sets.isError ? <Notice tone="alert">{sets.error.message}</Notice> : null}
      <Panel flush title="Set numbers" subtitle="Select a Set to change its number. Every record stays with the Set.">
        <LedgerTable
          caption="Set numbers"
          columns={[{ key: "set", label: "Set" }, { key: "status", label: "Stage" }, { key: "started", label: "Started", align: "right" }]}
          rows={rows}
          filters={[{ key: "status", label: "Stage" }]}
          loading={sets.isPending}
          onRowClick={(r) => setEditing(sets.data!.find((s) => s.id === r.id) ?? null)}
        />
      </Panel>
      {editing ? <SetNumberSheet set={editing} taken={(sets.data ?? []).map((s) => s.number)} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}
