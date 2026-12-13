// Shared look for Kotila inputs: 56px on phones, 44px from md up, hairline border, ink ring on focus
export const inputClasses =
  "h-auto min-h-14 w-full min-w-0 rounded-lg border border-input bg-background px-3 py-1 font-sans text-body font-normal text-foreground tabular-nums shadow-none outline-none placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:ring-3 focus-visible:ring-foreground/10 read-only:bg-surface-subtle read-only:text-fg-secondary disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-fg-disabled aria-invalid:border-danger-border aria-invalid:bg-danger-bg aria-invalid:ring-0 aria-invalid:focus-visible:ring-3 aria-invalid:focus-visible:ring-danger/30 md:min-h-11 md:text-body-dense";

// Pill that marks a value worked out from the other two
export const calculatedPillClasses =
  "pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full bg-secondary px-2 py-0.5 text-caption font-medium text-fg-secondary";

// Unit or currency sign sitting inside an input
export const affixClasses = "pointer-events-none absolute inset-y-0 flex items-center text-label font-medium text-fg-secondary";
