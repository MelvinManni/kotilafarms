// Placeholder cards drawn in a view's layout while its panels load
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";

export function PanelSkeletons({ count = 2, className }: { count?: number; className?: string }) {
  return (
    <div aria-hidden className={cn("grid gap-4", className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:p-5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ))}
    </div>
  );
}
