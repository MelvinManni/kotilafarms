"use client";
// Dev preview: a three-step flow in one shell, the title as the progress
import { useState } from "react";
import { Button } from "@/components/kotila/button";
import { MoneyInput } from "@/components/kotila/fields/money-input";
import { TextInput } from "@/components/kotila/fields/text-input";
import { Segmented } from "@/components/kotila/segmented";
import { StepFlow } from "@/components/kotila/step-flow/step-flow";
import { useStepFlow } from "@/components/kotila/step-flow/use-step-flow";
import { PreviewSection } from "@/components/dev/preview-section";

const STEPS = ["type", "details", "done"] as const;
const TITLES = { type: "What kind of expense?", details: "Expense details", done: "Saved" } as const;

export function StepFlowPreview() {
  const [open, setOpen] = useState(false);
  const flow = useStepFlow(STEPS);
  const start = () => {
    flow.reset();
    setOpen(true);
  };
  return (
    <PreviewSection title="Step flow">
      <div className="flex gap-3">
        <Button onClick={start}>Open a three-step flow</Button>
      </div>
      {open ? (
        <StepFlow
          title={TITLES[flow.step]}
          step={flow.step}
          direction={flow.direction}
          onBack={flow.isFirst ? undefined : flow.back}
          onClose={() => setOpen(false)}
          footer={
            flow.isLast ? (
              <Button variant="primary" onClick={() => setOpen(false)}>Done</Button>
            ) : (
              <Button variant="primary" onClick={flow.next}>Continue</Button>
            )
          }
        >
          {flow.step === "type" ? <Segmented label="Type" options={["Feed", "Health", "Others"]} defaultValue="Others" /> : null}
          {flow.step === "details" ? (
            <div className="flex flex-col gap-4">
              <MoneyInput label="Amount" required />
              <TextInput label="What for" optional />
            </div>
          ) : null}
          {flow.step === "done" ? <p className="m-0 font-reading text-body-dense text-fg-secondary">Expense saved. This is only a preview.</p> : null}
        </StepFlow>
      ) : null}
    </PreviewSection>
  );
}
