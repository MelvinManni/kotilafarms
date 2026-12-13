// Route-level fallback inside the app frame: the progress bar and a skeleton in the page's place
import { ContentSkeleton } from "@/components/layout/content-skeleton";
import { RouteProgress } from "@/components/layout/route-progress";

export default function Loading() {
  return (
    <>
      <RouteProgress />
      <ContentSkeleton />
    </>
  );
}
