// One face, one size step and one weight per text role; call sites use a role, never raw sizes
export const TYPE = {
  // Regular, not bold: Instrument Serif ships only one weight
  pageTitle: "font-display text-page-title font-normal text-balance",
  title: "font-sans text-title-5 font-bold text-balance",
  heading: "font-sans text-title-6 font-bold text-balance",
  label: "font-sans text-label font-medium",
  cell: "font-sans text-label font-normal",
  stat: "font-sans text-title-5 font-bold tabular-nums",
  prose: "font-reading text-body-dense font-normal",
  caption: "font-reading text-caption font-normal text-fg-secondary",
  input: "font-sans text-body md:text-body-dense",
  code: "font-mono text-caption",
} as const;
