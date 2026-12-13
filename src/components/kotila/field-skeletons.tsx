// Placeholder fields while a form's lists (Sets, categories, feeds) load
import { Skeleton } from "@/components/ui/skeleton";

export function FieldSkeletons({ count = 3 }: { count?: number }) {
  return (
    <div aria-hidden className="flex flex-col gap-5">
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} className="h-14 rounded-lg md:h-11" />)}
    </div>
  );
}
