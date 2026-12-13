"use client";
// Round icon-only button; `label` is both the aria-label and the tooltip; with `href` it is a link
// Base UI directly, not shadcn's Button, so hover keeps the icon colour
import Link from "next/link";
import { Button as ButtonBase } from "@base-ui/react/button";
import { Tooltip } from "@/components/kotila/tooltip";
import { Icon } from "@/svgs/icon";
import type { IconName } from "@/svgs/icon-paths";
import { cn } from "@/utils/cn";

type IconButtonProps = {
  icon: IconName;
  label: string;
  tooltip?: string;
  variant?: "default" | "ghost";
  size?: "md" | "lg";
  tooltipPlacement?: "above" | "below";
  tooltipOpen?: boolean;
  // Goes to a page instead of running onClick (e.g. the top bar's back)
  href?: string;
  disabled?: boolean;
  onClick?: () => void;
};

export function IconButton({ icon, label, tooltip, variant = "default", size = "md", tooltipPlacement, tooltipOpen, href, disabled, onClick }: IconButtonProps) {
  const classes = cn(
    "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-background p-0 text-foreground no-underline outline-none hover-fine:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-96 disabled:pointer-events-none disabled:border-transparent disabled:bg-surface-disabled disabled:text-fg-disabled",
    variant === "ghost" && "border-transparent bg-transparent hover-fine:bg-secondary/70",
    size === "lg" && "size-14",
  );
  const glyph = <Icon name={icon} size={size === "lg" ? 24 : 20} />;
  return (
    <Tooltip label={tooltip ?? label} placement={tooltipPlacement} open={tooltipOpen}>
      {href ? (
        <Link href={href} aria-label={label} onClick={onClick} className={classes}>
          {glyph}
        </Link>
      ) : (
        <ButtonBase type="button" aria-label={label} disabled={disabled} onClick={onClick} className={classes}>
          {glyph}
        </ButtonBase>
      )}
    </Tooltip>
  );
}
