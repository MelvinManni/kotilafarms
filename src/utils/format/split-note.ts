// "Shared with Set 5 · ₦30,000 in all": one Set's share of a bill, naming the others
import type { ExpenseSplit } from "@/types/expense";
import { naira } from "@/utils/format/naira";

export function splitNote(split: ExpenseSplit, setNumber: number | null): string {
  const others = split.sets.filter((n) => n !== setNumber);
  const list = others.length > 1 ? `Sets ${others.slice(0, -1).join(", ")} and ${others.at(-1)}` : `Set ${others[0] ?? "?"}`;
  return `Shared with ${list} · ${naira(split.total)} in all`;
}
