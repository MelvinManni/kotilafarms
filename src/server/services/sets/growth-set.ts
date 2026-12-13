// Of the weighed Sets given, the one furthest under its breed standard (leads the growth panel), with its weights
import "server-only";
import type { Executor } from "@/db";
import { listWeights } from "@/server/services/weights";
import { eachQuery } from "@/server/queries";
import type { SetWeights } from "@/types/weight";
import { growthSummary } from "@/utils/metrics/growth-summary";

export async function growthSetFor(db: Executor, weighedSetIds: string[]): Promise<{ setId: string; weights: SetWeights } | null> {
  const gaps = await eachQuery(db, weighedSetIds, async (setId) => {
    const weights = await listWeights(db, setId);
    return { setId, weights, gap: growthSummary(weights.samples, weights.standard)?.gap ?? 0 };
  });
  const lead = gaps.sort((a, b) => a.gap - b.gap)[0];
  return lead ? { setId: lead.setId, weights: lead.weights } : null;
}
