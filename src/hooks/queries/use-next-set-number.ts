// The number the next new Set gets, and changing it
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/query/fetcher";
import { qk } from "@/lib/query/query-keys";
import type { SetNumberInput } from "@/schemas/set";
import type { NextSetNumber } from "@/types/sets";

export function useNextSetNumber() {
  return useQuery({ queryKey: qk.sets.nextNumber(), queryFn: ({ signal }) => apiFetch<NextSetNumber>("/api/sets/next-number", { signal }) });
}

export function useChangeNextSetNumber() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: SetNumberInput) => apiFetch<NextSetNumber>("/api/sets/next-number", { method: "PATCH", body: input }),
    onSuccess: (next) => client.setQueryData(qk.sets.nextNumber(), next),
  });
}
