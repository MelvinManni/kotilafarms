"use client";
// The view a section shows, kept in ?view= so a reload or a shared link opens it again; the first view leaves the URL bare
import { useSearchParams } from "next/navigation";
import { replaceSearch } from "@/lib/nav/replace-search";
import { pickView } from "@/utils/nav/url-view";

export function useUrlView<V extends string>(views: readonly V[], fallback: V): [V, (view: V) => void] {
  const params = useSearchParams();
  const view = pickView(views, params.get("view"), fallback);
  const setView = (next: V) => replaceSearch({ view: next === fallback ? null : next });
  return [view, setView];
}
