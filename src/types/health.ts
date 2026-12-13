// Health page data: a Set's vaccine schedule, medicine or supplement records, and vet visits
import type { VaccineState } from "@/utils/metrics/vaccine-status";

export type SetVaccineRow = {
  id: string;
  item: string;
  doseNo: number;
  dueAgeDays: number;
  dueOn: string;
  method: string;
  givenOn: string | null;
  givenDay: number | null;
  givenBy: string | null;
  note: string | null;
  state: VaccineState;
  daysLate: number;
  version: number;
};

export type HealthRecordRow = { id: string; date: string; set: { id: string; number: number }; item: string; dose: string | null; cost: number | null; reason: string | null; by: string; enteredAt: string };

// A vet visit to one Set (setId and setNumber) or the whole farm (overhead)
export type VetVisitRow = {
  id: string;
  setId: string | null;
  setNumber: number | null;
  overhead: boolean;
  date: string;
  vetName: string;
  reason: string | null;
  findings: string | null;
  cost: number | null;
  by: { id: string; name: string };
  createdAt: string;
};

export type ScheduleDefault = { id: string; item: string; doseNo: number; dueAgeDays: number; method: string };
