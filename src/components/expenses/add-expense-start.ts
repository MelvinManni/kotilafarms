// Where Add an expense opens: the Feed / Health / Others picker, or straight on one form
export type ExpenseKind = "feed" | "health" | "others";
export type ExpenseSub = "bags" | "ingredients" | "medicine" | "vet";
export type AddExpenseStart = "picker" | "feed" | "ingredients" | "medicine" | "vet" | "others";
export type AddExpenseStep = "pick" | "form";
export type StartState = { step: AddExpenseStep; kind: ExpenseKind | null; sub: ExpenseSub | null };

// The two forms under Feed and under Health; the first is where the kind opens
export const SUB_CHOICES = {
  feed: [{ value: "bags", label: "Feed bags" }, { value: "ingredients", label: "Ingredients" }],
  health: [{ value: "medicine", label: "Medicine or vaccine" }, { value: "vet", label: "Vet visit" }],
} as const satisfies Record<"feed" | "health", readonly { value: ExpenseSub; label: string }[]>;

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
