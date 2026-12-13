"use client";
// Cash in (ink) and out (soft grey) for the last six months; taller on phones so the bars stay readable
import { useId } from "react";
import { BarChart } from "@/components/kotila/charts/bar-chart";
import { useMediaQuery } from "@/hooks/use-media-query";
import { TYPE } from "@/lib/type-roles";
import type { CashPayload } from "@/types/finance";
import { cn } from "@/utils/cn";

export function CashMonthChart({ months }: { months: CashPayload["byMonth"] }) {
  const phone = useMediaQuery("(max-width: 639px)");
  const titleId = useId();
  const series = [
    { id: "in", label: "Money in", values: months.map((m) => m.in) },
    { id: "out", label: "Money out", values: months.map((m) => m.out), tone: "grey-2" as const },
  ];
  return (
    <section className="flex flex-col gap-2" aria-labelledby={titleId}>
      <h3 id={titleId} className={cn(TYPE.heading, "m-0")}>Cash in and out by month</h3>
      <p className={cn(TYPE.caption, "m-0")}>The last six months, not only since the last count</p>
      <BarChart categories={months.map((m) => m.label)} series={series} format="naira" ariaLabel="Cash in and out by month" height={phone ? 260 : 200} />
    </section>
  );
}
