// Legend for the growth chart: actual line and the dashed breed standard
import { cn } from "@/utils/cn";

export function GrowthLegend({ theme = "deep" }: { theme?: "deep" | "light" }) {
  const deep = theme === "deep";
  return (
    <div className={cn("flex flex-wrap gap-5 font-reading text-caption", deep ? "text-white/70" : "text-fg-secondary")}>
      <span className="inline-flex items-center gap-2">
        <span className={cn("h-1 w-5.5 rounded-xs", deep ? "bg-white" : "bg-foreground")} aria-hidden />
        Actual
      </span>
      <span className="inline-flex items-center gap-2">
        <span className={cn("w-5.5 border-t-2 border-dashed", deep ? "border-white/50" : "border-fg-disabled")} aria-hidden />
        Breed standard ±5%
      </span>
    </div>
  );
}
