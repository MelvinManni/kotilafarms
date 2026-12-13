"use client";
// Change a saved expense in a sheet (bottom sheet on phones): the same fields as adding one, for one Set or overhead
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { attributionSets } from "@/utils/sets/attribution-sets";
import { ExpenseFields } from "@/components/expenses/expense-fields";
import { attributionToApi, expenseFormSchema, type ExpenseFormValues } from "@/components/expenses/expense-form-schema";
import { Button } from "@/components/kotila/button";
import { FieldSkeletons } from "@/components/kotila/field-skeletons";
import { Notice } from "@/components/kotila/notice";
import { Sheet } from "@/components/kotila/sheet";
import { OVERHEAD } from "@/constants/attribution";
import { FARM_TIMEZONE } from "@/constants/farm";
import { useCategories, useEditExpense } from "@/hooks/queries/use-expenses";
import { useSets } from "@/hooks/queries/use-sets";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { ExpenseRow } from "@/types/expense";
import { todayInZone } from "@/utils/dates/today-in-zone";

type EditExpenseSheetProps = { expense: ExpenseRow; onClose: () => void; extraActions?: React.ReactNode };

export function EditExpenseSheet({ expense, onClose, extraActions }: EditExpenseSheetProps) {
  const phone = useMediaQuery("(max-width: 1023px)");
  const categories = useCategories();
  const sets = useSets();
  const edit = useEditExpense();
  const today = todayInZone(FARM_TIMEZONE);
  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: { amount: expense.amount, categoryId: expense.category.id, description: expense.description, attribution: expense.overhead ? [OVERHEAD] : expense.setId ? [expense.setId] : [], date: expense.date, capitalItem: expense.capitalItem, receiptKey: expense.receiptKey, reason: "" },
  });
  const [date, amount] = useWatch({ control: form.control, name: ["date", "amount"] });
  const askReason = expense.date < today && amount !== expense.amount;
  const failed = categories.error ?? sets.error;

  const submit = form.handleSubmit(({ attribution, reason, capitalItem, ...values }) => {
    if (askReason && !reason.trim()) return form.setError("reason", { message: "Say why you're changing the amount after the day." });
    const capital = Boolean(categories.data?.find((c) => c.id === values.categoryId)?.isCapitalEligible && capitalItem);
    edit.mutate({ id: expense.id, ...values, ...attributionToApi(attribution), capitalItem: capital, baseVersion: expense.version, reason: reason.trim() || undefined }, { onSuccess: onClose });
  });

  return (
    <Sheet
      variant={phone ? "sheet" : "modal"}
      title="Change expense"
      description="Saved to the farm records with your name."
      onClose={onClose}
      footer={
        <>
          {extraActions}
          <Button variant="primary" size="lg" onClick={submit} disabled={edit.isPending || !categories.data || !sets.data}>
            {edit.isPending ? "Saving…" : "Save changes"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          {edit.error ? <Notice tone="alert" compact>{edit.error.message}</Notice> : null}
          {categories.data && sets.data ? (
            <ExpenseFields categories={categories.data} sets={attributionSets(sets.data, date)} askReason={askReason} showAttributionError={Boolean(form.formState.errors.attribution)} multiple={false} />
          ) : failed ? (
            <Notice tone="alert" action={{ label: "Try again", onClick: () => void Promise.all([categories.refetch(), sets.refetch()]) }}>{failed.message}</Notice>
          ) : (
            <FieldSkeletons />
          )}
        </form>
      </FormProvider>
    </Sheet>
  );
}
