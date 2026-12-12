// Shared cell classes for LedgerTable: alignment, edge padding, the pinned first column
export const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;

// Wider padding on the outer edges lines the table up with its panel
export const EDGE = "first:pl-5 last:pr-5";

// The first column stays put while the rest scroll sideways
export const PINNED = "sticky left-0";

// Header cells: quiet fill, sentence case, no uppercase
export const HEAD_CELL = "h-auto bg-surface-subtle px-4 py-2.5 text-label font-medium whitespace-nowrap text-fg-secondary shadow-table-header";
