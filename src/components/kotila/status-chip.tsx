// Stage of a Set as a tag: Brooding · day 6
import { Tag, type TagTone } from "@/components/kotila/tag";
import { SET_STATUS_LABEL } from "@/constants/set-status-labels";
import type { SetStatus } from "@/types/set-status";

// Brooding = amber, growing = green, selling = blue, closed = grey
const TONE: Record<SetStatus, TagTone> = { brooding: "warning", growing: "success", selling: "deep", closed: "closed" };

export function StatusChip({ status, day, quiet }: { status: SetStatus; day?: number; quiet?: boolean }) {
  const label = SET_STATUS_LABEL[status];
  return (
    <Tag tone={TONE[status]} quiet={quiet}>
      {day === undefined ? label : `${label} · day ${day}`}
    </Tag>
  );
}
