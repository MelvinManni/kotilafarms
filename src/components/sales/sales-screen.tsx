"use client";
// /sales: owed notice, outstanding balances, then every sale by view (?view= all, owed or one Set); ?new=1 opens New sale
import { useState } from "react";
import { HistorySheet } from "@/components/audit/history-sheet";
import { EditSaleSheet } from "@/components/sales/edit-sale-sheet";
import { ManureSheet } from "@/components/sales/manure-sheet";
import { NewSaleSheet } from "@/components/sales/new-sale-sheet";
import { OutstandingTable } from "@/components/sales/outstanding-table";
import { OwedNotice } from "@/components/sales/owed-notice";
import { PaymentSheet } from "@/components/sales/payment-sheet";
import { SaleSheet } from "@/components/sales/sale-sheet";
import { SalesTable } from "@/components/sales/sales-table";
import { Button } from "@/components/kotila/button";
import { EmptyState } from "@/components/kotila/empty-state";
import { Notice } from "@/components/kotila/notice";
import { Panel } from "@/components/kotila/panel";
import { SectionTabs } from "@/components/kotila/section-tabs";
import { ViewSwap } from "@/components/kotila/view-swap";
import { PageHeader } from "@/components/layout/page-header";
import { useOutstanding, useSales } from "@/hooks/queries/use-sales";
import { useNewSaleUrl } from "@/hooks/use-new-sale-url";
import { useUrlView } from "@/hooks/use-url-view";
import type { SaleRow } from "@/types/sale";
import { salesHeadline } from "@/utils/metrics/sales-headline";

type SheetState = { kind: "manure" | "pay" } | { kind: "sale" | "pay-one" | "history" | "edit"; sale: SaleRow } | null;

export function SalesScreen() {
  const list = useSales();
  const owed = useOutstanding();
  const { newSaleOpen, openNewSale, closeNewSale } = useNewSaleUrl();
  const [sheet, setSheet] = useState<SheetState>(null);
  const all = [...(list.data?.sales ?? []), ...(list.data?.other ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const setNumbers = [...new Set(all.map((s) => s.set.number))].sort((a, b) => b - a);
  // A Set's view ("set4") exists once its sales have loaded; until then the page shows All
  const [view, setView] = useUrlView(["all", "owed", ...setNumbers.map((n) => `set${n}`)], "all");
  const shown = view === "owed" ? all.filter((s) => s.kind === "birds" && s.balance > 0) : view === "all" ? all : all.filter((s) => `set${s.set.number}` === view);
  const tabs = [
    { value: "all", label: "All sales", count: list.data ? all.length : undefined },
    { value: "owed", label: "Owed", count: owed.data?.rows.length },
    ...setNumbers.map((n) => ({ value: `set${n}`, label: `Set ${n}`, count: all.filter((s) => s.set.number === n).length })),
  ];
  const headline = list.data ? salesHeadline(list.data.sales) : null;
  return (
    <>
      <PageHeader
        eyebrow={headline ?? undefined}
        title="Sales"
        actions={
          <>
            <Button onClick={() => setSheet({ kind: "manure" })}>Manure sale</Button>
            {owed.data?.rows.length ? <Button icon="naira" onClick={() => setSheet({ kind: "pay" })}>Record a payment</Button> : null}
            <Button variant="primary" icon="plus" onClick={openNewSale}>New sale</Button>
          </>
        }
      />
      {owed.data ? <OwedNotice owed={owed.data} action={{ label: "Record a payment", onClick: () => setSheet({ kind: "pay" }) }} /> : null}
      {owed.data?.rows.length ? (
        <Panel flush title="Outstanding balances" subtitle="Oldest first. A balance clears only when the payment is recorded." action={{ label: "All buyers", href: "/sales/buyers" }}>
          <OutstandingTable owed={owed.data} onOpen={(sale) => setSheet({ kind: "sale", sale })} />
        </Panel>
      ) : null}
      {list.isError ? <Notice tone="alert" action={{ label: "Try again", onClick: () => list.refetch() }}>{list.error.message}</Notice> : null}
      {list.data && all.length === 0 ? (
        <EmptyState title="No sales yet" icon="sales" action={{ label: "New sale", onClick: openNewSale }}>
          Record every sale with what was paid and what is still owed. Balances show here until they are paid.
        </EmptyState>
      ) : null}
      {list.isPending || all.length ? (
        <>
          <SectionTabs ariaLabel="Sales" items={tabs} value={view} onChange={setView} />
          <ViewSwap viewKey={view}>
            <Panel flush>
              {view === "owed" && list.data && shown.length === 0 ? (
                <p className="m-0 px-4 py-5 font-reading text-body-dense text-fg-secondary sm:px-5">Nothing is owed. Every bird sale is paid in full.</p>
              ) : (
                <SalesTable sales={shown} loading={list.isPending} onOpen={(sale) => setSheet({ kind: "sale", sale })} />
              )}
            </Panel>
          </ViewSwap>
        </>
      ) : null}
      {newSaleOpen ? <NewSaleSheet bulkRate={list.data?.bulkRate ?? null} onClose={closeNewSale} /> : null}
      {sheet?.kind === "manure" ? <ManureSheet onClose={() => setSheet(null)} /> : null}
      {sheet?.kind === "pay" ? <PaymentSheet owed={owed.data?.rows ?? []} onClose={() => setSheet(null)} /> : null}
      {sheet?.kind === "pay-one" ? <PaymentSheet owed={owed.data?.rows ?? []} sale={sheet.sale} onClose={() => setSheet(null)} /> : null}
      {sheet?.kind === "sale" ? <SaleSheet sale={sheet.sale} onClose={() => setSheet(null)} onPay={() => setSheet({ kind: "pay-one", sale: sheet.sale })} onHistory={() => setSheet({ kind: "history", sale: sheet.sale })} onEdit={() => setSheet({ kind: "edit", sale: sheet.sale })} /> : null}
      {sheet?.kind === "edit" ? <EditSaleSheet sale={sheet.sale} bulkRate={list.data?.bulkRate ?? null} onClose={() => setSheet(null)} /> : null}
      {sheet?.kind === "history" ? <HistorySheet table="sales" rowId={sheet.sale.id} title="Edit history" description={`${sheet.sale.buyer.name} · Set ${sheet.sale.set.number}`} onClose={() => setSheet(null)} /> : null}
    </>
  );
}
