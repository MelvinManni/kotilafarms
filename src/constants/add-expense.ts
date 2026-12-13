// Add an expense: the three picks, the forms under Feed and Health, and each step's title (the progress) and one-line description
import type { IconName } from "@/svgs/icon-paths";
import type { ExpenseKind, ExpenseSub } from "@/types/add-expense";

export const EXPENSE_KINDS: { value: ExpenseKind; label: string; hint: string; icon: IconName }[] = [
  { value: "feed", label: "Feed", hint: "Bags of feed, raw ingredients", icon: "feed" },
  { value: "health", label: "Health", hint: "Medicine, vaccines, a vet visit", icon: "health" },
  { value: "others", label: "Others", hint: "Birds, transport, brooding, litter, labour, equipment, defeathering and gutting, misc", icon: "receipt" },
];

// The two forms under Feed and under Health; the first is where the kind opens
export const SUB_CHOICES = {
  feed: [{ value: "bags", label: "Feed bags" }, { value: "ingredients", label: "Ingredients" }],
  health: [{ value: "medicine", label: "Medicine or vaccine" }, { value: "vet", label: "Vet visit" }],
} as const satisfies Record<"feed" | "health", readonly { value: ExpenseSub; label: string }[]>;

export const PICKER_COPY = { title: "Add an expense", description: "What did you pay for?" };

export const FORM_COPY: Record<"bags" | "ingredients" | "medicine" | "vet" | "others", { title: string; description: string }> = {
  bags: { title: "Feed purchase", description: "Only the feed, the bags and their cost, the day and the Set are needed." },
  ingredients: { title: "Ingredients", description: "Maize, soya, red oil, ginger, garlic: anything bought to mix feed on the farm." },
  medicine: { title: "Medicine or vaccine", description: "Vaccines outside the schedule and supplements too. Only the Set, the day and what was given are needed." },
  vet: { title: "Vet visit", description: "Only who it was for, the day and the vet's name are needed. A cost is saved as an expense." },
  others: { title: "Other expense", description: "Saved to the farm records with your name." },
};
