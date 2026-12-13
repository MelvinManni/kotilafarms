// The views on /health, in tab order; ?view= picks one and Schedule is the default
export const HEALTH_VIEWS = ["schedule", "medicine", "vet-visits"] as const;
export type HealthView = (typeof HEALTH_VIEWS)[number];

export const HEALTH_VIEW_LABEL: Record<HealthView, string> = { schedule: "Schedule", medicine: "Medicine", "vet-visits": "Vet visits" };
