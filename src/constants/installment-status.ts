// How each repayment's status reads in the schedule
import type { TagTone } from "@/components/kotila/tag";
import type { InstallmentStatus } from "@/types/farm-loan";

export const INSTALLMENT_STATUS: Record<InstallmentStatus, { label: string; tone: TagTone }> = {
  paid: { label: "Paid", tone: "success" },
  paid_late: { label: "Paid late", tone: "success" },
  part_paid: { label: "Part paid", tone: "warning" },
  due_today: { label: "Due today", tone: "warning" },
  missed: { label: "Missed", tone: "alert" },
  upcoming: { label: "Upcoming", tone: "neutral" },
};
