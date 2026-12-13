"use client";
// One shell for a whole multi-step task: back, the title (which is the progress), close; one mounted step; the primary action in the footer
import type { ReactNode } from "react";
import { Sheet } from "@/components/kotila/sheet";
import { StepPanel } from "@/components/kotila/step-flow/step-panel";
import type { Direction } from "@/components/kotila/step-flow/step-state";

type StepFlowProps = {
  title: ReactNode;
  description?: ReactNode;
  step: string;
  direction: Direction;
  open?: boolean;
  wide?: boolean;
  // Pass from the second step on; leave out on the first
  onBack?: () => void;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
};

export function StepFlow({ title, description, step, direction, open, wide, onBack, onClose, footer, children }: StepFlowProps) {
  return (
    <Sheet title={title} description={description} open={open} wide={wide} onBack={onBack} onClose={onClose} footer={footer}>
      <StepPanel step={step} direction={direction}>
        {children}
      </StepPanel>
    </Sheet>
  );
}
