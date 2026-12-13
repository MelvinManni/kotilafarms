// Phone tab bar: white with a hairline; a `primary` item is a round ink button with a tooltip; items without href are buttons that call onPress
import Link from "next/link";
import { Tooltip } from "@/components/kotila/tooltip";
import { Icon } from "@/svgs/icon";
import type { TabItem } from "@/types/nav";
import { cn } from "@/utils/cn";

const itemClasses =
  "flex h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-full border-0 bg-transparent text-caption font-medium text-fg-secondary no-underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-secondary aria-[current=page]:text-foreground";

// The primary item is exactly its 56px ink circle, so the focus ring hugs it
const primaryClasses = "size-14 justify-self-center";

export function TabBar({ items, active, onPress }: { items: TabItem[]; active?: string; onPress?: (id: string) => void }) {
  return (
    <nav aria-label="Main" className="grid auto-cols-fr grid-flow-col items-center gap-1 border-t border-border bg-background px-2 pt-1.5 pb-safe-bottom-3">
      {items.map((it) => {
        const classes = cn(itemClasses, it.primary && primaryClasses);
        const content = it.primary ? (
          <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft-lg">
            <Icon name={it.icon ?? "plus"} size={24} strokeWidth={2.6} />
          </span>
        ) : (
          <>
            {it.icon ? <Icon name={it.icon} size={22} /> : null}
            {it.label}
          </>
        );
        // Only the icon-only primary item needs a spoken name; the rest show theirs
        const label = it.primary ? it.label : undefined;
        const control = it.href ? (
          <Link key={it.id} href={it.href} aria-label={label} aria-current={active === it.id ? "page" : undefined} className={classes}>
            {content}
          </Link>
        ) : (
          <button key={it.id} type="button" aria-label={label} onClick={() => onPress?.(it.id)} className={classes}>
            {content}
          </button>
        );
        return it.primary ? (
          <Tooltip key={it.id} label={it.label}>
            {control}
          </Tooltip>
        ) : (
          control
        );
      })}
    </nav>
  );
}
