"use client";
// Add an expense, step 2: the form for the pick, with "Feed bags | Ingredients" or "Medicine or vaccine | Vet visit" on top
import { OtherExpenseForm } from "@/components/expenses/other-expense-form";
import { FeedPurchaseStep } from "@/components/feed/feed-purchase-step";
import { IngredientStep } from "@/components/feed/ingredient-step";
import { MedicineStep } from "@/components/health/medicine-step";
import { VetVisitStep } from "@/components/health/vet-visit-step";
import { Segmented } from "@/components/kotila/segmented";
import { ViewSwap } from "@/components/kotila/view-swap";
import { SUB_CHOICES } from "@/constants/add-expense";
import type { ExpenseKind, ExpenseSub } from "@/types/add-expense";
import type { ExpenseStepProps } from "@/types/expense-step";

const FORMS = { bags: FeedPurchaseStep, ingredients: IngredientStep, medicine: MedicineStep, vet: VetVisitStep, others: OtherExpenseForm };
const SUB_LABELS = { feed: "What kind of feed?", health: "What kind of health cost?" };

type AddExpenseFormStepProps = ExpenseStepProps & {
  kind: ExpenseKind;
  sub: ExpenseSub | null;
  onSub: (sub: ExpenseSub) => void;
  // Changes each time the flow opens, so every opening starts a fresh form with a new id
  session: number;
};

export function AddExpenseFormStep({ kind, sub, onSub, session, onDone, presetSet }: AddExpenseFormStepProps) {
  const form = kind === "others" ? "others" : (sub ?? SUB_CHOICES[kind][0].value);
  const Form = FORMS[form];
  return (
    <div className="flex flex-col gap-5">
      {kind === "others" ? null : (
        <Segmented ariaLabel={SUB_LABELS[kind]} options={[...SUB_CHOICES[kind]]} value={form} onChange={(next) => onSub(next as ExpenseSub)} />
      )}
      {/* The step panel fades the first form in; only a switch between forms fades here */}
      <ViewSwap viewKey={`${session}-${form}`}>
        <div data-step-focus className="flex flex-col gap-5">
          <Form onDone={onDone} presetSet={presetSet} />
        </div>
      </ViewSwap>
    </div>
  );
}
