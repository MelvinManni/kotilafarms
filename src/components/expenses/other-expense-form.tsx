"use client";
// Add an expense › Others: amount, category, Set(s) or overhead, saved through the outbox so it works with no signal
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { ExpenseFields } from "@/components/expenses/expense-fields";
import { attributionToApi, expenseFormSchema, type ExpenseFormValues } from "@/components/expenses/expense-form-schema";
import { FieldSkeletons } from "@/components/kotila/field-skeletons";
import { Notice } from "@/components/kotila/notice";
import { StepSave } from "@/components/kotila/step-flow/step-save";
import { SavedOnPhone } from "@/components/offline/saved-on-phone";
import { FARM_TIMEZONE } from "@/constants/farm";
import { useAddExpense, useCategories } from "@/hooks/queries/use-expenses";
import { useSets } from "@/hooks/queries/use-sets";
import { useOutboxResult } from "@/hooks/use-outbox-result";
import type { ExpenseStepProps } from "@/types/expense-step";
import { todayInZone } from "@/utils/dates/today-in-zone";
import { naira } from "@/utils/format/naira";
import { attributionSets } from "@/utils/sets/attribution-sets";

export function OtherExpenseForm({ onDone, presetSet }: ExpenseStepProps) {
  const categories = useCategories();
  const sets = useSets();
  const add = useAddExpense();
  const saved = useOutboxResult(onDone);
  // One id per open form, so a double tap or a retry can't add it twice
  const [clientId] = useState(() => crypto.randomUUID());
  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: { categoryId: "", description: "", attribution: presetSet ? [presetSet] : [], date: todayInZone(FARM_TIMEZONE), capitalItem: false, receiptKey: null, reason: "" },
  });
  const [date, amount, categoryId, description] = useWatch({ control: form.control, name: ["date", "amount", "categoryId", "description"] });
  const error = saved.rejected ?? add.error?.message ?? null;
  const failed = categories.error ?? sets.error;
  const category = categories.data?.find((c) => c.id === categoryId);

  const submit = form.handleSubmit(async ({ attribution, reason, capitalItem, ...values }) => {
    const capital = Boolean(category?.isCapitalEligible && capitalItem);
    saved.clear();
    await saved.handle(await add.mutateAsync({ clientId, ...values, ...attributionToApi(attribution), capitalItem: capital }));
  });

  // A blank "what for" is saved as the category name
  if (saved.onPhone) return <SavedOnPhone what={`${naira(amount)} for ${description.trim() || category?.name || "an expense"}`} more={{ label: "Close", onClick: onDone }} />;
  if (failed) return <Notice tone="alert" action={{ label: "Try again", onClick: () => void Promise.all([categories.refetch(), sets.refetch()]) }}>{failed.message}</Notice>;
  if (!categories.data || !sets.data) return <FieldSkeletons count={4} />;
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        {error ? <Notice tone="alert" compact>{error}</Notice> : null}
        <ExpenseFields categories={categories.data} sets={attributionSets(sets.data, date)} askReason={false} showAttributionError={Boolean(form.formState.errors.attribution)} multiple />
        <StepSave label="Save expense" pending={add.isPending} onSave={submit} />
      </form>
    </FormProvider>
  );
}
