// Reports: the Overview, and the Set report for one or more Sets
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/query/fetcher";
import { FINANCE_QUERY } from "@/lib/query/query-client";
import { qk } from "@/lib/query/query-keys";
import type { OverviewPayload } from "@/types/overview";
import type { SetReportPayload } from "@/types/report";

// Refetched each time the page opens, like the finance figures it carries
export function useOverview() {
  return useQuery({ ...FINANCE_QUERY, queryKey: qk.reports.overview(), queryFn: ({ signal }) => apiFetch<OverviewPayload>("/api/reports/overview", { signal }) });
}

export function useSetReport(setIds: string[]) {
  return useQuery({ queryKey: qk.reports.set(setIds), queryFn: ({ signal }) => apiFetch<SetReportPayload>(`/api/reports/set?setIds=${setIds.join(",")}`, { signal }), enabled: setIds.length > 0 });
}
