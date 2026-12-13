// A Set's part of an expense: a capital item spread over n Sets counts one nth, anything else in full
export type ShareableExpense = { amount: number; capital: boolean; spread: number | null };

export function setShareOf(e: ShareableExpense): number {
  return e.capital && e.spread ? Math.round(e.amount / e.spread) : e.amount;
}
