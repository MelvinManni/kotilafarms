// Vet visit form: its values, a blank form, and the API body checked with the shared schema
import { OVERHEAD } from "@/constants/attribution";
import { checkForm } from "@/schemas/field-errors";
import { vetVisitCreateSchema } from "@/schemas/vet-visit";

export type VetVisitValues = {
  // A Set id, "overhead" (the whole farm) or "" (not chosen yet)
  attribution: string;
  date: string;
  vetName: string;
  reason: string;
  findings: string;
  cost: number | null;
};

export const emptyVetVisit = (date: string, attribution = ""): VetVisitValues => ({ attribution, date, vetName: "", reason: "", findings: "", cost: null });

// Only the Set or farm, the day and the vet are needed; blank details are saved as none
export const checkVetVisit = (v: VetVisitValues, clientId: string) =>
  checkForm(vetVisitCreateSchema, {
    clientId, date: v.date, vetName: v.vetName,
    setId: v.attribution && v.attribution !== OVERHEAD ? v.attribution : null, overhead: v.attribution === OVERHEAD,
    reason: v.reason.trim() || null, findings: v.findings.trim() || null, cost: v.cost ?? undefined,
  });
