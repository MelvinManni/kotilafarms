// The header buttons on /health, following the view: the schedule, a treatment or a vet visit
import { Button } from "@/components/kotila/button";
import type { HealthView } from "@/constants/health-views";

type HealthActionsProps = {
  view: HealthView;
  canTreat: boolean;
  // Only when one Set is running; with more, each schedule has its own Change schedule
  onChangeSchedule?: () => void;
  onTreat: () => void;
  onVetVisit: () => void;
};

export function HealthActions({ view, canTreat, onChangeSchedule, onTreat, onVetVisit }: HealthActionsProps) {
  if (view === "medicine") return <Button variant="primary" icon="syringe" onClick={onTreat} disabled={!canTreat}>Record a treatment</Button>;
  if (view === "vet-visits") return <Button variant="primary" icon="health" onClick={onVetVisit}>Record a vet visit</Button>;
  return (
    <>
      <Button icon="edit" href="/settings/vaccines">Edit vaccine schedule</Button>
      {onChangeSchedule ? <Button variant="primary" icon="calendar" onClick={onChangeSchedule}>Change schedule</Button> : null}
    </>
  );
}
