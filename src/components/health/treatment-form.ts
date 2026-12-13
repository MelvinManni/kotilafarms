// Treatment form: its values, a blank form, and the API body checked with the shared schema
import { checkForm } from "@/schemas/field-errors";
import { healthRecordCreateSchema } from "@/schemas/health";

export type TreatmentValues = { setId: string; date: string; item: string; dose: string; cost: number | null; reason: string };

export const emptyTreatment = (date: string, setId = ""): TreatmentValues => ({ setId, date, item: "", dose: "", cost: null, reason: "" });

// Only the Set, the day and what was given are needed; blank dose and why are saved as none
export const checkTreatment = (v: TreatmentValues, clientId: string) =>
  checkForm(healthRecordCreateSchema, { clientId, setId: v.setId, date: v.date, item: v.item, dose: v.dose.trim() || null, cost: v.cost, reason: v.reason.trim() || null });
