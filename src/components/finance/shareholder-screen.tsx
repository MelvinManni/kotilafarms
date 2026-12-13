"use client";
// /finance/capital/:id (owners): one shareholder's shares, money in and out, loans and every change
import { useState } from "react";
import { HistorySheet } from "@/components/audit/history-sheet";
import { CapitalEntriesPanel } from "@/components/finance/capital-entries-panel";
import { ContributionSheet } from "@/components/finance/contribution-sheet";
import { LoanDetailSheet } from "@/components/finance/loan-detail-sheet";
import { LoanSheet } from "@/components/finance/loan-sheet";
import { LoansPanel } from "@/components/finance/loans-panel";
import { ShareholderActivityPanel } from "@/components/finance/shareholder-activity-panel";
import { ShareholderFigures } from "@/components/finance/shareholder-figures";
import { ShareholderSheet } from "@/components/finance/shareholder-sheet";
import { Button } from "@/components/kotila/button";
import { Notice } from "@/components/kotila/notice";
import { PageHeader } from "@/components/layout/page-header";
import { useShareholder } from "@/hooks/queries/use-capital";
import { useOnline } from "@/hooks/use-online";
import type { CapitalEntryRow, LoanRow } from "@/types/capital";
import { longDate, shortDate } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";

type Open = { kind: "edit" | "money" | "loan" } | { kind: "entry"; entry: CapitalEntryRow } | { kind: "loan-detail"; loan: LoanRow } | null;

export function ShareholderScreen({ id }: { id: string }) {
  const data = useShareholder(id);
  const online = useOnline();
  const [open, setOpen] = useState<Open>(null);
  if (data.isError) return <Notice tone="alert" action={{ label: "Back to capital", href: "/finance/capital" }}>{data.error.message}</Notice>;
  if (!data.data) return <p className="text-body text-ink-muted max-lg:text-on-deep-muted">Opening the shareholder…</p>;
  const d = data.data;
  const s = d.shareholder;
  const close = () => setOpen(null);
  const offline = online ? undefined : "Needs a connection";
  return (
    <>
      <PageHeader
        crumb="Capital and loans"
        eyebrow={`on the register since ${longDate(d.addedOn)}`}
        title={s.removedOn ? `${s.name} (removed)` : s.name}
        actions={
          <>
            <Button href="/finance/capital" icon="users">All shareholders</Button>
            <Button icon="edit" onClick={() => setOpen({ kind: "edit" })} disabled={!online}>Change details</Button>
            <Button variant="primary" icon="naira" onClick={() => setOpen({ kind: "money" })} disabled={!online}>{s.removedOn ? "Record a pay-out" : "Record money"}</Button>
          </>
        }
      />
      {offline ? <Notice compact>You are offline. You can read this page, but changes need a connection.</Notice> : null}
      {s.removedOn ? <Notice compact>Removed from the register on {shortDate(s.removedOn)}. Their money stays in the books; their shares no longer count.</Notice> : null}
      <ShareholderFigures d={d} />
      <CapitalEntriesPanel name={s.name} entries={d.entries} onOpen={(entry) => setOpen({ kind: "entry", entry })} onAdd={online ? () => setOpen({ kind: "money" }) : undefined} />
      <LoansPanel
        loans={d.loans}
        onOpen={(loan) => setOpen({ kind: "loan-detail", loan })}
        empty={`No loans from ${s.name}.`}
        action={online && !s.removedOn ? { label: "Record a loan", onClick: () => setOpen({ kind: "loan" }) } : undefined}
      />
      <ShareholderActivityPanel items={d.activity} />
      {open?.kind === "edit" ? <ShareholderSheet shareholder={s} onClose={close} /> : null}
      {open?.kind === "money" ? <ContributionSheet shareholders={d.capital.shareholders} removed={d.capital.removed} shareholderId={s.id} onClose={close} /> : null}
      {open?.kind === "loan" ? <LoanSheet c={d.capital} lenderId={s.id} onClose={close} /> : null}
      {open?.kind === "loan-detail" ? <LoanDetailSheet loan={open.loan} onClose={close} /> : null}
      {open?.kind === "entry" ? (
        <HistorySheet
          table="capital_entries"
          rowId={open.entry.id}
          title={`${open.entry.amount < 0 ? "Taken out" : "Put in"} · ${naira(Math.abs(open.entry.amount))}`}
          description={`${shortDate(open.entry.date)}${open.entry.note ? ` · ${open.entry.note}` : ""}`}
          note="Every change is kept here, with who made it."
          onClose={close}
        />
      ) : null}
    </>
  );
}
