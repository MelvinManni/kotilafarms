// A farm loan's status tag: paid off, repayments missed, or on track
import type { TagTone } from "@/components/kotila/tag";
import type { LoanPosition } from "@/types/farm-loan";

export function loanTag(p: LoanPosition): { tone: TagTone; label: string } {
  if (p.paidOff) return { tone: "success", label: "Paid off" };
  if (p.missed.count) return { tone: "alert", label: p.missed.count === 1 ? "1 missed" : `${p.missed.count} missed` };
  return { tone: "deep", label: "On track" };
}
