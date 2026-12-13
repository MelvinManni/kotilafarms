// What every form step of Add an expense takes: close the flow when done, and the Set it opened for
export type ExpenseStepProps = { onDone: () => void; presetSet?: string };
