// Schedule view on /health: each running Set's vaccine schedule, or what to do when none is running
import { SchedulePanel } from "@/components/health/schedule-panel";
import { EmptyState } from "@/components/kotila/empty-state";
import { Notice } from "@/components/kotila/notice";
import { PanelSkeletons } from "@/components/kotila/panel-skeletons";
import type { SetVaccineRow } from "@/types/health";
import type { SetSummary } from "@/types/sets";

type ScheduleViewProps = {
  // Undefined while the Sets load
  running: SetSummary[] | undefined;
  vaccines: (SetVaccineRow[] | undefined)[];
  error: Error | null;
  onRetry: () => void;
  onOpen: (set: SetSummary, vaccine: SetVaccineRow) => void;
  onEdit: (setId: string) => void;
};

export function ScheduleView({ running, vaccines, error, onRetry, onOpen, onEdit }: ScheduleViewProps) {
  if (error) return <Notice tone="alert" action={{ label: "Try again", onClick: onRetry }}>{error.message}</Notice>;
  if (!running) return <PanelSkeletons className="xl:grid-cols-2" />;
  if (running.length === 0) {
    return (
      <EmptyState title="No Sets running" icon="health" action={{ label: "Start a new Set", icon: "plus", href: "/sets" }}>
        Each Set gets the vaccine schedule when it starts. Its doses and treatments show here.
      </EmptyState>
    );
  }
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      {running.map((s, i) => (
        <SchedulePanel key={s.id} set={s} vaccines={vaccines[i]} onOpen={(vaccine) => onOpen(s, vaccine)} onEdit={() => onEdit(s.id)} />
      ))}
    </div>
  );
}
