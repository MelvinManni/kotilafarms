// Owner, Manager or Recorder as a small badge
import { Badge } from "@/components/ui/badge";
import { ROLE_LABEL, type Role } from "@/types/role";
import { cn } from "@/utils/cn";

const TONES: Record<Role, string> = {
  owner: "bg-primary text-primary-foreground",
  manager: "bg-accent text-accent-foreground",
  recorder: "bg-secondary text-foreground",
};

export function RoleBadge({ role }: { role: Role }) {
  return <Badge className={cn("h-5 rounded-full border-0 px-2 py-0 text-caption font-medium", TONES[role])}>{ROLE_LABEL[role]}</Badge>;
}
