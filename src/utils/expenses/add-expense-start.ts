// Where Add an expense opens, and the /expenses links that open it or keep the page's Set filter
import { SUB_CHOICES } from "@/constants/add-expense";
import type { AddExpenseStart, ExpenseKind, ExpenseSub, StartState } from "@/types/add-expense";

export const firstSub = (kind: ExpenseKind): ExpenseSub | null => (kind === "others" ? null : SUB_CHOICES[kind][0].value);

export function startStep(start: AddExpenseStart): StartState {
  if (start === "picker") return { step: "pick", kind: null, sub: null };
  if (start === "others") return { step: "form", kind: "others", sub: null };
  if (start === "feed") return { step: "form", kind: "feed", sub: "bags" };
  if (start === "ingredients") return { step: "form", kind: "feed", sub: "ingredients" };
  return { step: "form", kind: "health", sub: start };
}

// `?type=` on /expenses: a known form opens on it ("health" opens medicine), anything else opens the picker
export function startFromType(type: string | null): AddExpenseStart {
  if (type === "health") return "medicine";
  return type === "feed" || type === "ingredients" || type === "medicine" || type === "vet" || type === "others" ? type : "picker";
}

// The Set filter "overhead" (or none) presets no Set on the form
export const presetSetFromFilter = (setFilter?: string | null): string | undefined => (setFilter && setFilter !== "overhead" ? setFilter : undefined);

// /expenses?add=1, with the form to open on and the Set to preset when given
export function addExpenseHref(start?: AddExpenseStart, setId?: string): string {
  const query = new URLSearchParams({ add: "1" });
  if (start && start !== "picker") query.set("type", start);
  if (setId) query.set("set", setId);
  return `/expenses?${query}`;
}

// /expenses, keeping the page's Set filter when there is one
export const expensesHref = (setFilter?: string): string => (setFilter ? `/expenses?${new URLSearchParams({ set: setFilter })}` : "/expenses");
