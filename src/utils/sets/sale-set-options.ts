// Sets a sale can be put on, labelled with status and age (closed Sets say when)
import type { SetSummary } from "@/types/sets";

export const saleSetOptions = (sets: SetSummary[]) =>
  sets.map((s) => ({ value: s.id, label: s.status === "closed" ? `Set ${s.number} · closed ${s.closedOn}` : `Set ${s.number} · ${s.status}, day ${s.dayOfAge}` }));
