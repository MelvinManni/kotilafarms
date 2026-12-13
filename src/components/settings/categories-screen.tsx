"use client";
// Settings › Expense categories
import { useCurrentUser } from "@/lib/auth/current-user";
import { useState } from "react";
import { CategorySheet } from "@/components/settings/category-sheet";
import { SettingsTabs } from "@/components/settings/settings-tabs";
import { Button } from "@/components/kotila/button";
import { LedgerTable } from "@/components/kotila/ledger-table";
import { Notice } from "@/components/kotila/notice";
import { Panel } from "@/components/kotila/panel";
import { Tag } from "@/components/kotila/tag";
import { PageHeader } from "@/components/layout/page-header";
import { SECTION_OF_KEY, SECTION_TAG, isSectionedKey } from "@/constants/expense-categories";
import { useCategories } from "@/hooks/queries/use-expenses";
import type { ExpenseCategory } from "@/types/expense";

export function CategoriesScreen() {
  const role = useCurrentUser().role;
  const categories = useCategories();
  const [sheet, setSheet] = useState<{ category?: ExpenseCategory } | null>(null);
  // Feed, medicine and vet costs are recorded in their own sections; the tag says which
  const sectionTag = (key: string) => (isSectionedKey(key) ? <Tag quiet>{SECTION_TAG[SECTION_OF_KEY[key]]}</Tag> : undefined);
  const rows = (categories.data ?? []).map((c) => ({ id: c.id, name: { value: c.name, sub: sectionTag(c.key) }, kind: c.isCapitalEligible ? "Capital items allowed" : "No capital items", capital: c.isCapitalEligible ? { tag: { tone: "deep" as const, label: "Capital items allowed" } } : { value: "—", tone: "muted" as const } }));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" actions={<Button variant="primary" icon="plus" onClick={() => setSheet({})}>Add a category</Button>} />
      <SettingsTabs active="categories" role={role} />
      {categories.isError ? <Notice tone="alert">{categories.error.message}</Notice> : null}
      <Panel flush title="Expense categories" subtitle="Every expense is filed under one. Select a category to rename it.">
        <LedgerTable
          caption="Expense categories"
          columns={[{ key: "name", label: "Category" }, { key: "capital", label: "Capital items", align: "right" }]}
          rows={rows}
          filters={[{ key: "kind", label: "Capital items" }]}
          loading={categories.isPending}
          onRowClick={(r) => setSheet({ category: categories.data!.find((c) => c.id === r.id) })}
        />
      </Panel>
      {sheet ? <CategorySheet category={sheet.category} onClose={() => setSheet(null)} /> : null}
    </div>
  );
}
