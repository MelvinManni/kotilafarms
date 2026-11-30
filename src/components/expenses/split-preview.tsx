// What each Set pays when one bill is shared: the amount split evenly, in Set order
import { naira } from "@/utils/format/naira";
import { splitAmount } from "@/utils/metrics/split-amount";

type SplitPreviewProps = { amount: number | null | undefined; sets: { id: string; label: string; number?: number }[]; picked: string[] };

export function SplitPreview({ amount, sets, picked }: SplitPreviewProps) {
  const chosen = sets.filter((s) => picked.includes(s.id)).sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
  if (chosen.length < 2) return null;
  const shares = amount ? splitAmount(amount, chosen.length) : null;
  return (
    <p className="m-0 text-caption font-medium text-ink-muted" aria-live="polite">
      {shares ? `Shared evenly: ${chosen.map((s, i) => `${s.label} ${naira(shares[i]!)}`).join(" · ")}` : `Shared evenly between ${chosen.map((s) => s.label).join(", ")}. Enter the amount to see each share.`}
    </p>
  );
}
