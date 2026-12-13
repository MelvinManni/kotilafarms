// The header button on /health, following the view: one primary action each
import { Button } from "@/components/kotila/button";
import type { HealthView } from "@/constants/health-views";

type HealthActionsProps = { view: HealthView; canTreat: boolean; onTreat: () => void; onVetVisit: () => void };

// Change schedule lives on each Set's schedule panel, not up here
export function HealthActions({ view, canTreat, onTreat, onVetVisit }: HealthActionsProps) {
  if (view === "medicine") return <Button variant="primary" icon="syringe" onClick={onTreat} disabled={!canTreat}>Record a treatment</Button>;
  if (view === "vet-visits") return <Button variant="primary" icon="health" onClick={onVetVisit}>Record a vet visit</Button>;
  return <Button icon="edit" href="/settings/vaccines">Edit vaccine schedule</Button>;
}
