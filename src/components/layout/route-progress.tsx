// 2px ink bar along the top of the viewport while a route loads
export function RouteProgress() {
  return <div role="progressbar" aria-label="The page is loading" className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-foreground animate-progress motion-reduce:w-1/3" />;
}
