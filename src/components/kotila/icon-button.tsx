"use client";
// Round icon-only button; `label` is both the aria-label and the tooltip
// Base UI directly, not shadcn's Button, so hover keeps the icon colour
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
  disabled?: boolean;
  onClick?: () => void;
};

export function IconButton({ icon, label, tooltip, variant = "default", size = "md", tooltipPlacement, tooltipOpen, disabled, onClick }: IconButtonProps) {
  return (
    <Tooltip label={tooltip ?? label} placement={tooltipPlacement} open={tooltipOpen}>
      <ButtonBase
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-background p-0 text-foreground outline-none transition-[background-color,border-color,box-shadow,transform] duration-200 ease-out-strong hover-fine:bg-muted focus-visible:ring-3 focus-visible:ring-ring/15 active:scale-96 disabled:pointer-events-none disabled:border-transparent disabled:bg-surface-disabled disabled:text-fg-disabled",
          variant === "ghost" && "border-transparent bg-transparent hover-fine:bg-secondary/70",
          size === "lg" && "size-14",
        )}
      >
        <Icon name={icon} size={size === "lg" ? 24 : 20} />
      </ButtonBase>
    </Tooltip>
  );
}
