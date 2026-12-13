// A short, plain name for an outbox entry: "Set 4 log · Fri 25 Sep", "Expense · ₦12,000 · Diesel", "Vet visit · Fri 25 Sep"
import type { OutboxItem } from "@/lib/offline/outbox-types";
import { farmDay } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";

export function describeItem(item: OutboxItem, setNumber: (setId: string) => number | undefined): string {
  const p = item.payload;
  const set = typeof p.setId === "string" ? setNumber(p.setId) : undefined;
  const day = () => farmDay(String(p.date));
  if (item.type === "dailyLog.upsert") return `${set ? `Set ${set}` : "Daily"} log · ${day()}`;
  if (item.type === "weightSample.create") return `${set ? `Set ${set}` : ""} weights · ${Array.isArray(p.weightsGrams) ? p.weightsGrams.length : 0} birds · ${day()}`;
  if (item.type === "feedPurchase.create") return `Feed purchase · ${day()}`;
  if (item.type === "ingredientPurchase.create") return `Ingredients · ${day()}`;
  if (item.type === "healthRecord.create") return `Medicine · ${String(p.item ?? "")}`;
  if (item.type === "vetVisit.create") return `Vet visit · ${day()}`;
  // The description is optional, so leave it off when blank
  const what = typeof p.description === "string" && p.description.trim() ? ` · ${p.description.trim()}` : "";
  return `Expense · ${naira(Number(p.amount))}${what}`;
}
