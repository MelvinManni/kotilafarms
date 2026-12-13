// Health: a Set's vaccines, marking a dose, treatments and vet visits (through the outbox), and the default schedule
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/lib/auth/current-user";
import { submitViaOutbox } from "@/lib/offline/submit";
import { apiFetch } from "@/lib/query/fetcher";
import { qk } from "@/lib/query/query-keys";
import type { HealthRecordCreateInput, SetSchedule, VaccineMark, VaccineSchedule } from "@/schemas/health";
import type { RemoveWithReason } from "@/schemas/farm-loan";
import type { VetVisitCreateInput } from "@/schemas/vet-visit";
import type { HealthRecordRow, ScheduleDefault, SetVaccineRow, VetVisitRow } from "@/types/health";

// A treatment or vet visit can carry a cost, so money figures (and Today's) refresh with it
const HEALTH_AND_MONEY = [["health"], ["expenses"], ["finance"], qk.sets.all(), qk.today()];

export function useSetVaccines(setId: string) {
  return useQuery({ queryKey: qk.sets.vaccines(setId), queryFn: ({ signal }) => apiFetch<SetVaccineRow[]>(`/api/sets/${setId}/vaccines`, { signal }) });
}

export function useMarkVaccine(setId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: VaccineMark) => apiFetch<SetVaccineRow[]>(`/api/sets/${setId}/vaccines`, { method: "PATCH", body: input }),
    onSuccess: (rows) => {
      client.setQueryData(qk.sets.vaccines(setId), rows);
      void client.invalidateQueries({ queryKey: qk.today() });
    },
  });
}

export function useHealthRecords() {
  return useQuery({ queryKey: qk.health.all(), queryFn: ({ signal }) => apiFetch<HealthRecordRow[]>("/api/health", { signal }) });
}

// Treatments go through the outbox, so they save with no signal and can never be recorded twice
export function useAddHealthRecord() {
  const client = useQueryClient();
  const user = useCurrentUser();
  return useMutation({
    mutationFn: ({ clientId, ...payload }: HealthRecordCreateInput) => submitViaOutbox({ type: "healthRecord.create", clientId, userId: user.id, payload }),
    onSuccess: ({ state }) => {
      if (state !== "sent") return;
      for (const key of HEALTH_AND_MONEY) void client.invalidateQueries({ queryKey: key });
    },
  });
}

export function useVetVisits(setId?: string) {
  const query = setId ? `?setId=${setId}` : "";
  return useQuery({ queryKey: qk.health.vetVisits(setId), queryFn: ({ signal }) => apiFetch<VetVisitRow[]>(`/api/health/vet-visits${query}`, { signal }) });
}

// Vet visits go through the outbox too: no signal needed, never recorded twice
export function useAddVetVisit() {
  const client = useQueryClient();
  const user = useCurrentUser();
  return useMutation({
    mutationFn: ({ clientId, ...payload }: VetVisitCreateInput) => submitViaOutbox({ type: "vetVisit.create", clientId, userId: user.id, payload }),
    onSuccess: ({ state }) => {
      if (state !== "sent") return;
      for (const key of HEALTH_AND_MONEY) void client.invalidateQueries({ queryKey: key });
    },
  });
}

// Owners only; the visit's expense goes with it
export function useRemoveVetVisit() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: RemoveWithReason & { id: string }) => apiFetch<void>(`/api/health/vet-visits/${id}`, { method: "DELETE", body: { reason } }),
    onSuccess: () => {
      for (const key of HEALTH_AND_MONEY) void client.invalidateQueries({ queryKey: key });
    },
  });
}

export function useVaccineSchedule() {
  return useQuery({ queryKey: qk.settings("vaccine-schedule"), queryFn: ({ signal }) => apiFetch<ScheduleDefault[]>("/api/settings/vaccine-schedule", { signal }) });
}

export function useSaveVaccineSchedule() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: VaccineSchedule) => apiFetch<ScheduleDefault[]>("/api/settings/vaccine-schedule", { method: "PATCH", body: input }),
    onSuccess: (rows) => client.setQueryData(qk.settings("vaccine-schedule"), rows),
  });
}

// Every running Set's vaccines at once, for the Health page notice
export function useRunningVaccines(setIds: string[]) {
  return useQueries({
    queries: setIds.map((id) => ({ queryKey: qk.sets.vaccines(id), queryFn: ({ signal }: { signal: AbortSignal }) => apiFetch<SetVaccineRow[]>(`/api/sets/${id}/vaccines`, { signal }) })),
  });
}

// Change one Set's own schedule (not the farm defaults)
export function useSaveSetSchedule(setId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: SetSchedule) => apiFetch<SetVaccineRow[]>(`/api/sets/${setId}/vaccine-schedule`, { method: "PATCH", body: input }),
    onSuccess: (rows) => {
      client.setQueryData(qk.sets.vaccines(setId), rows);
      void client.invalidateQueries({ queryKey: qk.today() });
    },
  });
}
