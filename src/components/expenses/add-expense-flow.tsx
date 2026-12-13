"use client";
// Add an expense: pick Feed, Health or Others, then that kind's form, in one step flow (or straight on a form from Feed and Health)
import { useState } from "react";
import { AddExpenseFormStep } from "@/components/expenses/add-expense-form-step";
import { ExpenseTypeStep } from "@/components/expenses/expense-type-step";
import { StepFlow } from "@/components/kotila/step-flow/step-flow";
import { useStepFlow } from "@/components/kotila/step-flow/use-step-flow";
import { FORM_COPY, PICKER_COPY } from "@/constants/add-expense";
import type { AddExpenseStart, ExpenseKind, ExpenseSub } from "@/types/add-expense";
import { firstSub, startStep } from "@/utils/expenses/add-expense-start";

const STEPS = ["pick", "form"] as const;

type AddExpenseFlowProps = { open: boolean; onClose: () => void; start?: AddExpenseStart; presetSet?: string };
type Choice = { kind: ExpenseKind | null; sub: ExpenseSub | null; fromPicker: boolean; presetSet?: string; session: number };

const choiceFor = (start: AddExpenseStart, presetSet: string | undefined, session: number): Choice => {
  const { kind, sub } = startStep(start);
  return { kind, sub, fromPicker: start === "picker", presetSet, session };
};

export function AddExpenseFlow({ open, onClose, start = "picker", presetSet }: AddExpenseFlowProps) {
  const flow = useStepFlow(STEPS, startStep(start).step);
  const [choice, setChoice] = useState(() => choiceFor(start, presetSet, 0));
  const [wasOpen, setWasOpen] = useState(open);
  // Start afresh each time it opens, from where this opening asks; while it closes it keeps what it showed
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      flow.reset();
      setChoice(choiceFor(start, presetSet, choice.session + 1));
    }
  }
  const pick = (kind: ExpenseKind) => {
    setChoice({ ...choice, kind, sub: firstSub(kind) });
    flow.goTo("form");
  };
  const copy = flow.step === "pick" || !choice.kind ? PICKER_COPY : FORM_COPY[choice.sub ?? "others"];

  return (
    <StepFlow
      wide
      open={open}
      title={copy.title}
      description={copy.description}
      step={flow.step}
      direction={flow.direction}
      onBack={choice.fromPicker && flow.step === "form" ? flow.back : undefined}
      onClose={onClose}
    >
      {flow.step === "pick" || !choice.kind ? (
        <ExpenseTypeStep onPick={pick} />
      ) : (
        <AddExpenseFormStep kind={choice.kind} sub={choice.sub} onSub={(sub) => setChoice({ ...choice, sub })} session={choice.session} onDone={onClose} presetSet={choice.presetSet} />
      )}
    </StepFlow>
  );
}
