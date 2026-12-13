// Pure step maths for a multi-step flow: which step comes next and which way the panel moves
export type Direction = "forward" | "back";
export type StepState<S extends string> = { step: S; direction: Direction };

export function moveTo<S extends string>(steps: readonly S[], current: S, next: S): StepState<S> {
  return { step: next, direction: steps.indexOf(next) < steps.indexOf(current) ? "back" : "forward" };
}

export function stepAfter<S extends string>(steps: readonly S[], step: S): S | undefined {
  return steps[steps.indexOf(step) + 1];
}

export function stepBefore<S extends string>(steps: readonly S[], step: S): S | undefined {
  const i = steps.indexOf(step);
  return i > 0 ? steps[i - 1] : undefined;
}
