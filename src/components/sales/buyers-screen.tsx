"use client";
// /sales/buyers: every buyer with birds bought, average price (against the bulk rate) and what they owe
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/kotila/empty-state";
import { LedgerTable } from "@/components/kotila/ledger-table";
import { Notice } from "@/components/kotila/notice";
import { Panel } from "@/components/kotila/panel";
import { PageHeader } from "@/components/layout/page-header";
import { useBuyers } from "@/hooks/queries/use-sales";
import { count } from "@/utils/format/count";
import { shortDate } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";

const none = { value: "—", tone: "muted" as const };

export function BuyersScreen() {
  const router = useRouter();
  const buyers = useBuyers();
  const rows = (buyers.data ?? []).map((b) => ({
    id: b.id,
    name: { value: b.name, sub: b.phone ?? undefined },
    birds: count(b.birds),
    avg: b.averagePrice === null ? none : b.vsBulk !== null && b.vsBulk < 0 ? { value: naira(b.averagePrice), sub: `${naira(-b.vsBulk)} under bulk rate`, tone: "alert" as const } : naira(b.averagePrice),
    spent: naira(b.spent),
    owed: b.balance > 0 ? { value: naira(b.balance), tone: "owed" as const } : none,
    owes: b.balance > 0 ? "Owes money" : "Paid up",
    rate: b.vsBulk !== null && b.vsBulk < 0 ? "Under the bulk rate" : "At the bulk rate or above",
    last: b.lastSale ? shortDate(b.lastSale) : none,
  }));
  const empty = !!buyers.data && rows.length === 0;
  return (
    <>
      <PageHeader crumb="Sales ›" title="Buyers" />
      {buyers.isError ? <Notice tone="alert" action={{ label: "Try again", onClick: () => buyers.refetch() }}>{buyers.error.message}</Notice> : null}
      {empty && !buyers.isError ? (
        <EmptyState title="No buyers yet" icon="sales" action={{ label: "New sale", href: "/sales?new=1" }}>
          A buyer is added with their first sale. Each one shows here with birds bought, the average price and what they owe.
        </EmptyState>
      ) : null}
      {buyers.isError || empty ? null : (
        <Panel flush title="Every buyer" subtitle="Select a buyer to see every sale to them.">
          <LedgerTable
            caption="Buyers"
            columns={[{ key: "name", label: "Buyer" }, { key: "birds", label: "Birds bought", align: "right" }, { key: "avg", label: "Average per bird", align: "right" }, { key: "spent", label: "Spent", align: "right" }, { key: "owed", label: "Owes", align: "right" }, { key: "last", label: "Last sale" }]}
            rows={rows}
            filters={[{ key: "owes", label: "Balance" }, { key: "rate", label: "Price per bird" }]}
            loading={buyers.isPending}
            onRowClick={(r) => router.push(`/sales/buyers/${r.id}`)}
          />
        </Panel>
      )}
    </>
  );
}
