"use client";
// Dark tooltip bubble on hover or focus; `open` forces it visible
import type { ReactElement, ReactNode } from "react";
import { Tooltip as TooltipRoot, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type TooltipProps = {
  label: ReactNode;
  placement?: "above" | "below";
  open?: boolean;
  children: ReactElement;
};

export function Tooltip({ label, placement = "above", open, children }: TooltipProps) {
  return (
    <TooltipRoot open={open}>
      <TooltipTrigger render={children} />
      <TooltipContent
        side={placement === "below" ? "bottom" : "top"}
        sideOffset={8}
        className="max-w-xs rounded-sm bg-overlay-ink px-2 py-1 font-reading text-caption font-medium text-white duration-150"
      >
        {label}
      </TooltipContent>
    </TooltipRoot>
  );
}
