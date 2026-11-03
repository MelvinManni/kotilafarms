"use client";
// The number the next new Set gets, with a way to change it
import { useState } from "react";
import { Figure } from "@/components/kotila/figure";
import { Notice } from "@/components/kotila/notice";
import { Panel } from "@/components/kotila/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { NextSetNumberSheet } from "@/components/settings/next-set-number-sheet";
import { useNextSetNumber } from "@/hooks/queries/use-next-set-number";

export function NextSetNumberPanel() {
  const next = useNextSetNumber();
  const [open, setOpen] = useState(false);
  return (
    <Panel
      title="Next new Set"
      info="Change it if a Set was started by mistake and removed."
      action={next.data ? { label: "Change", onClick: () => setOpen(true) } : undefined}
    >
      {next.isError ? (
        <Notice tone="alert" compact action={{ label: "Try again", onClick: () => next.refetch() }}>{next.error.message}</Notice>
      ) : next.data ? (
        <Figure label="Will be" value={`Set ${next.data.next}`} sub={next.data.lowest > 1 ? `Highest number in use: Set ${next.data.lowest - 1}` : "No Sets yet"} />
      ) : (
        <Skeleton className="h-14 w-40" />
      )}
      {open && next.data ? <NextSetNumberSheet current={next.data} onClose={() => setOpen(false)} /> : null}
    </Panel>
  );
}
