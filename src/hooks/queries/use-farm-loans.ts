// Loans the farm took and their repayments (owners only; every change needs a connection)
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/query/fetcher";
import { FINANCE_QUERY } from "@/lib/query/query-client";
import { qk } from "@/lib/query/query-keys";
import type { FarmLoanCreate, FarmLoanPaymentCreate } from "@/schemas/farm-loan";
import type { FarmLoansPayload } from "@/types/farm-loan";

export function useFarmLoans() {
  return useQuery({ ...FINANCE_QUERY, queryKey: qk.finance.farmLoans(), queryFn: ({ signal }) => apiFetch<FarmLoansPayload>("/api/finance/farm-loans", { signal }) });
}

// Loans and repayments move cash too
function useRefresh() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: ["finance"] });
}

export function useAddFarmLoan() {
  return useMutation({ mutationFn: (input: FarmLoanCreate) => apiFetch("/api/finance/farm-loans", { method: "POST", body: input }), onSuccess: useRefresh() });
}

export function useAddFarmLoanPayment() {
  return useMutation({ mutationFn: ({ loanId, ...input }: FarmLoanPaymentCreate & { loanId: string }) => apiFetch(`/api/finance/farm-loans/${loanId}/payments`, { method: "POST", body: input }), onSuccess: useRefresh() });
}

export function useRemoveFarmLoan() {
  return useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) => apiFetch<void>(`/api/finance/farm-loans/${id}`, { method: "DELETE", body: { reason } }), onSuccess: useRefresh() });
}

export function useRemoveFarmLoanPayment() {
  return useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) => apiFetch<void>(`/api/finance/farm-loan-payments/${id}`, { method: "DELETE", body: { reason } }), onSuccess: useRefresh() });
}
