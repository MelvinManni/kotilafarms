"use client";
// Add an expense on /expenses: opened by ?add=1 (with ?type= and ?set=) or the page's own button; closing clears the URL
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { startFromType, type AddExpenseStart } from "@/components/expenses/add-expense-start";

type Adding = { start: AddExpenseStart; presetSet?: string };

export function useAddExpenseUrl() {
  const params = useSearchParams();
  const router = useRouter();
  const fromUrl: Adding | null = params.get("add") ? { start: startFromType(params.get("type")), presetSet: params.get("set") ?? undefined } : null;
  const [adding, setAdding] = useState(fromUrl);
  const [urlAsked, setUrlAsked] = useState(Boolean(fromUrl));
  // ?add=1 arriving while the page is open (the + tab tapped on Expenses) opens it too
  if (Boolean(fromUrl) !== urlAsked) {
    setUrlAsked(Boolean(fromUrl));
    if (fromUrl) setAdding(fromUrl);
  }
  return {
    adding,
    openAdd: () => setAdding({ start: "picker", presetSet: params.get("set") ?? undefined }),
    // Closes at once; the URL catches up (no wait on the network, so it closes offline too)
    closeAdd: () => {
      setAdding(null);
      if (params.get("add")) router.replace("/expenses");
    },
  };
}
