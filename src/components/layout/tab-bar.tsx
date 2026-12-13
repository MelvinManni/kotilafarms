// Phone tab bar: white with a hairline; a `primary` item shows as a round ink button; items without href are buttons
import Link from "next/link";
import { Icon } from "@/svgs/icon";
import type { TabItem } from "@/types/nav";

const itemClasses =
  "flex h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-full border-0 bg-transparent text-caption font-medium text-fg-secondary no-underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-secondary aria-[current=page]:text-foreground";

export function TabBar({ items, active, onPress }: { items: TabItem[]; active?: string; onPress?: (id: string) => void }) {
  return (
    <nav aria-label="Main" className="grid auto-cols-fr grid-flow-col items-center gap-1 border-t border-border bg-background px-2 pt-1.5 pb-safe-bottom-3">
      {items.map((it) => {
        const content = it.primary ? (
          <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft-lg">
            <Icon name={it.icon ?? "plus"} size={24} strokeWidth={2.6} />
          </span>
        ) : (
          <>
            {it.icon ? <Icon name={it.icon} size={22} /> : null}
            {it.label}
          </>
        );
        const label = it.primary ? it.label : undefined;
        if (!it.href)
          return (
            <button key={it.id} type="button" aria-label={label} onClick={() => onPress?.(it.id)} className={itemClasses}>
              {content}
            </button>
          );
        return (
          <Link key={it.id} href={it.href} aria-label={label} aria-current={active === it.id ? "page" : undefined} className={itemClasses}>
            {content}
          </Link>
        );
      })}
    </nav>
  );
}
