// Chart greys in series order (ink, then two greys; lines after the third repeat them dashed) and chart text
export type ChartTone = "ink" | "grey-2" | "grey-3";
export type ChartSwatch = ChartTone | "dashed" | "dashed-grey-2" | "dashed-grey-3";

const TONES: ChartTone[] = ["ink", "grey-2", "grey-3"];

export const TONE_FILL: Record<ChartTone, string> = { ink: "fill-foreground", "grey-2": "fill-chart-3", "grey-3": "fill-chart-1" };
export const TONE_STROKE: Record<ChartTone, string> = { ink: "stroke-foreground", "grey-2": "stroke-chart-3", "grey-3": "stroke-chart-1" };

// The nth series' grey, unless the screen picked one (e.g. soft grey for money out)
export function seriesTone(index: number, tone?: ChartTone): ChartTone {
  return tone ?? TONES[index % TONES.length]!;
}

export function lineDashed(index: number, dashed?: boolean): boolean {
  return dashed ?? index >= TONES.length;
}

export function swatchFor(tone: ChartTone, dashed = false): ChartSwatch {
  if (!dashed) return tone;
  return tone === "ink" ? "dashed" : `dashed-${tone}`;
}

// The viewBox is fixed, so text steps up in viewBox units as the chart narrows and stays about 11–15px on screen
export const CHART_TEXT = "text-title-5 @md:text-body @2xl:text-caption @4xl:text-small";
export const AXIS_TEXT = `fill-fg-secondary ${CHART_TEXT}`;

// Below these container widths some labels hide so they don't run into each other
export const HIDE_NARROW = "hidden @md:inline";
export const HIDE_BELOW_WIDE = "hidden @2xl:inline";
