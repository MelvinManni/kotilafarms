"use client";
// The expense form's fields: amount, category, what for, Set(s) or overhead, date; capital item and receipt under More details; reason
import { useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { ReceiptPicker } from "@/components/expenses/receipt-picker";
import { SplitPreview } from "@/components/expenses/split-preview";
import { AttributionField } from "@/components/kotila/attribution-field";
import { Checkbox } from "@/components/kotila/fields/checkbox";
import { DateInput } from "@/components/kotila/fields/date-input";
import { MoneyInput } from "@/components/kotila/fields/money-input";
import { MoreDetails } from "@/components/kotila/fields/more-details";
import { Select } from "@/components/kotila/fields/select";
import { TextInput } from "@/components/kotila/fields/text-input";
import type { ExpenseFormValues } from "@/components/expenses/expense-form-schema";
import { isSectionedKey } from "@/constants/expense-categories";
import type { ExpenseCategory } from "@/types/expense";

type ExpenseFieldsProps = {
  categories: ExpenseCategory[];
  sets: { id: string; label: string; meta?: string; number?: number }[];
  askReason: boolean;
  showAttributionError: boolean;
  // New expenses can be shared by several Sets; a saved one keeps a single Set or overhead
  multiple: boolean;
};

export function ExpenseFields({ categories, sets, askReason, showAttributionError, multiple }: ExpenseFieldsProps) {
  const { control, getValues } = useFormContext<ExpenseFormValues>();
  const [categoryId, amount] = useWatch({ control, name: ["categoryId", "amount"] });
  // Feed and health have their own forms; a saved expense keeps its own category in the list
  const [savedCategory] = useState(() => getValues("categoryId"));
  const [hasDetails] = useState(() => Boolean(getValues("receiptKey") || getValues("capitalItem")));
  const choices = categories.filter((c) => !isSectionedKey(c.key) || c.id === savedCategory);
  const capitalAllowed = categories.find((c) => c.id === categoryId)?.isCapitalEligible;
  return (
    <>
      <Controller control={control} name="amount" render={({ field, fieldState }) => <MoneyInput label="Amount" required value={field.value ?? null} onChange={(v) => field.onChange(v ?? undefined)} error={fieldState.error?.message} />} />
      <Controller
        control={control}
        name="categoryId"
        render={({ field, fieldState }) => (
          <Select label="Category" required placeholder="Choose a category" options={choices.map((c) => ({ value: c.id, label: c.name }))} value={field.value || undefined} onChange={field.onChange} error={fieldState.error?.message} />
        )}
      />
      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => <TextInput label="What for" optional placeholder="12 bags of sawdust for Set 4" hint="Left empty, the category name is used" value={field.value} onChange={field.onChange} error={fieldState.error?.message} />}
      />
      <Controller
        control={control}
        name="attribution"
        render={({ field }) => (
          <>
            <AttributionField sets={sets} multiple={multiple} values={field.value} onValuesChange={field.onChange} value={field.value[0]} onChange={(v) => field.onChange([v])} showError={showAttributionError} />
            {multiple ? <SplitPreview amount={amount} sets={sets} picked={field.value} /> : null}
          </>
        )}
      />
      <Controller control={control} name="date" render={({ field, fieldState }) => <DateInput label="Paid on" required value={field.value} onChange={field.onChange} error={fieldState.error?.message} />} />
      <MoreDetails summary={capitalAllowed ? "Receipt, capital item" : "Receipt"} defaultOpen={hasDetails}>
        <div className="flex flex-col gap-4 pt-2">
          {capitalAllowed ? (
            <Controller control={control} name="capitalItem" render={({ field }) => <Checkbox label="Capital item — lasts more than one Set, kept apart from running costs" checked={field.value} onChange={field.onChange} />} />
          ) : null}
          <Controller control={control} name="receiptKey" render={({ field }) => <ReceiptPicker value={field.value} onChange={field.onChange} />} />
        </div>
      </MoreDetails>
      {askReason ? (
        <Controller control={control} name="reason" render={({ field, fieldState }) => <TextInput label="Why are you changing the amount?" required multiline value={field.value} onChange={field.onChange} error={fieldState.error?.message} />} />
      ) : null}
    </>
  );
}
