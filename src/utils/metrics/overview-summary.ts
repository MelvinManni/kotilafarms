// The Overview's opening sentence: how the farm stands right now, in words
import type { OverviewSetRow } from "@/types/overview";
import { shortDate } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";
import { pct } from "@/utils/format/percent";

// Rules, first match wins:
// 1. No Sets at all: invite starting one.
// 2. Sets running: how many, then the newest running Set's day and mortality,
//    set against the last closed Set's final mortality when there is one.
// 3. Nothing running: the last Set to close, when it closed and its profit or loss
//    (its mortality instead for roles that don't see money).

type Options = { money: boolean; today: string };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// The closed Set that closed most recently (the higher number on a tie)
function lastClosed(sets: OverviewSetRow[]): OverviewSetRow | undefined {
  return sets.filter((s) => s.status === "closed").sort((a, b) => (b.closedOn ?? "").localeCompare(a.closedOn ?? "") || b.number - a.number)[0];
}

function runningLine(lead: OverviewSetRow, closed: OverviewSetRow | undefined): string {
  const where = `Set ${lead.number} is on day ${lead.dayOfAge}`;
  if (lead.mortalityRate === 0) return `${where} with no deaths so far.`;
  const rate = pct(lead.mortalityRate);
  if (!closed) return `${where} with ${rate} mortality.`;
  const before = pct(closed.mortalityRate);
  const side = rate === before ? "level with" : lead.mortalityRate < closed.mortalityRate ? "under" : "over";
  return `${where} with ${rate} mortality, ${side} the ${before} of the last closed Set.`;
}

function closedLine(set: OverviewSetRow, { money, today }: Options): string {
  const when = set.closedOn ? ` on ${shortDate(set.closedOn, set.closedOn.slice(0, 4) !== today.slice(0, 4))}` : "";
  const closed = `Set ${set.number} closed${when}`;
  if (!money || set.profit === undefined) return `${closed} with ${pct(set.mortalityRate)} mortality.`;
  if (set.profit === 0) return `${closed} and broke even.`;
  return `${closed} with a ${naira(Math.abs(set.profit))} ${set.profit > 0 ? "profit" : "loss"}.`;
}

export function overviewSummary({ sets }: { sets: OverviewSetRow[] }, options: Options): string {
  if (!sets.length) return "No Sets yet. Start one to see the farm here.";
  const running = sets.filter((s) => s.status !== "closed").sort((a, b) => b.number - a.number);
  const closed = lastClosed(sets);
  if (running.length) return `${plural(running.length, "Set")} running. ${runningLine(running[0]!, closed)}`;
  return `No Sets running. ${closedLine(closed!, options)}`;
}
