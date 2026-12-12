// Text link or button at the top right of a panel
import Link from "next/link";
import type { ActionObject } from "@/types/action";
import { cn } from "@/utils/cn";

const classes = "text-label font-medium whitespace-nowrap text-brand-deep underline-offset-3 no-underline hover-fine:underline";

export function PanelAction({ action, onDeep }: { action: ActionObject; onDeep?: boolean }) {
  const tone = onDeep ? "text-background hover-fine:text-background/80" : "";
  if (action.href) {
    return (
      <Link href={action.href} onClick={action.onClick} className={cn(classes, tone)}>
        {action.label}
      </Link>
    );
  }
  return (
    <button type="button" onClick={action.onClick} className={cn(classes, tone, "cursor-pointer")}>
      {action.label}
    </button>
  );
}
