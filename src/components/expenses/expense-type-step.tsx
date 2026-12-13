"use client";
// Add an expense, step 1: Feed, Health or Others as three big tiles; a tap opens that kind's form
import { useState } from "react";
import type { ExpenseKind } from "@/components/expenses/add-expense-start";
import { ChoiceTiles } from "@/components/kotila/fields/choice-tiles";
import { EXPENSE_KINDS, PICKER_COPY } from "@/constants/add-expense";

export function ExpenseTypeStep({ onPick }: { onPick: (kind: ExpenseKind) => void }) {
  // Arrow keys move the highlight; a tap, Space or Enter picks
  const [highlighted, setHighlighted] = useState<ExpenseKind>();
  return <ChoiceTiles ariaLabel={PICKER_COPY.description} options={EXPENSE_KINDS} value={highlighted} onChange={setHighlighted} onPick={onPick} columns={1} />;
}
