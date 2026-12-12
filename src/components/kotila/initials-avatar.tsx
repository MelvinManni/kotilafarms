// Round avatar with a person's initials
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/utils/format/initials";
import { cn } from "@/utils/cn";

const SIZES = { sm: "size-7 text-caption", md: "size-10 text-label", lg: "size-13 text-title-6" };

export function InitialsAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  return (
    <Avatar aria-hidden className={cn("shrink-0 after:hidden", SIZES[size])}>
      <AvatarFallback className="bg-secondary font-sans font-medium text-foreground">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}
