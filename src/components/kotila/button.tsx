// Pill button; one primary (ink) per view, lg on entry screens, xl for the phone's main action
import Link from "next/link";
import type { ReactNode } from "react";
import { cva } from "class-variance-authority";
// Base UI directly, not shadcn's Button: its variants add hover text colours we don't want
import { Button as ButtonBase } from "@base-ui/react/button";
import { Icon } from "@/svgs/icon";
import type { IconName } from "@/svgs/icon-paths";
import { cn } from "@/utils/cn";

export const kotilaButtonVariants = cva(
  "relative inline-flex h-auto min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-transparent px-5 font-sans text-label font-medium whitespace-nowrap no-underline select-none outline-none transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-out-strong focus-visible:ring-3 focus-visible:ring-ring/15 active:translate-y-px disabled:pointer-events-none disabled:border-transparent disabled:bg-surface-disabled disabled:text-fg-disabled aria-disabled:pointer-events-none aria-disabled:border-transparent aria-disabled:bg-surface-disabled aria-disabled:text-fg-disabled aria-busy:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover-fine:bg-primary/90 aria-expanded:bg-primary/90",
        secondary: "bg-secondary text-foreground hover-fine:bg-secondary/80 aria-expanded:bg-secondary/80",
        outline: "border-border bg-background text-foreground hover-fine:bg-muted aria-expanded:bg-muted",
        quiet: "px-3 text-foreground hover-fine:bg-secondary/70 aria-expanded:bg-secondary/70",
        inverse: "bg-white text-foreground hover-fine:bg-white/80",
        danger: "bg-danger-bg text-danger hover-fine:bg-danger-bg/90",
        dangerSolid: "bg-danger text-white hover-fine:bg-danger/90",
        owed: "bg-warning-bg text-warning-fg hover-fine:bg-warning-bg/90",
      },
      size: {
        md: "",
        lg: "min-h-14 px-6 text-body",
        xl: "min-h-16 px-7 text-body press-soft",
      },
      full: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "secondary", size: "md", full: false },
  },
);

export type ButtonVariant = "primary" | "secondary" | "outline" | "quiet" | "inverse" | "danger" | "dangerSolid" | "owed";

type ButtonProps = {
  variant?: ButtonVariant;
  size?: "md" | "lg" | "xl";
  icon?: IconName;
  full?: boolean;
  href?: string;
  // A file to save (e.g. a PDF): a plain link, not page navigation
  download?: boolean;
  disabled?: boolean;
  // Shows a spinner over the label; the label stays so the width doesn't jump
  loading?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  className?: string;
  children?: ReactNode;
};

export function Button({ variant, size, icon, full, href, download, disabled, loading, type = "button", onClick, className, children }: ButtonProps) {
  const classes = cn(kotilaButtonVariants({ variant, size, full }), className);
  const content = (
    <>
      {icon ? <Icon name={icon} size={size === "xl" ? 22 : 18} strokeWidth={2.4} /> : null}
      {children}
      {loading ? (
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-foreground/40 text-white" aria-hidden>
          {/* A lone spinner keeps spinning under reduced motion: frozen, it would look broken */}
          <Icon name="sync" size={14} className="animate-spin" />
        </span>
      ) : null}
    </>
  );
  if (href && download) {
    return (
      <a href={href} download className={classes} aria-disabled={disabled || undefined} onClick={onClick}>
        {content}
      </a>
    );
  }
  if (href) {
    return (
      <Link href={href} className={classes} aria-disabled={disabled || undefined} onClick={onClick}>
        {content}
      </Link>
    );
  }
  return (
    <ButtonBase type={type} className={classes} disabled={disabled} aria-busy={loading || undefined} onClick={onClick}>
      {content}
    </ButtonBase>
  );
}
