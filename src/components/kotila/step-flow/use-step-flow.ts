"use client";
// State for a step flow: the current step, which way it moved, and next / back / reset. Pass a constant steps array.
import { useCallback, useState } from "react";
import { firstStep, moveTo, stepAfter, stepBefore, type StepState } from "@/components/kotila/step-flow/step-state";

export function useStepFlow<S extends string>(steps: readonly S[], initial: S = firstStep(steps)) {
  const [state, setState] = useState<StepState<S>>({ step: initial, direction: "forward" });
  const goTo = useCallback((next: S) => setState((s) => moveTo(steps, s.step, next)), [steps]);
  const next = useCallback(() => setState((s) => {
    const n = stepAfter(steps, s.step);
    return n ? moveTo(steps, s.step, n) : s;
  }), [steps]);
  const back = useCallback(() => setState((s) => {
    const p = stepBefore(steps, s.step);
    return p ? moveTo(steps, s.step, p) : s;
  }), [steps]);
  // Call this when the flow opens, never when it closes
  const reset = useCallback(() => setState({ step: initial, direction: "forward" }), [initial]);
  return {
    step: state.step,
    direction: state.direction,
    goTo,
    next,
    back,
    reset,
    isFirst: stepBefore(steps, state.step) === undefined,
    isLast: stepAfter(steps, state.step) === undefined,
  };
}
