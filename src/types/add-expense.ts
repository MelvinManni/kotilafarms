// Where Add an expense opens: the Feed / Health / Others picker, or straight on one form
export type ExpenseKind = "feed" | "health" | "others";
export type ExpenseSub = "bags" | "ingredients" | "medicine" | "vet";
export type AddExpenseStart = "picker" | "feed" | "ingredients" | "medicine" | "vet" | "others";
export type AddExpenseStep = "pick" | "form";
export type StartState = { step: AddExpenseStep; kind: ExpenseKind | null; sub: ExpenseSub | null };
