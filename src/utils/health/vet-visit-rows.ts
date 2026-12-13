// Vet visits shaped for the ledger: date, vet, Set or the whole farm, cost and who entered it
import { FARM_TIMEZONE } from "@/constants/farm";
import type { VetVisitRow } from "@/types/health";
import type { LedgerRow } from "@/types/ledger";
import { todayInZone } from "@/utils/dates/today-in-zone";
import { clockTime, farmDay, shortDate } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";

// "Set 4", or "Whole farm" for a visit to every Set
export const vetVisitPlace = (v: VetVisitRow) => (v.setNumber && !v.overhead ? `Set ${v.setNumber}` : "Whole farm");

// When it was entered, in farm time: "13 Dec, 7:25pm"
export const enteredWhen = (at: string) => `${shortDate(todayInZone(FARM_TIMEZONE, new Date(at)), false)}, ${clockTime(at)}`;

export function vetVisitRows(visits: VetVisitRow[]): LedgerRow[] {
  return visits.map((v) => ({
    id: v.id,
    date: farmDay(v.date),
    vet: v.reason ? { value: v.vetName, sub: v.reason } : v.vetName,
    set: { tag: { tone: v.overhead ? ("neutral" as const) : ("success" as const), label: vetVisitPlace(v) } },
    cost: v.cost ? naira(v.cost) : { value: "—", tone: "muted" as const },
    by: { value: v.by.name.split(" ")[0]!, sub: enteredWhen(v.createdAt) },
  }));
}
