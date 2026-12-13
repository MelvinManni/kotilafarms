# Reports — design spec (revamp project 4 of 5)

Date: 2026-12-13. Melvin asked for reports that are "charts and tables", "better report comparisons", "more charts and overview data", "cleaner tab displays". Decisions are mine; he asked for the programme to be built without further gates. Code map: `.superpowers/sdd/maps/reports-map.md`.

## Decisions

1. **Reports opens on an Overview.** `/reports` no longer redirects to the weekly review; it renders `OverviewScreen` and the tabs become Overview · Weekly review · Set report · Compare Sets. The Overview answers "How is the farm doing right now?" with one summary sentence first, then:
   - **Sets at a glance** table: number, status, day, live birds, mortality (with this week vs last week), spend, revenue, margin (money columns only for roles that see money). Rows open the Set.
   - **Deaths by week** bar chart, one bar per week of age for each running Set (up to three Sets side by side; a legend names them).
   - **Money in and out by month** bar chart for the last six months (sales + manure vs expenses), ink for in, soft grey for out, with the net as a caption.
   - **Growth against the standard** for the running Set furthest under its standard (existing `GrowthChart`, light theme).
   - **Price per bag** for the feed bought most (existing `PriceChart`).
   Unknown is "—", never 0. Zero Sets → one empty state inviting "Start a new Set".
2. **Two new chart primitives, in greys.** `BarChart` (categorical x, one or more series as grouped bars, optional value labels, hover/focus tooltip, `aria-label` per bar, `role="img"` summary) and `LineChart` (numeric x, several series, ink for the first series, then two greys, and from the fourth line the same three tones dashed (a third grey would fall below 3:1 contrast), end-point labels, same tooltip). Both are inline SVG with a fixed `viewBox`, `block h-auto w-full`, tokens only (chart greys from project 1), legends via `ChartLegend`, ticks from `niceTicks`. A `ChartTooltip` is a positioned div inside the chart's relative wrapper, shown for the hovered or focused point (keyboard reaches each point). Numbers never animate.
3. **Comparisons get charts and honest deltas.** Compare Sets adds, above the table: **Cumulative mortality by day of age** (LineChart, one line per Set) and **Per bird** grouped bars (cost per bird sold, revenue per bird, margin per bird). The table keeps "Best" and adds, under each cell, the gap to the best Set for that row ("−0.08", "+₦310") in secondary ink; ties show nothing. Running Sets stay out of money rows (unchanged rule).
4. **Set report gains two charts**: Deaths by week (BarChart) under the figures and Spend by month (BarChart) beside the category bar list. Weekly review cards gain a seven-day deaths `Sparkline`. The Finance cash panel gains **Cash in and out by month** (BarChart, last six months). All of these render in the PDFs too, because print pages share the document components.
5. **Series live in metrics.** New pure functions in `src/utils/metrics/series/`: `groupByWeek(rows, startDate)` (week of age 1..n), `groupByMonth(rows, months, today)` (last n calendar months in `Africa/Lagos`), `cumulativeRate(deathsByDay, intake)`, `niceTicks(max, count)`. Services shape payloads with them; components only draw.

## Out of scope
- New report kinds (buyer report, feed report). PDF layout changes beyond what the shared documents gain.
- Charts on Today (project 1 kept Today's growth panel; the Overview is the place for more).

## Checks
- Unit tests for every series function (fixtures: Set 3 calibration numbers where they apply) and for the chart scale helpers.
- Db tests for `overviewFor` (role shaping, empty farm, three running Sets), the extended compare/set-report payloads, and the cash-by-month addition.
- e2e: `/reports` shows the Overview (table named "Sets at a glance", chart `img` named "Deaths by week"), weekly spec updated (no redirect), compare spec asserts the mortality chart, PDF downloads still work.
- Audit 0 on `src/components/kotila` and `src/components/reports`; screenshots add `/reports` and `/reports/compare?setIds=…`.
- Docs: `docs/01-product-spec.md` §4.7 (Overview), `docs/08-design-system.md` (chart recipes), `docs/09-screens.md`, change-log entry.
