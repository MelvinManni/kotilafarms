// A big ink button for one Set (log today, weigh), or a quiet white one once it's done
import Link from "next/link";
import { Icon } from "@/svgs/icon";
import { cn } from "@/utils/cn";

type SetActionLinkProps = { href: string; title: string; detail: string; done?: boolean };

export function SetActionLink({ href, title, detail, done }: SetActionLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "flex h-19 items-center gap-3.5 rounded-xl pr-4.5 pl-5 no-underline outline-none focus-visible:ring-3 focus-visible:ring-ring/15",
        done ? "border border-border bg-background text-foreground hover-fine:bg-muted" : "bg-primary text-primary-foreground hover-fine:bg-primary/90",
      )}
    >
      <span className="flex grow flex-col gap-0.5">
        <strong className="text-title-6 font-bold">{title}</strong>
        <span className={cn("font-reading text-caption", done ? "text-fg-secondary" : "text-background/80")}>{detail}</span>
      </span>
      <span className={cn("flex size-11 items-center justify-center rounded-full", done ? "bg-success-bg text-success-fg" : "bg-white/20")}>
        <Icon name={done ? "check" : "chevron-right"} />
      </span>
    </Link>
  );
}
