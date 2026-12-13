"use client";
// /health: the most pressing vaccine above three views (?view=): each running Set's schedule, medicine given, and vet visits
import { useState } from "react";
import { AddExpenseFlow } from "@/components/expenses/add-expense-flow";
import { HealthActions } from "@/components/health/health-actions";
import { MarkGivenSheet } from "@/components/health/mark-given-sheet";
import { RemoveVetVisitSheet } from "@/components/health/remove-vet-visit-sheet";
import { ScheduleView } from "@/components/health/schedule-view";
import { SetScheduleSheet } from "@/components/health/set-schedule-sheet";
import { TreatmentsPanel } from "@/components/health/treatments-panel";
import { VetVisitDetailSheet } from "@/components/health/vet-visit-detail-sheet";
import { VetVisitsPanel } from "@/components/health/vet-visits-panel";
import { Notice } from "@/components/kotila/notice";
import { SectionTabs } from "@/components/kotila/section-tabs";
import { ViewSwap } from "@/components/kotila/view-swap";
import { PageHeader } from "@/components/layout/page-header";
import { OnThisPhone } from "@/components/offline/on-this-phone";
import { HEALTH_VIEW_LABEL, HEALTH_VIEWS } from "@/constants/health-views";
import { useHealthRecords, useRunningVaccines, useVetVisits } from "@/hooks/queries/use-health";
import { useSets } from "@/hooks/queries/use-sets";
import { useUrlView } from "@/hooks/use-url-view";
import { useCurrentUser } from "@/lib/auth/current-user";
import type { MutationType } from "@/schemas/sync";
import type { SetVaccineRow, VetVisitRow } from "@/types/health";
import { mostPressingVaccine, vaccineNotice } from "@/utils/metrics/health-headlines";

const HEALTH_TYPES: MutationType[] = ["healthRecord.create", "vetVisit.create"];

export function HealthScreen() {
  const [view, setView] = useUrlView(HEALTH_VIEWS, "schedule");
  const sets = useSets();
  const running = (sets.data ?? []).filter((s) => s.status !== "closed");
  const vaccines = useRunningVaccines(running.map((s) => s.id));
  const records = useHealthRecords();
  const visits = useVetVisits();
  const isOwner = useCurrentUser().role === "owner";
  const [marking, setMarking] = useState<{ setId: string; setNumber: number; vaccine: SetVaccineRow } | null>(null);
  // Add an expense, opened straight on medicine or a vet visit
  const [adding, setAdding] = useState<"medicine" | "vet" | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [vet, setVet] = useState<{ kind: "view" | "remove"; visit: VetVisitRow } | null>(null);
  const due = running.flatMap((s, i) => (vaccines[i]?.data ?? []).map((vaccine) => ({ setId: s.id, setNumber: s.number, liveBirds: s.liveBirds, vaccine })));
  const pressing = mostPressingVaccine(due);
  const notice = pressing ? vaccineNotice(pressing) : null;
  const editingIndex = running.findIndex((s) => s.id === editing);
  const editingSet = running[editingIndex];
  const editingVaccines = vaccines[editingIndex]?.data;
  const onlySet = running.length === 1 && vaccines[0]?.data ? running[0] : undefined;
  const scheduleError = sets.error ?? vaccines.find((q) => q.error)?.error ?? null;
  const retrySchedule = () => {
    void sets.refetch();
    for (const q of vaccines) if (q.error) void q.refetch();
  };
  const tabs = HEALTH_VIEWS.map((v) => ({ value: v, label: HEALTH_VIEW_LABEL[v], count: v === "medicine" ? records.data?.length : v === "vet-visits" ? visits.data?.length : undefined }));
  return (
    <>
      <PageHeader
        eyebrow={sets.data ? `${running.length} running ${running.length === 1 ? "Set" : "Sets"}` : undefined}
        title="Health and vaccines"
        actions={<HealthActions view={view} canTreat={running.length > 0} onChangeSchedule={onlySet ? () => setEditing(onlySet.id) : undefined} onTreat={() => setAdding("medicine")} onVetVisit={() => setAdding("vet")} />}
      />
      <OnThisPhone types={HEALTH_TYPES} />
      {notice && pressing ? (
        <Notice tone={pressing.vaccine.state === "late" ? "alert" : "warning"} icon="syringe" title={notice.title} action={{ label: "Mark as given", onClick: () => setMarking(pressing) }}>{notice.body}</Notice>
      ) : null}
      <SectionTabs ariaLabel="Health" items={tabs} value={view} onChange={setView} />
      <ViewSwap viewKey={view} className="flex flex-col gap-4 lg:gap-6">
        {view === "schedule" ? (
          <ScheduleView
            running={sets.data ? running : undefined}
            vaccines={vaccines.map((q) => q.data)}
            error={scheduleError}
            onRetry={retrySchedule}
            onOpen={(s, vaccine) => setMarking({ setId: s.id, setNumber: s.number, vaccine })}
            onEdit={setEditing}
          />
        ) : null}
        {view === "medicine" ? (
          records.error ? <Notice tone="alert" action={{ label: "Try again", onClick: () => void records.refetch() }}>{records.error.message}</Notice> : <TreatmentsPanel rows={records.data} loading={records.isPending} onRecord={() => setAdding("medicine")} />
        ) : null}
        {view === "vet-visits" ? (
          visits.error ? <Notice tone="alert" action={{ label: "Try again", onClick: () => void visits.refetch() }}>{visits.error.message}</Notice> : <VetVisitsPanel rows={visits.data} loading={visits.isPending} onRecord={() => setAdding("vet")} onOpen={(visit) => setVet({ kind: "view", visit })} />
        ) : null}
      </ViewSwap>
      {marking ? <MarkGivenSheet {...marking} onClose={() => setMarking(null)} /> : null}
      {editingSet && editingVaccines ? <SetScheduleSheet setId={editingSet.id} setNumber={editingSet.number} vaccines={editingVaccines} onClose={() => setEditing(null)} /> : null}
      <AddExpenseFlow open={adding !== null} start={adding ?? undefined} onClose={() => setAdding(null)} />
      {vet?.kind === "view" ? <VetVisitDetailSheet visit={vet.visit} canRemove={isOwner} onRemove={() => setVet({ kind: "remove", visit: vet.visit })} onClose={() => setVet(null)} /> : null}
      {vet?.kind === "remove" ? <RemoveVetVisitSheet visit={vet.visit} onRemoved={() => setVet(null)} onClose={() => setVet({ kind: "view", visit: vet.visit })} /> : null}
    </>
  );
}
