// Changes the address bar's query with no page load or server call (works offline); Next keeps useSearchParams in step
import { searchWith } from "@/utils/nav/url-view";

export function replaceSearch(changes: Record<string, string | null>) {
  const { pathname, search, hash } = window.location;
  window.history.replaceState(null, "", `${pathname}${searchWith(search, changes)}${hash}`);
}
