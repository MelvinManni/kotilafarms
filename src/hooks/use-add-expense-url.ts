"use client";
// Add an expense on /expenses: opened by ?add=1 (with ?type= and ?set=) or the page's own button; closing clears ?add= and keeps the Set filter
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { AddExpenseStart } from "@/types/add-expense";
import { expensesHref, presetSetFromFilter, startFromType } from "@/utils/expenses/add-expense-start";

type Adding = { start: AddExpenseStart; presetSet?: string };

export function useAddExpenseUrl() {
  const params = useSearchParams();
  const router = useRouter();
  const fromUrl: Adding | null = params.get("add") ? { start: startFromType(params.get("type")), presetSet: presetSetFromFilter(params.get("set")) } : null;
  const [adding, setAdding] = useState(fromUrl);
  const [urlAsked, setUrlAsked] = useState(Boolean(fromUrl));
  // ?add=1 arriving while the page is open (the + tab tapped on Expenses) opens it too
  if (Boolean(fromUrl) !== urlAsked) {
    setUrlAsked(Boolean(fromUrl));
    if (fromUrl) setAdding(fromUrl);
  }
  return {
    adding,
    // `setFilter` is the page's Set filter: a Set is preset on the form, "overhead" presets nothing
    openAdd: (setFilter?: string) => setAdding({ start: "picker", presetSet: presetSetFromFilter(setFilter) }),
    // Closes at once; the URL catches up (no wait on the network, so it closes offline too)
    closeAdd: (setFilter?: string) => {
      setAdding(null);
      if (params.get("add")) router.replace(expensesHref(setFilter));
    },
  };
}
