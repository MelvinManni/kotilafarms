"use client";
// Explains a thing in one short line: wraps a control (tooltip on hover or focus), or shows an info icon (tap or hover)
import type { ReactElement } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip } from "@/components/kotila/tooltip";
import { Icon } from "@/svgs/icon";
import { cn } from "@/utils/cn";

type HintProps = {
  // Plain words, straight to the point, no em dashes (checked by hint-messages.test.ts)
  message: string;
  children?: ReactElement;
  // Names the info icon for screen readers, e.g. "About the bulk rate"
  label?: string;
  side?: "above" | "below";
  className?: string;
};

const bubble = "max-w-xs rounded-sm border-0 bg-overlay-ink px-2 py-1 font-reading text-caption font-medium text-white shadow-none ring-0";

export function Hint({ message, children, label = "What this means", side = "above", className }: HintProps) {
  if (children) return <Tooltip label={message} placement={side}>{children}</Tooltip>;
  // Phones have no hover, so the icon opens on tap as well
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={150}
        aria-label={label}
        className={cn("relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 align-middle text-fg-secondary outline-none before:absolute before:-inset-2.5 hover-fine:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", className)}
      >
        <Icon name="info" size={16} />
      </PopoverTrigger>
      <PopoverContent side={side === "below" ? "bottom" : "top"} sideOffset={8} className={cn(bubble, "w-auto")}>
        {message}
      </PopoverContent>
    </Popover>
  );
}
