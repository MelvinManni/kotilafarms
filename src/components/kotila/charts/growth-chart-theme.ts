// Ink for the Set's own line, a quiet grey for the standard, the warning tint for the late zone, red only for the gap
export type ChartTheme = {
  grid: string; axis: string; label: string; text: string; ground: string; zone: string;
  actualStroke: string; actualFill: string; gapStroke: string; gapText: string; gapSub: string;
  band: string; standard: string; standardFill: string; today: string; calloutBox: string; calloutTitle: string; calloutSub: string;
};

export const CHART_THEMES: Record<"deep" | "light", ChartTheme> = {
  deep: {
    grid: "stroke-white/10", axis: "stroke-white/30", label: "fill-white/70", text: "fill-white", ground: "fill-foreground",
    zone: "fill-white/5", actualStroke: "stroke-white", actualFill: "fill-white", gapStroke: "stroke-danger-on-dark",
    gapText: "fill-danger-on-dark", gapSub: "fill-white/70", band: "fill-white/10", standard: "stroke-white/50",
    standardFill: "fill-white/50", today: "stroke-white/40", calloutBox: "fill-white", calloutTitle: "fill-foreground", calloutSub: "fill-fg-secondary",
  },
  light: {
    grid: "stroke-border-soft", axis: "stroke-border", label: "fill-fg-secondary", text: "fill-foreground", ground: "fill-white",
    zone: "fill-warning-bg", actualStroke: "stroke-foreground", actualFill: "fill-foreground", gapStroke: "stroke-danger",
    gapText: "fill-danger", gapSub: "fill-danger", band: "fill-chart-1/50", standard: "stroke-fg-disabled",
    standardFill: "fill-fg-disabled", today: "stroke-fg-disabled", calloutBox: "fill-foreground", calloutTitle: "fill-white", calloutSub: "fill-white/70",
  },
};
