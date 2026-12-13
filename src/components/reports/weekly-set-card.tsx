// One Set's weekly note: who, deaths by day, the finding, figures and points to act on — or one line when all is well
import { Sparkline } from "@/components/kotila/charts/sparkline";
import { Panel } from "@/components/kotila/panel";
import { StatusChip } from "@/components/kotila/status-chip";
import { WeeklyFigures } from "@/components/reports/weekly-figures";
import { TYPE } from "@/lib/type-roles";
import type { WeeklySet } from "@/types/weekly";
import { cn } from "@/utils/cn";
import { count } from "@/utils/format/count";

export function WeeklySetCard({ s }: { s: WeeklySet }) {
  const r = s.review;
  return (
    <Panel ariaLabel={`Set ${s.number} review`} className="break-inside-avoid">
      <div className="flex flex-wrap items-center gap-3">
        <strong className={TYPE.heading}>Set {s.number} · day {s.facts.day}</strong>
        <StatusChip status={s.status} />
        <span className="text-sm text-ink-muted">{s.pen ? `${s.pen} · ` : ""}{count(s.facts.live)} live of {count(s.intake)}</span>
        {s.facts.deathsByDay.length > 1 ? (
          <span className="ml-auto flex items-center gap-2 text-caption text-fg-secondary">
            Deaths by day
            <Sparkline values={s.facts.deathsByDay} width={96} height={32} label="Deaths this week, by day" />
          </span>
        ) : null}
      </div>
      <h2 className={cn(TYPE.title, "m-0 text-ink")}>{r.title}</h2>
      {r.points.length ? (
        <>
          {s.facts.weight || s.facts.deaths.week ? <WeeklyFigures f={s.facts} /> : null}
          <ol className="m-0 flex list-decimal flex-col gap-3 pl-5 text-body text-ink-2 marker:font-bold marker:text-ink">
            {r.points.map((p) => (
              <li key={p.problem} className="pl-1">
                {p.text} <strong className="text-ink">Do this:</strong> {p.action}
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="m-0 text-body text-ink-2">{r.allWell}</p>
      )}
    </Panel>
  );
}
