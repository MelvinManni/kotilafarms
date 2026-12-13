"use client";
// New sale on /sales: opened by ?new=1 (Quick actions) or the page's own buttons; closing drops ?new= and keeps the view
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { replaceSearch } from "@/lib/nav/replace-search";

export function useNewSaleUrl() {
  const params = useSearchParams();
  const fromUrl = Boolean(params.get("new"));
  const [open, setOpen] = useState(fromUrl);
  const [urlAsked, setUrlAsked] = useState(fromUrl);
  // ?new=1 arriving while the page is open (Quick actions used on Sales) opens it too
  if (fromUrl !== urlAsked) {
    setUrlAsked(fromUrl);
    if (fromUrl) setOpen(true);
  }
  return {
    newSaleOpen: open,
    openNewSale: () => setOpen(true),
    // Closes at once; the URL drops ?new= with no page load, so it closes offline too
    closeNewSale: () => {
      setOpen(false);
      if (params.get("new")) replaceSearch({ new: null });
    },
  };
}
