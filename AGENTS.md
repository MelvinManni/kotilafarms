<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md — Kotila Farm internal tool

This file is the contract for every agent (Claude Code or otherwise) working in this repo. Read it fully before any change. **Every change to the repo ends with a new entry in the [Change log](#change-log) at the bottom of this file.**

## What we are building

An internal web app for Kotila Farms, a broiler poultry farm in Nigeria owned by four shareholders. It replaces a WhatsApp-and-notebook record. Staff log each day on a phone (outdoors, bright sun, often offline); shareholders read the money and performance picture on a laptop.

- Product spec: `docs/01-product-spec.md` (the source of truth for behaviour)
- Design system: `design/` and `docs/08-design-system.md` (the source of truth for look)
- Screen designs: `design/screens/*.dc.html` and `docs/09-screens.md`
- Build order: `docs/10-build-plan.md` — work through it in order, one task at a time

## Stack

| Concern | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js, latest stable, App Router, TypeScript strict | `output: 'standalone'` for the container |
| Backend | Next.js Route Handlers under `app/api/**/route.ts` | The only backend surface. No Server Actions for data writes. |
| Database | PostgreSQL 18: a Docker container locally, **AWS RDS in production** | The app image never contains the database; see `docs/13-deploy.md` |
| ORM | Drizzle ORM + drizzle-kit | Schema in `src/db/schema/*`, migrations committed |
| Auth | NextAuth (Auth.js), latest **stable** | Credentials (email + password), JWT sessions, roles in the token. See version note below. |
| Client data | TanStack Query (React Query), latest stable | All client reads and writes go through it |
| Forms | react-hook-form + @hookform/resolvers + zod (`zod/mini`) | One zod schema per entity, shared by form and API. Import `* as z from "zod/mini"`, never `"zod"` |
| UI | shadcn/ui CLI (latest) with **Base UI** primitives (`@base-ui/react`), Tailwind CSS v4 | Themed with the Kotila tokens. All styling is Tailwind v4 (see Styling rule) |
| File storage | Private S3 bucket (AWS S3 or S3-compatible) | Receipt photos. Server uploads; DB stores the object key; reads use short-lived signed URLs. No files on local disk or volumes |
| Package manager | pnpm (via corepack) | |
| Tests | Vitest (unit: metrics, zod, API handlers); Playwright later for flows | |
| Container | Docker image for the app (runs `server.js`; `db-migrate.cjs` and `db-setup.cjs` as one-off jobs) + docker compose, `.devcontainer/` for agent work | Postgres container is for local development only |

## Version policy (hard rule)

1. **Never guess a version.** Before adding or upgrading any package, look it up: `pnpm view <pkg> version` and `pnpm view <pkg> dist-tags`. Use the `latest` dist-tag.
2. **Stable only.** Never install `alpha`, `beta`, `rc`, `canary`, `next`, `experimental` or `0.0.0-*` builds, even if docs recommend them.
3. Check `peerDependencies` (`pnpm view <pkg>@<version> peerDependencies`) against what is already installed before installing.
4. Scaffold with the official CLIs at their latest versions (`pnpm create next-app@latest`, `pnpm dlx shadcn@latest init`) rather than hand-writing config they generate.
5. Record every package you add (name, exact version, why) in `docs/11-versions.md` and in the change-log entry.
6. Docker base images follow the same rule: check the current Node.js **Active LTS** and the current stable PostgreSQL major before building, and pin the major in `Dockerfile` / `docker-compose.yml`.

**Known at handoff (26 Sep 2026, re-verify):** `next-auth` `latest` is 4.24.x; v5 is still published only as `beta`. Under rule 2 that means **NextAuth v4** with the Credentials provider and JWT sessions (no DB adapter needed). If `latest` has moved to 5.x by the time you start, use v5 and note it in the change log. Base UI's package is `@base-ui/react` (the old `@base-ui-components/react` name is an RC, do not use it). shadcn's `init` now offers Base UI as the default; choose it.

## Architecture rules

- **Break everything down.** One component, hook or function per file. Keep files short (aim under 150 lines, never over 250). If a file does two things, split it.
- **Modular and reusable.** No copy-paste. Anything used twice moves to `components/kotila`, `hooks`, `utils` or `lib`.
- **UI separate from logic.** Components only render props. Data fetching lives in `src/hooks/queries`, calculations in `src/utils/metrics`, validation in `src/schemas`, database access in `src/server`.
- **Scan before you create.** Search the repo for an existing component, hook or util before writing a new one.
- **One metrics module.** Every derived number (live birds, mortality rate, FCR, ADG, uniformity, cost per bird, P&L, cash position, loan interest) comes from `src/utils/metrics/*` and is unit-tested. Screens, API and PDF all use it. Never compute a business number inside a component.
- **Server is the gatekeeper.** Every route handler: check session → check role → validate with the shared zod schema → call a service in `src/server/services` → return typed JSON. Hiding a button is not security.
- **Every write is audited.** Updates and deletes write an `audit_events` row in the same transaction (see `docs/03-data-model.md`).
- **Styling is Tailwind v4 only.** All classes and styling use Tailwind v4 utilities and its CSS-first config (`@theme` in CSS, no `tailwind.config.js`). No CSS modules, styled-components or inline `style` for things a utility can do. Custom CSS only for tokens and theme in `globals.css`.
- **Use `cn` from `@/utils/cn`**, never from the `cn` package directly (it is configured for our theme). After `shadcn add`, fix the import in the new files.
- **No seed data.** The database starts blank. Never load demo farm records (Sets, logs, sales, people). Tests build the rows they need inside a rolled-back transaction (`test/db/factories.ts`); `docs/12-seed-data.md` is reference numbers for those fixtures.
- **Money is integer naira** (no floats). Weights are integer grams. Format only for display, with `src/utils/format`.
- **Dates:** `date` for farm days, `timestamptz` for events. Farm timezone is `Africa/Lagos`.
- **Accessibility:** 4.5:1 text contrast (the tokens already meet it), 44px minimum touch targets, 56px on entry screens, every icon-only control has `aria-label` and a tooltip.

## Writing rules (code, comments, UI, docs)

- **Plain, simple English everywhere**: UI text, error messages, comments, docs, commit messages and change-log entries. Short sentences. No jargon where a plain word works.
- **Comments are one short, direct line** that says what the code does or why. No long explanations, no restating the code.
  - Good: `// Live birds = intake − deaths − sold`
  - Good: `// Recorders never get money fields`
  - Bad: `// This function is responsible for calculating the number of birds that are currently alive in the Set by taking…`
- Add a one-line comment at the top of each file saying what it is: `// Stepper for counts like daily deaths`.
- No commented-out code. No TODOs without a build-plan id (`// TODO(P2.3): add ingredient stock`).
- Names say what things are: `useOutstandingBalances`, `calcLoanInterest`, `SetStatusChip`. Files in kebab-case (`use-outstanding-balances.ts`), components in PascalCase.
- UI copy follows `design/brand/10-writing.md`: sentence case, plain verbs, the farm's own words (Set, day-olds, bags, sawdust, buyer, owed).

### Folder layout (target)

```text
src/
  app/                          # routes only; pages stay thin
    (auth)/sign-in/page.tsx
    (auth)/invite/[token]/page.tsx
    (app)/layout.tsx            # rail on desktop, top bar + tab bar on phone
    (app)/today/page.tsx
    (app)/sets/…  log/…  weigh/…  feed/…  health/…  sales/…  expenses/…  finance/…  reports/…  settings/…
    (print)/reports/…           # A4 pages for PDF
    api/auth/[...nextauth]/route.ts
    api/<resource>/route.ts
    api/<resource>/[id]/route.ts
    api/sync/route.ts
    providers.tsx               # React Query + session providers
  components/
    ui/                         # shadcn (Base UI) primitives, close to upstream
    kotila/                     # design-system components, one per file (stepper.tsx, linked-amounts.tsx, …)
      charts/                   # growth-chart.tsx, sparkline.tsx, bar-list.tsx
      fields/                   # money-input.tsx, attribution-field.tsx, …
    layout/                     # side-rail.tsx, top-bar.tsx, tab-bar.tsx, page-header.tsx
    today/  sets/  daily-log/  weights/  feed/  health/  sales/  expenses/  finance/  reports/  settings/
                                # screen parts, one per file (e.g. sales/outstanding-table.tsx)
  svgs/                         # logo and custom icons as React components (kotila-icon.tsx, kotila-mark.tsx)
  hooks/
    queries/                    # React Query hooks, one file per resource (use-sets.ts, use-sales.ts)
    use-online.ts  use-sync-queue.ts  use-role.ts  use-media-query.ts
  utils/
    metrics/                    # pure business maths, one file per metric group, with tests
    format/                     # naira.ts, percent.ts, weight.ts, dates.ts
    cn.ts
  lib/                          # setup and wiring
    query/                      # query-client.ts, query-keys.ts, fetcher.ts
    offline/                    # queue.ts, sync-worker.ts
    auth/roles.ts               # role checks usable on client and server
    env.ts
  schemas/                      # zod schemas shared by forms and API (expense.ts, sale.ts, …)
  constants/                    # expense-categories.ts, observation-tags.ts, death-causes.ts, nav.ts
  types/                        # shared TypeScript types
  server/                       # server-only
    auth.ts                     # NextAuth options, requireSession, requireRole
    http.ts                     # error → response mapping
    audit.ts
    services/                   # business logic per entity (sets.ts, sales.ts, …)
  db/
    schema/                     # one file per table group
    index.ts                    # Drizzle client
    setup/                      # db:setup: first owner + the spec's fixed lists (no farm records)
    migrations/                 # drizzle-kit output, committed
```

## Commands

```bash
docker compose up -d db            # Postgres only (set DB_PORT if 5432 is taken)
pnpm install
pnpm dev                            # Next.js on :3000
pnpm db:generate && pnpm db:migrate # drizzle-kit
pnpm db:setup                       # first owner (FIRST_OWNER_*) + fixed lists; never farm data
pnpm test:e2e                       # Playwright against a dev server on :3200 and a throwaway kotila_e2e database
pnpm test                           # unit + db tests; db tests need `docker compose up -d db` and use a throwaway kotila_test database
pnpm lint && pnpm typecheck && pnpm test
docker compose --profile app up -d --build  # app + migrations in containers, against DATABASE_URL (AWS RDS in production; see docs/13-deploy.md)
```

Add these scripts to `package.json` when scaffolding if the CLIs didn't.

## Definition of done (every task)

- Matches the screen in `design/screens/` and the rules in `docs/08-design-system.md`
- zod validation on both sides; role checks on the server; audit rows on writes
- Loading, empty (inviting the next action — never "No data available"), error and offline states handled
- `pnpm lint`, `pnpm typecheck`, `pnpm test` pass; migrations generated and committed
- New packages recorded in `docs/11-versions.md`
- **Change-log entry added below**

## Change-log protocol

Append a new entry at the **top** of the list below after every change (feature, fix, refactor, dependency, migration, config). Format:

```md
### YYYY-MM-DD — <short title>
- **Agent:** <name/model>  · **Task:** <build-plan id, e.g. P1.3>
- **Summary:** what changed and why, in 1–3 lines
- **Files:** key files added/changed
- **Packages:** name@exact-version (added|upgraded|removed) — or "none"
- **Migrations:** drizzle migration file name — or "none"
- **Follow-ups:** anything left undone or decided
```

## Change log

### 2026-12-18 — Add an expense scrolls when the form is taller than the screen
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P1.5)
- **Summary:** Melvin found the expense modal didn't scroll. The step panel inside it hides overflow, so as a flex child it shrank to fit the sheet and cut off the bottom of the form (on a 480px-high laptop window, the Others form's Save button was 236px out of reach). It now keeps its full height (`shrink-0`), so the sheet's body scrolls. This fixes every step flow (Add an expense, and the Feed and Health forms that open it).
- **Files:** `src/components/kotila/step-flow/step-panel.tsx`, `e2e/expenses.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** none. Checked with Docker on: lint 0 errors (1 old warning), typecheck clean, `pnpm test` 675/675, `pnpm design:audit:strict` 0 errors, e2e expenses, feed, health and vet-visits 13/13; the new e2e test fails without the fix.

### 2026-12-14 — Native phone app (separate repo, farm-record-mobile)
- **Agent:** Claude Code (Opus 5.5) · **Task:** revamp project 5 of 5 (spec: docs/superpowers/specs/2026-12-13-native-app-design.md, plan: docs/superpowers/plans/2026-12-13-native-app.md)
- **Summary:** A separate Expo app at `/Users/melvin/Developer/kotila/farm-record-mobile` for the jobs done most: Today, the daily log (fully offline), Expenses with the Feed / Health / Others picker and receipt photos, Health (vaccine schedule, medicine, vet visits) and Sales (online only), with a floating Quick actions button and the monochrome design. It signs in with the phone token from `POST /api/mobile/sign-in` and sends offline entries through the same `/api/sync` outbox as the web, kept in step with the web's offline fixes. Checked in the iPhone simulator against a local copy of the site: sign-in, every tab, and a daily log that arrived once.
- **Files (this repo):** `src/app/api/mobile/sign-in/*`, `src/server/mobile-token.ts`, `src/server/auth.ts` (bearer sessions), `docs/04-api.md`, `docs/05-auth-and-roles.md`, `docs/13-deploy.md` (Phone app section). The app's own files and change log live in its repo.
- **Packages:** none in this repo (the app's are listed in its `docs/versions.md`).
- **Migrations:** `0008_tokens_valid_after.sql` (from the sign-in hardening entry) must be live before phones sign in.
- **Follow-ups:** before the first EAS build, set `EXPO_PUBLIC_API_URL`, the iOS bundle id and Android package, and real icon and splash art; the phone keeps its saved role until the next sign-in (the server still refuses money calls); dates in Expenses are limited to the last 7 days and Sales/Health step one day at a time; PDF receipts only on the website; not yet tried on a real phone, Android, VoiceOver or TalkBack.

### 2026-12-14 — Offline sync: no lost edits, no stuck sends, safe corrections
- **Agent:** Claude Opus 5.5 · **Task:** follow-up (offline sync hardening, final check before handoff)
- **Summary:** An edit made while an entry was being sent could be marked sent while the server still had the old version — fixed by claiming the whole batch in one step before posting it. A send stuck after a crash or a closed tab is now freed on every trigger, not just a timer. An edit made after its entry already left the phone becomes a proper follow-up change for daily logs, or is clearly turned down for other kinds of record, instead of being silently dropped or wrongly marked "already sent". A person's correction of their own unsent daily log is accepted the next morning only when it names their own real earlier entry, sent from the same phone or browser, on a log they started, within the last 7 days — outside that, the normal edit rules (a reason, same-day only for a recorder) apply. Every edit is version-guarded, so two people saving at the same moment never silently overwrite one another; a genuine clash becomes a conflict for a manager to settle.
- **Files:** `src/lib/offline/{outbox,outbox-claim,outbox-enqueue,outbox-types,already-sent,handed-off,held-behind,same-payload,sync-worker}.ts` (+ tests), `src/components/offline/{sync-runner,sync-sheet}.tsx`, `src/server/services/daily-logs/{edit,own-correction,upsert}.ts`, `src/server/services/sync/{apply,process}.ts`, `src/schemas/sync.ts`, `src/app/api/sync/sync.db.test.ts`, `test/db/{committed-farm,wait-for-lock}.ts`, `docs/04-api.md`, `docs/07-offline-sync.md` (commits `f430bdb`, `3bf8e43`, `7eaf49f`, `0fb4c35`)
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Someone building sync requests by hand can correct their own log within 7 days without giving a reason (the correction is still fully audited). An old phone with entries queued from before this deploy may show one "already on its way" message for them.
- **Checked on 2026-12-14** (final check before handoff, head `0fb4c35`): `pnpm lint` — 0 errors, 1 pre-existing warning (`no-location-assign-relative-destination` in `profile-screen.tsx`, unrelated to this work). `pnpm typecheck` — clean. `pnpm test` (unit + db, Docker on) — 675/675 passed, 144 files. `pnpm design:audit:strict` — 0 errors, 3 pre-existing warnings (`loading-text`). `pnpm test:e2e` (full suite) — 52 passed, 1 failed, 2 skipped (screenshots, run on their own); the failure is the known pre-existing `e2e/offline.spec.ts` "a log saved with no signal…" (`net::ERR_FAILED` on a hard offline navigation to `/log/<setId>`), unchanged from before this work — no other failure, so no re-run or fix needed. Screenshots at 375px and 1280px for all 12 pages: empty states, figures and tables all render correctly, naira and comma formatting is right, nothing broken. On every phone page taller than one screen (Reports Overview, Weekly review, Compare Sets, Health, Finance) the fixed tab bar shows a second time partway down the stitched full-page PNG — a Playwright full-page-screenshot artifact from a `position: fixed` element, not something a person sees while scrolling, and not new (same shape of artifact existed before this check). Reports' tab strip scrolls horizontally on phones by design, so a screenshot can show it mid-scroll with a tab off the left edge.

### 2026-12-14 — Sign-in hardening and phone app sign-in
- **Agent:** Claude Opus 5.5 · **Task:** follow-up (sign-in hardening, final check before handoff)
- **Summary:** `POST /api/mobile/sign-in` gives the phone app a 30-day bearer token, checked against the person's own record on every request (never used as a cookie). Sign-in no longer reveals which emails exist: a wrong password and an unknown or deactivated email now cost the same check and give the same message. The sign-in limit (per email and IP, and per email across IPs) can't be dodged by faking the forwarded-for address, and can't be pushed out of memory by filling the attempt store with other keys (it is capped at 10,000). Deactivating someone, or changing or resetting their password, ends every phone token and browser session they held, even after they are reactivated. Sign-in error messages stay plain either way.
- **Files:** `src/app/api/mobile/sign-in/{route.ts,sign-in.db.test.ts}`, `src/app/api/today/bearer.db.test.ts`, `src/server/{auth.ts,auth-options.ts,auth-options.db.test.ts,mobile-token.ts,client-ip.ts,client-ip.test.ts,rate-limit.ts,rate-limit.test.ts,token-cutoff.test.ts}`, `src/server/services/{sign-in.ts,sign-in-attempt.ts,invites.ts,password.ts,people.ts,users.ts}`, `src/db/schema/users.ts`, `src/schemas/auth.ts`, `src/constants/{route-access,session}.ts`, `src/proxy.ts`, `src/components/{auth/sign-in-form.tsx,profile/profile-screen.tsx,profile/password-form.tsx}`, `src/instrumentation.ts`, docs 03, 04, 05 (commits `755dd16`, `0858f2a`, `859f4f0`, `d4a7cb5`)
- **Packages:** none
- **Migrations:** `0008_tokens_valid_after.sql`
- **Follow-ups:** Run migration 0008 on production. The hosting proxy in front of the app must append `X-Forwarded-For` itself (not just pass through whatever a client sends), or the per-IP limit can't tell people apart. Anyone who knows a person's email can still keep that person locked out for 15 minutes with 20 wrong tries.

### 2026-12-13 — Reports: an Overview, charts in greys and fairer comparisons
- **Agent:** Claude Code (Opus 5.5) · **Task:** revamp project 4 of 5 (spec: docs/superpowers/specs/2026-12-13-reports-design.md, plan: docs/superpowers/plans/2026-12-13-reports.md)
- **Summary:** Reports now opens on an **Overview**: one sentence on how the farm is doing, a "Sets at a glance" table, deaths by week, money in and out by month, growth against the standard and the price of the feed bought most. Two new chart pieces, `BarChart` and `LineChart`, draw in greys with a tooltip on hover, tap or keyboard. Compare Sets gains "mortality so far by day of age" and "money per bird" charts and shows each figure's gap to the best; the Set report gains deaths by week and spend by month; each weekly note gains a seven-day deaths line; Finance's cash panel gains cash in and out by month. Charts print in the PDFs. The last round fixed the review points: the money-per-bird chart groups by Set with three tones that never repeat; a chart of only zeros draws zeros instead of "No data yet"; tooltips stay inside the chart; the week-on-week deaths chip shows only when both weeks have a log and says "4 more than last week"; Compare no longer runs each Set's chart queries; chart targets got `role="img"` (axe found this once charts had data); new Sets no longer get "0.2 day" ticks or a "100%" axis. The strict design audit is on, with a legacy list that may only shrink.
- **Files:** `src/utils/metrics/series/*` (week, month, month window with `MAX_MONTHS`, cumulative rate, in/out by month, `niceTicks`), `src/components/kotila/charts/{bar-chart,bar-chart-layout,bar-chart-marks,bar-chart-targets,line-chart,line-chart-layout,line-chart-marks,line-chart-targets,line-chart-keys,chart-axis,chart-empty,chart-format,chart-legend,chart-theme,chart-tooltip,chart-y-grid}.ts(x)`, `src/hooks/use-chart-hover.ts`, `src/components/reports/{overview-*,compare-mortality-chart,compare-per-bird-chart,compare-table,report-deaths-chart,report-spend-chart,report-section,report-money,weekly-set-card}.tsx`, `src/components/finance/{cash-month-chart,cash-panel,capacity-panel,pnl-panel}.tsx`, `src/server/services/reports/{overview,set-report,compare}.ts`, `src/server/services/sets/{growth-set,summarize}.ts`, `src/app/api/reports/overview/route.ts`, `src/app/(app)/reports/page.tsx`, `src/types/{overview,report,compare,sets,finance}.ts`, `src/constants/{overview-panels,report-tabs}.ts`, `src/utils/metrics/{compare,deaths-week-change,mortality-trend,overview-summary,net-over-months,expense-share}.ts`, `src/utils/charts/deaths-by-week-series.ts`, `src/lib/query/persister.ts` (`CACHE_BUSTER` 2026-12-14b), `scripts/{audit-design.mjs,design-audit-legacy.txt}`, `package.json` (`design:audit:strict`), `e2e/{overview,weekly,compare,finance,screenshots,a11y}.spec.ts`, docs 01 §4.7, 04, 08 (Charts, Strict audit), 09, `DESIGN.md`, the spec (chart tones wording)
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** `pnpm design:audit:strict` exits 0 with 24 files on the legacy list (print pages, emails, the manifest, the root layout's theme colour, logos and a few older screens); clean them over time and remove their lines. Compare Sets ignores `?setIds=` in its URL (it starts from the newest Sets), so the Compare screenshot shows the default pick; reading the URL would be a small feature. The Overview's growth and price panels have no loading placeholder. PDFs: the Set report, weekly review and Compare PDF downloads pass in e2e (real PDF files), but the charts inside them were not looked at. Checked with Docker on 13 Dec: lint and typecheck clean; `pnpm test` 633/633; `pnpm test:e2e` 52 passed, 1 failed, 2 skipped (screenshots, run on their own): the failure is `offline.spec.ts` "a log saved with no signal…", the same `net::ERR_FAILED` as before this project. Screenshots at 375px and 1280px checked for the Overview, Compare Sets and Finance (and the earlier pages).

### 2026-12-13 — Navigation: grouped rail, Quick actions, page titles and section views
- **Agent:** Claude Code (Opus 5.5) · **Task:** revamp project 2 of 5 (spec: docs/superpowers/specs/2026-12-13-navigation-design.md, plan: docs/superpowers/plans/2026-12-13-navigation.md)
- **Summary:** The laptop rail is grouped (Today; Quick access; Farm; Money) and ends in a Quick actions menu; on phones the middle tab button opens the same Quick actions as a sheet, More lists the other sections in the same groups, and the top bar names the page with a back link on nested pages. Health, Feed and Sales show their views as one tab strip kept in the URL (`?view=`), each view with one main button, and `/sales?new=1` opens New sale so Quick actions can link to it.
- **Files:** `src/constants/{nav,quick-actions,health-views,feed-views}.ts` (+ tests), `src/types/nav.ts`, `src/utils/nav/{back-href,section-title,url-view}.ts` (+ tests), `src/lib/nav/replace-search.ts`, `src/hooks/{use-url-view,use-new-sale-url}.ts`, `src/components/layout/{side-rail,rail-group,quick-actions-menu,quick-actions-sheet,more-sheet,tab-bar,top-bar,app-shell}.tsx`, `src/components/kotila/{section-tabs,panel-skeletons,tabs,button,icon-button}.tsx`, `src/components/health/{health-screen,health-actions,schedule-view,treatments-panel,vet-visits-panel}.tsx`, `src/components/feed/{feed-screen,stock-view,purchases-view,prices-view,price-panel,purchases-table}.tsx`, `src/components/sales/{sales-screen,sales-table}.tsx`, `src/components/{reports/report-tabs,finance/finance-tabs,settings/settings-tabs,dev/navigation-preview}.tsx`, `src/app/(app)/{health,feed,sales}/page.tsx`, `e2e/{shell,a11y,screenshots,health,vet-visits,feed,sales,expenses}.spec.ts`, docs 08 and 09
- **Packages:** none
- **Migrations:** none
- **Fix wave (final review):** On a short laptop screen the rail now scrolls itself to the current page (checked at 1280×720 on `/reports`), and tab strips scroll the picked tab into view; neither moves the page. Focus rings are no longer cut off in the rail or tab strips. `/sales/buyers` with no buyers shows "No buyers yet" with a New sale button, and a load error offers Try again. The recorder's Weigh tab lights up on `/weigh`; your profile shows as the current page in More; More lights up when you are on a page that lives in it; the Quick actions and More buttons say they open a sheet and whether it is open. Back links name the page they go to ("Back to Buyers", "Back to Capital and loans", "Back to Farm loans"). On laptops the line above a nested page's title ("Sales ›", "Sets ›", "Farm loans", "Capital and loans") is a link back. The phone avatar is a link to your profile. Medicine has its own syringe icon. Spec wording fixed (`history.replaceState`, every role gets Weigh birds, the tab says "Log"). Files: `src/utils/dom/reveal-in-scroller.ts` (+ test), `src/components/layout/{side-rail,tab-bar,top-bar,app-shell,more-sheet,page-header,back-crumb}.tsx`, `src/components/kotila/tabs.tsx`, `src/components/sales/{buyers-screen,buyer-screen}.tsx`, `src/components/{sets/set-detail-screen,farm-loans/farm-loan-screen,finance/shareholder-screen}.tsx`, `src/constants/{nav,quick-actions}.ts`, `src/utils/nav/back-href.ts` (+ tests), `e2e/shell.spec.ts`. Checked: lint and typecheck clean; unit tests pass; `shell`, `sales`, `a11y`, `buyer`, `sets`, `farm-loans` and `capital` e2e pass; screenshots of Today and Buyers at 375px and 1280px look right.
- **Follow-ups:** Last-task fixes: Health shows one main button per view (Change schedule only on each Set's schedule panel; the Medicine and Vet visits panels keep their Record button only while empty); "Record ingredients" is back on every Feed view; the Stock view shows stock when only the purchases fail to load; Quick actions rows are a size below the sheet title; the current row in More keeps its grey on hover; and the rail was tightened (padding and caption spacing; every control still 44px or more) because at 1280×800 Reports sat below the fold, now checked in `shell.spec.ts`. Still open from the final review: recorders' Quick actions repeat two of their tabs (Log today, Weigh birds); a shorter rail for short laptop screens; tab strips have no `tabpanel` roles yet; Settings' "Schedule for new Sets" wording; no e2e yet for the recorder's phone tabs. `CACHE_BUSTER` unchanged: no API response changed shape. Checked with Docker on 13 Dec: lint and typecheck clean; `pnpm test` 512/512 (123 files); `pnpm test:e2e` 46 passed, 1 failed, 2 skipped (screenshots, run on their own): the failure is `offline.spec.ts` "a log saved with no signal…", the same `net::ERR_FAILED` as before this project. Screenshots at 375px and 1280px checked for Today, Sets, Add an expense, Sales, Buyers, Health, Feed and the weekly review. Design audit: shared folders (`kotila`, `ui`, `layout`, `dev`) and `health`, `feed`, `sales` at 0 errors; whole `src` at Errors: 101, Warnings: 5 (unchanged).

### 2026-12-13 — Recording flows: Feed, Health or Others, vet visits, shorter forms
- **Agent:** Claude Code (Fable 5.1) · **Task:** revamp project 3 of 5 (spec: docs/superpowers/specs/2026-12-13-recording-flows-design.md, plan: docs/superpowers/plans/2026-12-13-recording-flows.md)
- **Summary:** Adding an expense now starts with three big choices, Feed, Health or Others, then that kind's form; the Feed and Health pages open the same flow on their own form, and every form saves with no signal. Vet visits are a new record on Health (a cost becomes a Vet visits expense), category names follow Melvin's list, and the Others form can't record feed, medicine or vet costs (the server refuses them too). Forms ask only for what the record or the money needs; everything else says Optional and sits under More details.
- **Files:** `src/components/expenses/{add-expense-flow,add-expense-form-step,add-expense-start,expense-type-step,other-expense-form,edit-expense-sheet,expense-fields}.ts(x)`, `src/components/feed/{feed-purchase-step,feed-purchase-fields,feed-purchase-form,ingredient-step,ingredient-fields,ingredient-form}.ts(x)`, `src/components/health/{medicine-step,treatment-fields,treatment-form,vet-visit-step,vet-visit-fields,vet-visit-form,vet-visit-detail-sheet,vet-visit-phone-rows,vet-visits-panel,remove-vet-visit-sheet,health-screen}.ts(x)`, `src/components/kotila/{fields/more-details,fields/choice-tiles,field-skeletons,remove-with-reason-sheet,segmented,step-flow/step-save}.tsx`, `src/components/offline/on-this-phone.tsx`, `src/constants/{add-expense,expense-categories}.ts`, `src/hooks/{use-add-expense-url,use-outbox-result}.ts`, `src/db/schema/vet-visits.ts`, `src/db/setup/reference-data.ts`, `src/schemas/{vet-visit,expense,feed,health,sale,set,sync}.ts`, `src/server/services/{health/vet-visits,expenses/create,expenses/update,sync/apply}.ts`, `src/app/api/health/vet-visits/**`, `src/lib/offline/describe-item.ts`, `src/lib/query/persister.ts` (`CACHE_BUSTER`), tests (`trimmed-required`, `vet-visits.db`, `add-expense-start`, `describe-item`, the form tests), `e2e/{expenses,feed,health,sets,screenshots,vet-visits}.spec.ts`, `eslint.config.mjs` (ignores Playwright output), docs 01, 03, 04, 07, 09 and 12; removed `expense-sheet.tsx`, `feed-purchase-sheet.tsx`, `ingredient-sheet.tsx`, `treatment-sheet.tsx`
- **Packages:** none
- **Migrations:** `0006_sectioned_categories_vet_visits.sql`, `0007_optional_supplier_reason.sql`
- **Fix wave (whole-project review, 13 Dec):** Focus rings are no longer cut off in step flows; Settings tags the Feed and Health categories; Expenses lists unsent entries of all five money-out kinds (shared `OnThisPhone`, `expenses-on-phone.tsx` removed); a Set filter carries into Add an expense and survives closing it; add-expense types, `SUB_CHOICES` and helpers moved to `src/types`, `src/constants` and `src/utils/expenses` with `addExpenseHref` used by every entry point; removing a vet visit twice (even at once) answers 404 with one audit row, and a bad id 422; feed expense lines say "1 bag"; Today refreshes after health saves; one fade on a form switch; no doubled border on the Quick actions menu. Checked: lint, typecheck, `pnpm test` 471/471 (116 files), e2e expenses, feed, health, vet-visits, sets, today, a11y and shell 22/22 (the phone `+` test now taps "Quick actions").
- **Follow-ups:** A saved feed, medicine or vet expense can still be moved to another category with Change (`PATCH`); only moving one *into* those categories is refused. Melvin to decide whether linked expenses should be locked. `src/components/farm-loans` has 5 design-audit errors and 1 warning from before this project. The Segmented control shows no required or optional marker (ingredient unit, sale method). The vet visit form doesn't pick the only Set for you (the medicine form does). Checked with Docker on 13 Dec: lint and typecheck clean; `pnpm test` 431/431 (113 files); `pnpm test:e2e` 39 passed, 1 failed, 2 skipped (screenshots, run on their own): the failure is `offline.spec.ts` "a log saved with no signal…", the same `net::ERR_FAILED` as before this project (it fails at 89afb76 too). Screenshots at 375px and 1280px checked for the picker, Health and Feed; the screenshots spec now waits for data and open animations first. Design audit: the shared folders and the five screen folders (`expenses`, `feed`, `health`, `sales`, `sets`) at 0 errors; whole `src` at Errors: 101, Warnings: 5.

### 2026-12-13 — Monochrome web foundation
- **Agent:** Claude Code (Fable 5.1) · **Task:** revamp project 1 of 5 (spec: docs/superpowers/specs/2026-12-12-web-foundation-monochrome-design.md, plan: docs/superpowers/plans/2026-12-12-web-foundation-monochrome.md)
- **Summary:** The web app now runs on the monochrome design system: tokens and fonts (old names kept as aliases), every shared component (buttons, fields, panels, tabs, tables, overlays), the collapsible grey rail with a white canvas, white phone bars, sign-in as a frosted card, greyscale charts, and the step-flow / view-swap / route-progress / skeleton motion set. Design audit: 323 errors on 12 Dec → 113 now across `src`, 0 in the shared component folders.
- **Files:** `src/app/globals.css`, `src/app/layout.tsx`, `src/app/(app)/loading.tsx`, `src/app/(auth)/layout.tsx`, `src/app/manifest.ts`, `src/utils/cn.ts`, `src/lib/type-roles.ts`, `src/components/kotila/**`, `src/components/ui/**`, `src/components/layout/**`, `src/components/dev/**`, `src/components/auth/**` (sign-in pages), `src/hooks/use-rail-collapsed.ts`, `src/utils/rail/*`, `scripts/audit-design.mjs`, `DESIGN.md`, `docs/08-design-system.md`, `e2e/a11y.spec.ts`, `e2e/screenshots.spec.ts`
- **Packages:** motion@15.0.2 (added)
- **Migrations:** none
- **Follow-ups:** Screens outside the four shared folders still carry old aliases: whole-`src` `pnpm design:audit` on 2026-12-13 shows Errors: 113, Warnings: 6 (722 files). Split by area (`node scripts/audit-design.mjs <folder> | head -2`): the four shared folders (`kotila`, `ui`, `layout`, `dev`) at Errors: 0, Warnings: 0 (117 files); the rest of `src/components` at Errors: 51, Warnings: 6 (166 files); `src/app` at Errors: 10, Warnings: 0 (114 files); the other `src` folders (`constants`, `svgs`, `utils`, `hooks`, `lib`, `schemas`, `server`, `db`, `types`) at Errors: 52, Warnings: 0 (324 files). Strict audit mode (`--strict` in CI) is switched on at the end of project 4. `components/ui/tabs.tsx` is unused (the app's own `kotila/tabs.tsx` is what every screen uses). Lint, typecheck, unit tests and the build ran. Checked with Docker on 13 Dec: `pnpm test` 362/362 (unit and database); `pnpm test:e2e` 37 passed, 1 failed — `offline.spec.ts` "a log saved with no signal… arrives once" fails the same way on the commit before this series (a hard navigation while offline to the Set's log page gets no response from the service worker), so it is pre-existing and not caused by the restyle; the ten screenshots at 375px and 1280px match the spec. Inputs keep the repo's 56px (phones) / 44px (laptops) targets rather than the guide's 48/40; change DESIGN.md if that is ever relaxed.

### 2026-12-12 — Implementation plan: web foundation on the monochrome system
- **Agent:** Claude Code (Fable 5.1) · **Task:** plan (revamp project 1 of 5)
- **Summary:** Twelve bite-sized tasks that take the approved spec to code: audit script and DESIGN.md, tokens and fonts, buttons and chips, fields, panels and notices, tabs and tables, overlays, the motion set (step flow, view swap, route progress, skeleton), shells, Showcase pages, charts, then a sweep with screenshots and docs. Each task ends with lint, typecheck, tests and a zero-error audit of the files it touched. No app code changed yet.
- **Files:** `docs/superpowers/plans/2026-12-12-web-foundation-monochrome.md`
- **Packages:** none yet (`motion@15.0.2` is added in task 1 of the plan)
- **Migrations:** none
- **Follow-ups:** Run the plan task by task; the final task writes the before/after audit report.

### 2026-12-12 — Design spec: web foundation on the monochrome system
- **Agent:** Claude Code (Fable 5.1) · **Task:** design (revamp project 1 of 5)
- **Summary:** Melvin asked for a full revamp: a calmer, easier design on the web, Quick Access for the daily jobs, Feed and Health as their own sections, an expense type picker, trimmed required fields, chart-led reports, and a separate native phone app. Decisions taken and recorded in the spec: monochrome with green as the accent, the web stays responsive, "Others" keeps all eight categories, vet visits become their own record, soft transitions everywhere. This entry adds only the first spec (tokens, fonts, shared components, shells, motion). No app code changed.
- **Files:** `docs/superpowers/specs/2026-12-12-web-foundation-monochrome-design.md`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Specs for projects 2 to 5 (navigation, recording flows, reports, native app) come one at a time after each build.

### 2026-11-30 — Optional dose, editable sales, bills shared by several Sets
- **Agent:** Claude Code (Fable 5.1) · **Task:** follow-up (P2.4, P1.6, P1.5)
- **Summary:** Melvin asked for three things. (1) On Health, a treatment's amount / dose is optional; the expense line names the item alone when there is none. (2) Sales can be changed: the sale sheet has **Change**, opening a form for Set, date, buyer, birds × price = total, paid at the sale, deposit and method. The server checks the Set again (it must exist, the sale can't be before it started, and its birds can't pass what the Set has alive, counting the sale's own), checks the buyer, keeps amounts agreeing and never overpaid, and needs a reason after the day for any change to birds, money, Set, buyer or date. Balances, Set figures, buyer figures, Today and the cash position all read the sales table, so they follow. (3) An expense can be shared by two or more Sets: the picker on Add expense takes several Sets, shows each Set's share as you type, and the server writes one row per Set with the amount split evenly in whole naira (the lowest-numbered Sets carry any naira left over). Rows of one bill share a `splitGroupId` and each has a fixed derived `clientId`, so a resend (online or from the outbox) returns the same rows. The list says "Shared with Set 5 · ₦30,000 in all"; P&L, cash and reports keep reading plain rows. Moving one share to another Set takes it out of the group.
- **Files:** `src/schemas/{health,expense}.ts`, `src/db/schema/{health,expenses}.ts`, `src/server/services/health/records.ts`, `src/server/services/sales/edit.ts`, `src/server/services/expenses/{create,create-shared,insert,split-shares,update,rows}.ts`, `src/server/services/sets/require-sets.ts`, `src/server/derive-uuid.ts` (+ test), `src/utils/metrics/split-amount.ts` (+ test), `src/utils/format/split-note.ts` (+ test), `src/utils/sets/{sale-set-options,attribution-sets}.ts`, `src/constants/attribution.ts`, `src/components/kotila/{attribution-field,attribution-tile}.tsx`, `src/components/expenses/{expense-sheet,expense-fields,expense-form-schema,split-preview,expense-list,expense-phone-rows}.tsx`, `src/components/sales/{edit-sale-sheet,sale-sheet,sale-form-state,sales-screen,buyer-screen,new-sale-sheet}.tsx`, `src/components/health/{treatment-sheet,treatments-panel}.tsx`, `src/types/{expense,health}.ts`, `src/lib/query/persister.ts` (`CACHE_BUSTER`), tests in `src/app/api/{health,sales,expenses}/*.db.test.ts`, `e2e/{expenses,sales}.spec.ts`, docs 03 and 04
- **Packages:** none
- **Migrations:** `0005_shared_expenses_optional_dose.sql`
- **Follow-ups:** A saved share is changed on its own (its amount, with a reason after the day); there is no way yet to change a whole shared bill at once. Payments on a sale still can't be changed or removed. Sales can't be removed.

### 2026-11-03 — Choose the next Set's number
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P1.3)
- **Summary:** Melvin started a Set by mistake and deleted it, so the next Set would skip a number. Settings › Set numbers now shows "Next new Set" with a Change button: owners and managers can set the number the next Set gets, as long as it's above every number in use (removed Sets included). The form and the API both refuse a lower one (409). The change is audited ("changed the next number on Sets from 6 to 5"). Setting it locks the Sets table so a Set being started at the same moment can't clash.
- **Files:** `src/server/services/sets/next-number.ts`, `src/app/api/sets/next-number/{route.ts,next-number.db.test.ts}`, `src/components/settings/{next-set-number-panel,next-set-number-sheet,set-numbers-screen}.tsx`, `src/hooks/queries/use-next-set-number.ts`, `src/lib/query/query-keys.ts`, `src/types/sets.ts`, `src/constants/activity-kinds.ts`, `src/utils/format/audit-value.ts`, `src/utils/activity/describe-activity.test.ts`, `docs/04-api.md`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Not checked by screenshot or e2e. There is still no way to delete a Set in the app.

### 2026-10-20 — Farm loans: repayment schedules, payments and missed-payment emails
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P3.3)
- **Summary:** Melvin asked for a place to record loans the farm took, with how they're repaid. New **Finance › Farm loans** (owners only): lender, amount, date received, interest a year, how often (every week, month or 3 months), number of repayments, first due day and each repayment (the form offers the even repayment that clears the loan at that interest). Each loan has its own page with the schedule (paid, paid late, part paid, due today, missed, upcoming) and every payment; payments settle the oldest repayment first and can't be more than is left. Loans and payments can be removed with a reason. The loan counts as money in and repayments as money out in the cash position. From 9am the day after a repayment is missed, owners get one email per missed repayment (claimed in `reminder_runs`, retried if the send fails); repayments due before the loan was entered are not emailed.
- **Files:** `src/db/schema/farm-loans.ts`, `src/schemas/farm-loan.ts`, `src/types/farm-loan.ts`, `src/constants/{loan-frequencies,installment-status,finance-tabs,route-access,activity-kinds}.ts`, `src/utils/metrics/{loan-terms,loan-position}.ts` + `farm-loans.test.ts`, `src/utils/dates/{add-months,hour-in-zone}.ts`, `src/utils/format/loan-terms.ts`, `src/utils/farm-loans/loan-tag.ts`, `src/server/services/farm-loans/{list,writes}.ts`, `src/server/services/reminders/{missed-loan-payments,owner-emails}.ts` + db test, `src/server/mail/missed-loan-payment.ts`, `src/server/reminder-timer.ts`, `src/server/services/finance/cash-lines.ts`, `src/server/services/activity/money-lookups.ts`, `src/app/api/finance/{farm-loans/**,farm-loan-payments/[id]}`, `src/app/(app)/finance/loans/**`, `src/components/farm-loans/*`, `src/hooks/queries/use-farm-loans.ts`, `e2e/farm-loans.spec.ts`, docs 03, 04, 13
- **Packages:** none
- **Migrations:** `0004_farm_loans.sql`
- **Follow-ups:** Loan terms can't be edited yet (remove and record again). Interest on farm loans isn't split out of repayments in the Set P&L; repayments count only in the cash position. Emails need `RESEND_API_KEY`. Checked on desktop by screenshot; not on a phone.

### 2026-10-18 — Change a Set's number in Settings
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P1.3)
- **Summary:** Melvin asked to edit Set numbers from Settings. New **Settings › Set numbers** (owners and managers): pick a Set and type its new number. The number must be a whole number, 1 or more, and not used by another Set (removed Sets included); the form says so before saving and the API refuses it too (422, or 409 for a taken number). The change is audited ("changed Set number on Set 7 from 4 to 7"). After a change the number sequence moves past the highest number, so the next new Set never clashes. The database also refuses a number below 1.
- **Files:** `src/server/services/sets/renumber.ts`, `src/app/api/sets/[id]/number/{route.ts,number.db.test.ts}`, `src/components/settings/{set-numbers-screen,set-number-sheet}.tsx`, `src/app/(app)/settings/sets/page.tsx`, `src/schemas/set.ts`, `src/hooks/queries/use-sets.ts`, `src/constants/settings-tabs.ts`, `src/db/schema/sets.ts`, `src/utils/format/audit-value.ts`, `docs/04-api.md`
- **Packages:** none
- **Migrations:** `0003_set_number_positive.sql`
- **Follow-ups:** Not checked by screenshot or e2e. Highest number allowed is 9999.

### 2026-10-18 — Phone layout sweep: header band, grouped missed days, readable activity
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P0.5, P1.7)
- **Summary:** I screenshotted every page at 390px and 1280px and fixed what overlapped. On phones the green band now grows with the page header, and two or more header buttons stack full width with the main one on top (they used to sit half on the band). Notices keep their text beside the icon. Big figures are a step smaller on phones and end in "…" with a tooltip if still too wide. Today groups missing logs into one notice when more than two Sets are behind, and shows the first 6 tasks with "Show all". Activity lines are now one sentence with when, role and why underneath, the same on phone and desktop. Dates read "18 Oct 2026", big counts get commas, and lists (the breed curve) no longer print "[object Object]". Vaccine rows show small labels on phones.
- **Files:** `src/components/layout/page-header.tsx`, `src/components/kotila/{notice,figure}.tsx`, `src/components/kotila/fields/cell-input.tsx`, `src/components/today/{missed-days-all,task-list}.tsx`, `src/components/daily-log/missed-days.tsx`, `src/components/audit/activity-list.tsx`, `src/components/settings/vaccine-row.tsx`, `src/components/finance/capacity-panel.tsx`, `src/utils/format/audit-value.ts`, `src/utils/activity/describe-activity.ts` + test, `e2e/{today,feed}.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Sales and some other tables still scroll sideways on phones (by design, with a pinned first column); phone card views for Sales would be the next step.

### 2026-10-18 — Shareholder pages, named activity, feed picker, hints and date picker
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P1.4, P2.3, P3.3, P0.5)
- **Summary:** Melvin asked for a page per shareholder, readable logs for contributions, an easier way to manage feed types, and shadcn inputs with tooltips. Selecting a shareholder now opens `/finance/capital/[id]`: their figures, every naira in and out (each line opens its history), their loans, and every change to any of it. The activity log now names capital entries, payments, manure sales, cash counts, feed types and buys, treatments and doses ("added Emeka's contribution of ₦360,000 on 1 Jun"). Money history is for owners only. The daily log and feed purchase pick a feed in a combobox, with "Add a new feed type" and "Change" right there; a feed can be deleted only when no log or purchase uses it (otherwise it is retired), and repeats are refused. New `Hint` (one-line tooltip on a control, or an info icon that also opens on tap) and an `info` prop on fields, figures and panels; a test keeps hint text short and free of em dashes. New `TruncatedText`: long text in tables and names ends in "…" with the full text in a tooltip. Native date inputs are now a shadcn calendar picker (`DateInput`); textareas and table-row inputs use shadcn. Sheets open from the bottom on phones, and panels wrap their action under the title instead of squeezing it.
- **Files:** `src/components/kotila/{hint,truncated-text,ledger-cell,person,panel,figure,sheet,attribution-field}.tsx`, `src/components/kotila/hint-messages.test.ts`, `src/components/kotila/fields/{date-input,cell-input,field,text-input,select,money-input}.tsx`, `src/components/kotila/table/{ledger-body-row,table-toolbar}.tsx`, `src/components/ui/{calendar,combobox,input-group,textarea}.tsx` (shadcn), `src/components/feed/feed-type-field.tsx`, `src/components/settings/{feed-type-sheet,feed-types-screen,vaccine-row,vaccine-schedule-form,breed-row}.tsx`, `src/components/finance/{shareholder-screen,shareholder-figures,capital-entries-panel,shareholder-activity-panel,capital-screen,ownership-panel,loans-panel,contribution-sheet,loan-sheet}.tsx`, `src/components/audit/{activity-list,history-sheet}.tsx`, `src/app/(app)/finance/capital/[id]/page.tsx`, `src/app/api/finance/shareholders/[id]/route.ts`, `src/app/api/feed/types/[id]/route.ts`, `src/app/api/audit/route.ts`, `src/server/services/{feed-types,finance/shareholder-detail,activity/money-lookups,activity/context}.ts`, `src/utils/{dates/local-date,format/audit-value}.ts`, `src/lib/query/persister.ts`, every sheet with a date, tests `shareholder-detail.db.test.ts`, `feed-types.db.test.ts`, `local-date.test.ts`, `docs/11-versions.md`
- **Packages:** react-day-picker@10.0.2, date-fns@4.4.0 (added, for shadcn `calendar`)
- **Migrations:** none
- **Follow-ups:** Recorders can pick feeds but not add them (the API keeps feed types to owners and managers); the picker says to ask a manager. `CACHE_BUSTER` bumped (feed types gained `uses`).

### 2026-10-03 — Expenses open on every month
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P1.5)
- **Summary:** Melvin asked for Expenses to show every month by default instead of the current month. The Month filter now starts on "Every month"; picking a month still narrows the list.
- **Files:** `src/components/expenses/expenses-screen.tsx`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** none.

### 2026-09-29 — Capital page no longer crashes on an old saved cache
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P1.8, P3.3)
- **Summary:** Melvin saw "e.removed is undefined" on `/finance/capital`. The phone's saved query cache still held capital data from before removed shareholders existed, and the page drew it before fetching again. The cache version (`CACHE_BUSTER`) was never bumped after P1.8; it is now, so old caches are thrown away.
- **Files:** `src/lib/query/persister.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Bump `CACHE_BUSTER` whenever an API response changes shape.

### 2026-09-29 — Tables: search, filters and a pinned first column
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P0.5)
- **Summary:** Melvin asked for every table to copy the Rumor guest table and to get search and filters. `LedgerTable` now runs on TanStack Table v9. Every table has a search box, and tables with useful groups have a Filter button: its choices come from the rows, each with a count, and a filter with only one choice is hidden. When a table scrolls sideways its first column stays put, with a soft fade beside it. Row taps are ignored after a drag, on a control inside the row, or when closing an overlay above it. Tables can show placeholder rows while loading and show "Nothing matches" with a way to clear the search. Totals hide while the rows are narrowed. The Sets and Expenses phone lists use the same search. The toolbar is left out of print. The ledger layout is kept; virtual scrolling is not copied, because the farm's tables are small and sit inside the page scroll.
- **Files:** `src/components/kotila/ledger-table.tsx`, `src/components/kotila/table/*`, `src/hooks/{use-ledger-query,use-table-scroll-state}.ts`, `src/utils/table/{cell-text,row-click}.ts` + tests, `src/types/ledger.ts`, `src/constants/set-status-labels.ts`, `src/components/ui/popover.tsx` (shadcn), every table caller (filters per table), `src/components/expenses/expense-phone-rows.tsx`, `e2e/table-search.spec.ts`, docs 08 and 11
- **Packages:** @tanstack/react-table@9.2.4 (added)
- **Migrations:** none
- **Follow-ups:** Expenses' Filter button offers only Paid by and Receipt, because the screen already filters by Set, category and month. Search and filters reset when you leave the page (they aren't kept in the URL).

### 2026-09-29 — Finance figures refresh when a page opens
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P2.5, P3.3)
- **Summary:** Melvin found Finance stale. Cash position, P&L and capital now fetch again every time a page opens and count as fresh for one minute (`FINANCE_QUERY`). Sales and expenses used to refresh only the cash figure; they, feed buys and treatments with a cost now refresh all finance figures.
- **Files:** `src/lib/query/query-client.ts`, `src/hooks/queries/{use-finance,use-capital,use-sales,use-expenses,use-feed,use-health}.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** none.

### 2026-09-29 — Pay out removed shareholders
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P3.3)
- **Summary:** Melvin asked to record withdrawals for shareholders, including removed ones. A removed shareholder can now have money taken out recorded (paying out someone who left); money put in and new loans are still refused. Capital and loans has a **Record a withdrawal** button; the sheet lists removed people as "Name (removed)" and, when one is picked, only allows money taken out and shows their net position.
- **Files:** `src/server/services/finance/capital-writes.ts`, `src/components/finance/{contribution-sheet,capital-screen}.tsx`, `src/app/api/finance/capital/capital.db.test.ts`, `e2e/capital.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** none.

### 2026-09-29 — Profile, emailed passwords, shareholder removal, activity log, 6pm reminder
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P1.1, P3.3)
- **Summary:** Melvin asked for five things. (1) Your name opens `/profile`: details, change password (current, new, again), sign out; the account sheet is gone. (2) Owners **add someone** and the app emails a starting password with the sign-in link and the how-to video; the person must choose their own at first sign-in (proxy and API gate); **Reset password** does the same; if the email fails the owner sees the password once. (3) Shareholders can be **removed** and restored with a reason: money stays in the books, shares stop counting, no new money or loans. (4) **Settings › Activity** (owners): every record change and every sign-in, failed sign-in, sign-out and password change, in plain words, filtered by person, kind and day. (5) At **6pm Lagos** owners get one email listing running Sets with no log today (claimed per day in `reminder_runs`). Email goes through Resend's HTTP API; nothing is sent without `RESEND_API_KEY`. Also: db and e2e test setups now refuse a remote `DATABASE_URL` (the local `.env` points at production RDS).
- **Files:** `src/components/profile/*`, `src/app/(app)/profile/page.tsx`, `src/app/api/me/password`, `src/server/services/{password,people}.ts`, `src/server/{auth-events,password-gate,generate-password,reminder-timer}.ts`, `src/server/mail/*`, `src/app/api/users/{route.ts,[id]/password}`, `src/components/settings/{add-person-sheet,starting-password,person-sheet,activity-*}.tsx`, `src/server/services/activity/*`, `src/app/api/activity`, `src/utils/activity/describe-activity.ts`, `src/constants/activity-kinds.ts`, `src/server/services/reminders/*`, `src/server/services/finance/{capital,capital-writes}.ts`, `src/components/finance/{shareholder-sheet,ownership-panel}.tsx`, `src/server/auth-options.ts`, `src/proxy.ts`, `src/instrumentation.ts`, `src/db/schema/{activity,users,finance}.ts`, `test/db/test-database-url.ts`, `e2e/{auth,shell}.spec.ts`, `e2e/e2e-env.ts`, docs 03/04/05/13, `.env.example`; removed `account-sheet.tsx`, `invite-sheet.tsx`, `invite-link.tsx`
- **Packages:** none (Resend is called with `fetch`)
- **Migrations:** `0002_profile_activity_reminders.sql`
- **Follow-ups:** Set `RESEND_API_KEY` on Deckhand. Emailing a password leaves it in the person's inbox; the first-sign-in change limits that. Changing a password doesn't sign out other devices. Older invite links still work until they expire.

### 2026-09-29 — SSL to RDS no longer depends on NODE_EXTRA_CA_CERTS
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P0.2)
- **Summary:** On Deckhand, sign-in and setup failed with "self-signed certificate in certificate chain": the app reached RDS over SSL but didn't trust Amazon's certificate. The image was fine; the same error comes back when `NODE_EXTRA_CA_CERTS` is overridden (e.g. set to a laptop path in the host's settings). Both database pools now hand pg the certificate file directly (`sslrootcert`, from `RDS_CA_FILE` in the image) for any `*.rds.amazonaws.com` host. Checked in the image with Deckhand's hardening against the real RDS: with `NODE_EXTRA_CA_CERTS` broken and even without `sslmode`, migrations run and the owner signs in.
- **Files:** `src/db/with-rds-ca.ts` (new, with test), `src/db/index.ts`, `src/db/run-migrations.ts`, `Dockerfile`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** If Deckhand's settings have `NODE_EXTRA_CA_CERTS`, remove it (harmless now, but it prints a warning).

### 2026-09-29 — Sign-in logs database errors instead of showing them
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P1.1)
- **Summary:** On production, sign-in failed because the app couldn't read the database, and NextAuth sent the raw SQL error (with the email) to the browser, while the server log didn't have the real reason. Sign-in now logs "Sign-in could not read the database: …" with Postgres's reason, and the page says "the app can't reach its database". `describeDbError` has its own file so sign-in doesn't load the migrator. Checked on a production build with a wrong database password.
- **Files:** `src/server/auth-options.ts`, `src/components/auth/sign-in-form.tsx`, `src/db/describe-db-error.ts` (new), `src/db/{run-migrations,migrate}.ts`, `src/server/db-on-start.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Production RDS has the tables and the owner (made from a laptop `db:setup`). The deployed app still can't read it: check Deckhand's `DATABASE_URL` ends in `?sslmode=verify-full`, and set `NEXTAUTH_URL` to `https://kotilafarms.com`.

### 2026-09-29 — Say when RDS refuses a connection without SSL
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P0.2)
- **Summary:** The production database was never reached because `DATABASE_URL` had no `?sslmode=verify-full`; RDS answered "no pg_hba.conf entry … no encryption". The migrate error now adds "Add ?sslmode=verify-full to the end of DATABASE_URL." Checked against the real RDS (read only): without SSL refused, with SSL connected, database empty.
- **Files:** `src/db/run-migrations.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Settings fix on Deckhand: add `?sslmode=verify-full` to `DATABASE_URL`.

### 2026-09-29 — The app creates its tables and first owner when it starts
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P0.2)
- **Summary:** On Deckhand nobody could sign in: the tables were never created, because the start script wasn't reliably run. The app now migrates and adds the first owner itself when the server starts (`src/instrumentation.ts` → `dbOnStart`), turned on in the image by `DB_SETUP_ON_START=true`; the image starts with plain `node server.js` again and `docker-start.sh` is gone. New `pnpm build:prod` (`db:generate`, `build`, `build:db-scripts`), which the Dockerfile runs. Migrate and setup logic moved to `runMigrations` and `runSetup`, shared by the app and the two scripts. Checked with the legacy builder: blank database → tables, owner, sign-in as owner works; restart leaves the owner alone; unreachable database logs the reason in 15s and the app keeps serving.
- **Files:** `src/server/db-on-start.ts` (new), `src/db/run-migrations.ts` (new), `src/db/setup/run-setup.ts` (new), `src/instrumentation.ts`, `src/db/migrate.ts`, `src/db/setup/{index,setup-env}.ts`, `package.json`, `Dockerfile`, `docker-compose.yml`, `.env.example`, `docs/13-deploy.md`; removed `docker-start.sh`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** `db:generate` in the build writes a migration into the image if someone changes the schema without committing one; always run it locally and commit.

### 2026-09-29 — App starts at once; database setup runs alongside it
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P0.2)
- **Summary:** Deckhand's health check still failed: the start script waited for migrations before starting the app, so a slow or unreachable RDS meant nothing answered. The app now starts straight away (as before the setup-on-start change), and migrations and first-owner setup run next to it. A failure is logged ("Database setup failed…") and the app keeps running. Checked with the legacy builder: `/` answers in 1–2s with RDS unreachable and on a blank database, where the owner is still made.
- **Files:** `docker-start.sh`, `docs/13-deploy.md`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** On a brand-new database the first few seconds of requests can fail until migrations finish.

### 2026-09-29 — Migrations give up fast when the database can't be reached
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P0.2)
- **Summary:** Deploy #7 on Deckhand failed its 60s health check with no error in the build log. With no connect timeout, a migration against an unreachable RDS waits for the network to give up, past the health check. It now stops after 15 seconds with "Connection terminated due to connection timeout", and logs which host it is connecting to (no password).
- **Files:** `src/db/migrate.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** The real cause of #7 is in Deckhand's runtime logs (likely RDS not reachable: public access, security group, or DATABASE_URL).

### 2026-09-29 — Container migrates and makes the first owner on start
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P0.2, P2.6)
- **Summary:** On Deckhand the app started but no owner was made: the image only ran `server.js`, and the migrate and setup jobs were never run. The image now starts with `docker-start.sh`: migrate, then setup when `FIRST_OWNER_EMAIL` is set, then the app. Both steps are safe to repeat; if either fails, the container stops. `DB_SETUP_ON_START=false` skips both. Compose drops its separate `migrate` job. A failed migration now prints the real reason (e.g. "password authentication failed"). Checked with the built image against a blank database: first start makes the owner, later starts leave it alone, removing `FIRST_OWNER_*` skips setup, a wrong password stops the container. No BuildKit-only Dockerfile features (Deckhand builds with the legacy builder); checked with `DOCKER_BUILDKIT=0`.
- **Files:** `docker-start.sh` (new), `Dockerfile`, `docker-compose.yml`, `src/db/migrate.ts`, `.env.example`, `docs/13-deploy.md`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Migrations have no lock; with more than one copy of the app, set `DB_SETUP_ON_START=false` and migrate once per deploy.

### 2026-09-27 — App container for AWS: database outside the image
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P0.2, P2.6)
- **Summary:** Melvin said Docker is for running the app, and production's database is AWS RDS. Compose no longer forces the local database: the app and a `migrate` job use `DATABASE_URL` from `.env` (RDS in production); the Postgres container is now only for local development (`localdb` profile, or `docker compose up -d db`). The image can migrate and set up a database by itself (`node db-migrate.cjs`, `node db-setup.cjs`, bundled with esbuild), and trusts Amazon's RDS certificates so `?sslmode=verify-full` works. Fixed a production-only PDF bug: behind HTTPS the session cookie is `__Secure-…`, which Chromium won't store for `http://127.0.0.1`, so the printer now passes the Cookie header through instead. Checked end to end: built the image, pointed it at a separate database, ran migrate and setup (twice), signed in and downloaded a PDF from the container.
- **Files:** `Dockerfile`, `docker-compose.yml`, `src/db/migrate.ts`, `package.json` (`build:db-scripts`), `src/server/services/reports/print-pdf.ts`, `eslint.config.mjs`, `.gitignore`, `.env.example`, `docs/13-deploy.md` (new), `README.md`, `AGENTS.md` (stack and commands)
- **Packages:** none (esbuild was already a dev dependency)
- **Migrations:** none
- **Follow-ups:** Not tried against a real RDS instance or over HTTPS (the cookie hand-off was checked with Chromium directly). Load balancers may want a health check: `/sign-in` answers 200 without the database.

### 2026-09-27 — Buttons keep their colours on hover; steady focus rings
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P0.5)
- **Summary:** Melvin saw button text turn black on hover. Cause: our Button and IconButton wrapped shadcn's Button in its `ghost` variant, which adds `hover:text-foreground` (and `aria-expanded:bg-muted`), so every variant's text went near-black on hover. They now render Base UI's button directly with only Kotila classes: hover changes the background, never the text. Chips and segments keep their text colour on hover too (shadcn's toggle adds `hover:text-foreground`). A picked segment and the active tab now show the same green focus halo as everything else (their "selected" shadow was hiding it). Checked every control on `/dev/components`: rest, hover and keyboard focus. Also fixed the e2e date helper, which used the UTC day and broke "day N" checks just after midnight in Lagos.
- **Files:** `src/components/kotila/{button,icon-button,chip-group,segmented,tabs}.tsx`, `e2e/helpers.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Kept on purpose: text links darken one green step on hover, and an unselected tab's grey label darkens on hover.

### 2026-09-26 — Steady accessibility check on sign-in
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P3.5)
- **Summary:** The sign-in accessibility check sometimes ran while the Sign in button was still fading from its "not ready" grey to green, and measured the colour mid-fade. It now waits for the button's resting colour (5:1 against white text) before scanning. No app change.
- **Files:** `e2e/a11y.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** none.

### 2026-09-26 — Editable Set schedules and share register
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P2.4, P3.3)
- **Summary:** Melvin asked for schedules to be adjustable and editable. On Health, each running Set's schedule has **Change schedule**: move a dose's due day, add a dose, or drop one not given yet (a given dose must be marked not given first); an optional reason is kept in the audit trail; stale copies and repeated doses are refused; the farm defaults in Settings stay as they are, and closed Sets can't change. The share register is editable too: select a shareholder to fix a name or share count, with a required reason in the history. Also fixed a flaky order in edit histories: rows written in one transaction share a time, so the create now always reads first.
- **Files:** `src/server/services/health/set-schedule.ts`, `src/app/api/sets/[id]/vaccine-schedule/route.ts`, `src/components/health/{set-schedule-sheet,set-dose-row,schedule-panel,health-screen}.tsx`, `src/server/services/finance/{capital,capital-writes}.ts`, `src/app/api/finance/shareholders/[id]/route.ts`, `src/components/finance/{shareholder-sheet,ownership-panel,capital-screen}.tsx`, `src/hooks/queries/{use-health,use-capital}.ts`, `src/types/capital.ts`, `src/server/services/audit-trail.ts`, tests in `src/app/api/{health,finance/capital}/*.db.test.ts`, `e2e/{health,capital}.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** none.

### 2026-09-26 — Schemas on zod/mini
- **Agent:** Claude Code (Opus 5.5) · **Task:** follow-up (P3.5)
- **Summary:** Melvin asked to switch to `zod/mini`. Every schema, form schema, route query and env check now uses its functional style (`.check(z.trim(), z.minLength(…))`, `z.optional`, `z.extend`, `z.partial`, `z.pipe`); shared `whole()` and `text()` checks live in `src/schemas/checks.ts`. Validation errors are caught as `z.core.$ZodError`. Messages are unchanged. First-visit JS on a phone fell from 348 KB to 279 KB and sign-in is ready about 0.4 s sooner on slow 4G. Also adds the schemas for the next two changes (a Set's own vaccine schedule, fixing the share register).
- **Files:** `src/schemas/*` (new `checks.ts`), `src/components/{expenses/expense-form-schema,daily-log/log-form-schema,auth/accept-invite-form,settings/breed-form}.tsx`, `src/server/{http,auth-options}.ts`, `src/server/services/{conflicts,sync/apply,sync/classify}.ts`, `src/app/api/{expenses/[id],health,conflicts/[id],audit,feed/prices}/route.ts`, `src/lib/env-schema.ts`, `src/db/setup/setup-env.ts`, `docs/02-architecture.md`, `AGENTS.md` (stack row)
- **Packages:** none (zod 4.6.5 ships `zod/mini`)
- **Migrations:** none
- **Follow-ups:** none.

### 2026-09-26 — App image checked with Chromium
- **Agent:** Claude Code (Opus 5.5) · **Task:** P3.5 (follow-up)
- **Summary:** `docker build .` now completes (the earlier failure was a slow fetch of Alpine's `chromium`). The image has Chromium 152 at `CHROMIUM_PATH=/usr/bin/chromium` and playwright-core's run-time files, so PDF downloads can work in the container. Closes the image-build follow-ups from P2.6, P3.1 and P3.2.
- **Files:** `AGENTS.md`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** A PDF hasn't been downloaded from a running container yet (needs the full stack with real env).

### 2026-09-26 — Hardening: accessibility, performance, safe queries
- **Agent:** Claude Code (Opus 5.5) · **Task:** P3.5
- **Summary:** Accessibility: an axe sweep of sign-in and 19 owner pages on laptop and phone (WCAG 2.0–2.2 A/AA, serious and critical) now runs in e2e and passes. Fixes it found: wide tables scroll inside a labelled box you can reach by keyboard; the big Set buttons' small text was 4.4:1 (now white, one shared `SetActionLink`); report pickers and the weekly "Week of" line sat on the phone's green band (now on a white panel). Performance measured on a mid-range Android profile (see `docs/02-architecture.md`). Queries: services no longer run side-by-side queries on one transaction's client (`queries` / `eachQuery` helpers: side by side on the pool, one after another in a transaction), which pg@9 will refuse; the test run is now free of those warnings. The P3.5 Playwright flows (offline daily log with reload, lost reply mid-sync, expense attribution, sale balances) were already in place from P1.4–P1.8.
- **Files:** `src/server/queries.ts` and every service that read in parallel, `src/components/ui/table.tsx` (`containerProps`), `src/components/kotila/{ledger-table,set-action-link}.tsx`, `src/components/daily-log/log-today-links.tsx`, `src/components/weights/weigh-index-screen.tsx`, `src/components/reports/{set-report-screen,weekly-screen,weekly-document}.tsx`, `e2e/a11y.spec.ts`, `docs/02-architecture.md`, `docs/11-versions.md`
- **Packages:** @axe-core/playwright@4.13.0 (added, dev)
- **Migrations:** none
- **Follow-ups:** zod is the biggest JS chunk (about 87 KB compressed); `zod/mini` would trim first visits on slow signal.

### 2026-09-26 — Buyer analytics
- **Agent:** Claude Code (Opus 5.5) · **Task:** P3.4
- **Summary:** The buyer page now reads like the design: phone and "buying since", Record a payment and New sale to them; birds (sales, Sets), average per bird with its gap to the bulk rate, total bought since, still owed (from which sale, how many days); a warning when a buyer pays ₦100+ a bird under the bulk rate, with what that came to over the year's birds; every sale with a totals row (opens the sale, payments and edit history); and every payment including deposits and money paid at the sale. The buyers list shows who pays under the bulk rate. One metric (`buyerInsight`) feeds both pages.
- **Files:** `src/utils/metrics/buyer-insight.ts`, `src/utils/sales/buyer-payments.ts`, `src/components/sales/{buyer-screen,buyer-figures,buyer-payments-panel,buyers-screen,sales-table,new-sale-sheet}.tsx`, `src/server/services/buyers.ts`, `src/types/sale.ts` (`vsBulk`), `e2e/buyer.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** none.

### 2026-09-26 — Partner capital and shareholder loans
- **Agent:** Claude Code (Opus 5.5) · **Task:** P3.3
- **Summary:** `/finance/capital` (owners only; Finance now has tabs): the share register with ownership from shares, and each person's money contributed, withdrawn and net; shareholder loans (lender, amount, advanced, repaid, days) with interest as three separate numbers — gross at 16% simple for the actual days, 10% withholding tax, net — and what is paid; borrowing capacity (loans outstanding against the agreed share of equity from Settings, room left, a warning when a new loan would pass the cap). Owners add shareholders, record money in or out, record a loan and mark it repaid; every write needs a connection, is saved once per clientId and audited. Capital and loans flow into the cash position (repayments out at principal + gross interest). Reproduces Emeka's loan (₦9,973 / ₦997 / ₦8,976) and Kosi's 24 days (₦5,260 / ₦526 / ₦4,734).
- **Files:** `src/server/services/finance/{capital,capital-writes}.ts`, `src/app/api/finance/{capital,shareholders,loans,loans/[id]}/route.ts`, `src/components/finance/{capital-screen,ownership-panel,capacity-panel,loans-panel,loan-breakdown,loan-sheet,loan-detail-sheet,contribution-sheet,shareholder-sheet,finance-tabs}.tsx`, `src/app/(app)/finance/capital/page.tsx`, `src/schemas/capital.ts`, `src/types/capital.ts`, `src/constants/finance-tabs.ts`, `src/hooks/queries/use-capital.ts`, `src/utils/metrics/finance-headlines.ts` (`capacityLine`), `e2e/capital.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Shareholders are added by an owner (no seed data), not preloaded. Shares can't be edited after adding yet; a mistake needs a new register entry.

### 2026-09-26 — Compare Sets
- **Agent:** Claude Code (Opus 5.5) · **Task:** P3.2
- **Summary:** `/reports/compare`: one dropdown per Set (First Set, Second Set, …); a Set picked in one list leaves the others; at least two; Add a Set, and remove from the third on. The table runs intake, mortality, birds sold, FCR, weight at sale, cost/revenue/margin per bird, net margin, feed share and profit, with the best named per row (only Sets with that figure take part; running Sets count for mortality only; a tie names nobody). Three findings under it: lowest mortality, best margin, revenue per bird from the first closed Set to the last. PDF download. Each Set's line comes from its Set report, so the numbers match everywhere. The three PDF routes now share one helper.
- **Files:** `src/utils/metrics/compare.ts`, `src/utils/format/compare-value.ts`, `src/utils/sets/default-compare.ts`, `src/server/services/reports/{compare,print-pdf}.ts`, `src/app/api/reports/compare/{route.ts,pdf/route.ts}`, `src/app/(print)/print/reports/compare/page.tsx`, `src/app/(app)/reports/compare/page.tsx`, `src/components/reports/compare-*.tsx`, `src/schemas/finance.ts` (`compareQuerySchema`), `src/types/compare.ts`, `src/constants/report-tabs.ts`, `e2e/compare.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Checked separately that `apk add chromium` works on `node:24-alpine` (it's large and slow to fetch; the earlier image build failed on the fetch). A full image build is still worth running before deploying.

### 2026-09-26 — Weekly review
- **Agent:** Claude Code (Opus 5.5) · **Task:** P3.1
- **Summary:** `/reports/weekly` (Reports now opens here): one note per Set running that week (Sunday to Saturday), this week or last. A rules engine over the metrics writes 3–6 short points, worst first, each ending in "Do this": late vaccines (grouped), weight under the standard (widening or not, gain against what the standard needs, where it's heading at day 35, feeders needed), feed running out (bags to order and by when, at the last price), deaths above last week and the running average (brooding week left out), pen tags seen 3+ days (advice per tag), vaccines given late, missing logs. When nothing is wrong: one line. Figures: deaths, weight vs standard, FCR so far and where it's heading, feed cost per kg. PDF download like the Set report. Reports pages share tabs.
- **Files:** `src/utils/metrics/weekly/{week-facts,review-points,set-review}.ts`, `src/utils/dates/week-of.ts`, `src/constants/{tag-advice,weekly-how,report-tabs}.ts`, `src/server/services/reports/weekly.ts`, `src/app/api/reports/weekly/{route.ts,pdf/route.ts}`, `src/app/(print)/print/reports/weekly/page.tsx`, `src/app/(app)/reports/{page.tsx,weekly/page.tsx}`, `src/components/reports/{weekly-*,report-tabs}.tsx`, `src/schemas/report.ts`, `src/types/weekly.ts`, `src/utils/format/dates.ts` (`weekSpan`), `next.config.ts`, `e2e/weekly.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Feed run-out points only appear for the current week (stock is known for today, not for past weeks). The Docker image build failed at `apk add chromium` on this machine (network fetch); the PDF works in dev and e2e with the installed Chrome — check the image build before deploying. Restarted the stopped `db` container (exit 0, stopped outside this session) on port 5434; its data was kept.

### 2026-09-26 — Set report and PDF
- **Agent:** Claude Code (Opus 5.5) · **Task:** P2.6
- **Summary:** `/reports/set`: pick a Set or all closed Sets and read the full picture — intake, deaths, birds sold, weight at sale, revenue, expenses, profit, margin, per-bird money, FCR, feed cost per kg live weight, mortality, spend by category, growth against the standard (one Set), the largest expenses by date, and unpaid balances in the footnote. Reproduces Set 3 (FCR 1.74, ₦1,806 a kg). Download PDF prints the server-rendered A4 page `/print/reports/set` with headless Chromium, signed in as the person asking.
- **Files:** `src/server/services/reports/{set-report,print-pdf}.ts`, `src/app/api/reports/set/{route.ts,pdf/route.ts}`, `src/app/(print)/print/reports/set/page.tsx`, `src/app/(app)/reports/{page.tsx,set/page.tsx}`, `src/components/reports/*`, `src/components/kotila/button.tsx` (`download`), `src/utils/metrics/{set-performance,report-headlines}.ts`, `src/utils/format/set-names.ts`, `src/lib/env-schema.ts` (`CHROMIUM_PATH`, `INTERNAL_APP_URL`), `src/app/globals.css` (white paper when printing), `Dockerfile` (Alpine `chromium`), `next.config.ts`, `test/api/set3.ts`, `e2e/reports.spec.ts`, `docs/02-architecture.md`
- **Packages:** playwright-core@1.63.0 (added)
- **Migrations:** none
- **Follow-ups:** The Docker image with Chromium wasn't built here (Docker build takes a while; check `docker compose --profile app up --build` before deploying). `pg` warns about queries run side by side on one transaction (`Promise.all` inside a transaction); it still works but pg@9 will refuse it — tidy up in P3.5.

### 2026-09-26 — Set P&L, cash position and cash counts
- **Agent:** Claude Code (Opus 5.5) · **Task:** P2.5
- **Summary:** `/finance`: cash position since the last count (money in: sale money received, deposits, payments, manure, capital, loans; money out: every expense by category, withdrawals, loan repayments with gross interest), what should be on hand, and what buyers owe (not cash yet). Owners record a count (cash box + bank; needs a connection): the difference against the books is saved and the count becomes the new starting point; same-day entries made after the count still count. Set P&L for one Set or all closed Sets: revenue, expenses, profit, margin, per-bird figures, feed share, spend by category; capital items spread over Sets count their share. Reproduces Set 3 (₦568,750, 15.96%, ₦6,440 a bird). Today gets cash and feed price cards.
- **Files:** `src/server/services/finance/*`, `src/app/api/finance/{cash,pnl,reconciliations}/route.ts`, `src/components/finance/*`, `src/components/today/{cash-card,feed-card,manager-today}.tsx`, `src/app/(app)/finance/page.tsx`, `src/schemas/finance.ts`, `src/types/finance.ts`, `src/utils/metrics/{cash-since,finance-headlines}.ts`, `src/utils/sets/pnl-choices.ts`, `src/hooks/queries/use-finance.ts`, `e2e/finance.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Capital and loans screens (P3.3) add the Partner capital and Shareholder loans tabs; their money already flows into the cash position. Any Set combination beyond "all closed" comes with Compare Sets (P3.2).

### 2026-09-26 — Health and vaccines
- **Agent:** Claude Code (Opus 5.5) · **Task:** P2.4
- **Summary:** `/health`: the most pressing dose leads (late, then due today, then tomorrow, with doses = live birds and how to give it) with Mark as given; each running Set's schedule shows due day and date, when given and by whom, and a status (given, given N days late, N days late, due today or tomorrow, upcoming); a dose can be marked given on a day or cleared (audited). Treatments: Set, date, item (quick picks from the spec's list), amount, cost and why; a cost becomes a Drugs and vaccines expense on the Set in the same transaction; saved once per clientId. Settings › Vaccine schedule edits the defaults new Sets copy. Today's vaccine tasks use the same status rule and link to Health for roles that can open it.
- **Files:** `src/server/services/health/*`, `src/server/services/expenses/category-by-key.ts` (moved from feed), `src/app/api/{health,sets/[id]/vaccines,settings/vaccine-schedule}/**`, `src/components/health/*`, `src/components/settings/{vaccines-screen,vaccine-schedule-form,vaccine-row}.tsx`, `src/app/(app)/{health,settings/vaccines}/page.tsx`, `src/schemas/health.ts`, `src/types/health.ts`, `src/utils/metrics/{vaccine-status,health-headlines,today-tasks}.ts`, `src/constants/health-items.ts`, `src/server/services/today.ts`, `e2e/health.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** A running Set's own due days can't be moved yet (only the defaults). Set detail tabs for health come with the Set report work.

### 2026-09-26 — Feed
- **Agent:** Claude Code (Opus 5.5) · **Task:** P2.3
- **Summary:** `/feed`: bags in the store per feed (bought − used from the daily log, kg turned into bags), daily rate and days left, a run-out warning with an order-by day, the price per bag over the last six purchases with the change stated and what a ₦1,000 rise costs a Set, and every feed and ingredient buy. Feed purchase sheet: bags × price per bag = total (any two, none blank), bag size, transport as its own Transport expense, supplier, date, Set or the store. Ingredient sheet: what, quantity × cost each = total, which Set. Each buy writes its expenses in the same transaction and is saved once per clientId. Settings › Feed types (add, change, retire; audited). Today lists a feed running out within a week.
- **Files:** `src/server/services/feed/*`, `src/server/services/{feed-types,today}.ts`, `src/app/api/feed/**`, `src/components/feed/*`, `src/components/settings/feed-type*.tsx`, `src/components/kotila/charts/price-chart.tsx`, `src/components/kotila/attribution-field.tsx` (`allowOverhead`), `src/app/(app)/{feed,settings/feed}/page.tsx`, `src/schemas/{feed,field-errors}.ts`, `src/types/feed.ts`, `src/utils/metrics/{feed-stock,price-trend,feed-headlines,feed-store,linked-amounts-agree,today-tasks}.ts`, `src/utils/format/{bags,feed-name,dates}.ts`, `src/utils/sets/attribution-sets.ts` (moved from expenses), `docs/04-api.md`, `e2e/feed.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** The "Feed left" figure on Set detail isn't added yet. Ingredient purchases have no transport line (the table has no column for it); record transport as its own expense for now.

### 2026-09-26 — Growth chart on Set detail and Today
- **Agent:** Claude Code (Opus 5.5) · **Task:** P2.2
- **Summary:** Deep growth panel on Set detail and on Today (for the Set furthest under its standard): a headline that states the finding and what to do, the chart with ±5% band, today marker, late zone from day 28 and projection to day 35, and figures for the latest average, standard, daily gain and uniformity. The growth story is worked out in one metric (`growthSummary`, `growthHeadline`), tested on Set 4's numbers. Also fixed: panel links on the deep panel were dark on dark; duplicate keys in Today's task list when two vaccine doses share a name.
- **Files:** `src/utils/metrics/{growth-summary,growth-headline}.ts`, `src/components/weights/{growth-panel,growth-figures}.tsx`, `src/components/kotila/charts/growth-legend.tsx`, `src/components/sets/set-detail-screen.tsx`, `src/components/today/{manager-today,task-list}.tsx`, `src/server/services/today.ts`, `src/types/today.ts`, `src/components/kotila/{panel-action,figure}.tsx`, `e2e/weights.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** none.

### 2026-09-26 — Weights and the breed standard
- **Agent:** Claude Code (Opus 5.5) · **Task:** P2.1
- **Summary:** Weigh screen (`/weigh`, `/weigh/[setId]`): type each bird in grams; average, gap to standard, uniformity and bird count update as you type; tap a weight to change it; fewer than 10 birds warns but never blocks; chart against the standard. Samples save through the outbox (new `weightSample.create` type); a same-day sample with the same weights is flagged as a likely repeat on the phone and on the server, never dropped. Settings › Breed standard edits the curve (owners and managers, audited).
- **Files:** `src/app/api/sets/[id]/weights`, `src/app/api/settings/breed-curve`, `src/server/services/{weights,breed-curve}.ts`, `src/schemas/weight.ts`, `src/utils/metrics/{sample-stats,find-repeat}.ts`, `src/hooks/queries/use-weights.ts`, `src/components/weights/*`, `src/components/settings/breed-*.tsx`, `src/components/offline/saved-on-phone.tsx` (moved and made general), `src/components/kotila/tabs.tsx` (tabs scroll instead of widening the page on phones), `e2e/weights.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** removing a flagged repeat sample (Keep both / Remove) comes with the manager review screens; growth chart on Set detail and Today is P2.2.

### 2026-09-26 — Offline v1 and duplicate-free sync
- **Agent:** Claude Code (Opus 5.5) · **Task:** P1.8
- **Summary:** Built `docs/07-offline-sync.md`. Daily logs and new expenses always go through an IndexedDB outbox (online too): ids fixed per form, pending entries changed in place, per-record order, stuck sends reset after 2 minutes, backoff 30s → 30 min, pause on 401, one runner across tabs (Web Locks), triggers on signal back / app to front / after a save / every 60s. `/api/sync` applies each entry in its own transaction with a ledger row (`sync_mutations`): replays return `duplicate`, a reused id with a different payload is refused, a race of two copies makes one row, two people logging one day become one conflict for a manager (settled side by side, audited), a matching expense is flagged. Device heartbeat feeds Today ("Friday's Set 4 log is on Chinedu's phone"). Serwist service worker, manifest and icons, `/~offline`; the query cache kept in IndexedDB; sync status is real, with a sheet (waiting, turned down, clashes, Send now); sign-out warns about unsent entries; nobody else can sign in on a phone holding someone's unsent entries.
- **Files:** `src/lib/offline/*`, `src/server/services/{sync/*,conflicts}.ts`, `src/app/api/{sync,conflicts}/**`, `src/components/offline/*`, `src/app/{sw.ts,manifest.ts,serwist/[path]/route.ts,~offline/page.tsx,providers.tsx,layout.tsx}`, `src/lib/auth/current-user.tsx`, `src/lib/query/persister.ts`, `src/hooks/{use-outbox-items,use-sync-summary}.ts`, `public/icons/*`, `next.config.ts`, `e2e/offline.spec.ts`
- **Packages:** see `docs/11-versions.md` (P1.8 rows); @tanstack/react-query upgraded to 5.104.0
- **Migrations:** none (tables came in P0.6)
- **Follow-ups:** All ten tests from the offline doc exist (server, outbox and worker on fake IndexedDB, and two Playwright flows: log offline → reload → online = one row; reply lost mid-send = one row). Weight samples join the outbox in P2.1. Bugs found on the way: React Query drops per-call `onSuccess` when a form remounts (saves now use `mutateAsync`), and a restored cache counted as fresh (now refetched on open).

### 2026-09-26 — Today
- **Agent:** Claude Code (Opus 5.5) · **Task:** P1.7
- **Summary:** `/api/today` (role-shaped: no money for recorders) and `/today`. Owners and managers: owed band (total, oldest, biggest balances → See balances), the latest missed day per Set with Fill in, Active Sets (age, live, mortality, deaths this week vs last, spend), Needs doing today. Recorders (phone): missed days, big Log today buttons (ticked once logged), each Set's counts with this week vs last, Coming up. Tasks come from a tested rule set: logs not in, vaccines due tomorrow / today / late (from each Set's schedule), weighing day within 3 days, a tag seen 3+ days this week. Notices drop their action under the text on phones.
- **Files:** `src/server/services/today.ts`, `src/app/api/today/**`, `src/components/today/*`, `src/components/daily-log/log-today-links.tsx`, `src/utils/metrics/today-tasks.ts`, `src/types/today.ts`, `src/lib/auth/sign-in-with-password.ts`, `e2e/today.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Fixed a sign-in bug found while checking Today: on a device's first visit NextAuth could hit a CSRF cookie race, report "ok", and bounce the person back to sign-in with no message; sign-in now spots it and retries once. Cash position, the growth chart and the feed panel join Today in P2.2, P2.3 and P2.5.

### 2026-09-26 — Sales, buyers and balances
- **Agent:** Claude Code (Opus 5.5) · **Task:** P1.6
- **Summary:** `/sales`: owed notice ("₦X is owed by N buyers", oldest balance), outstanding balances oldest first with a total line, every sale (bird and manure) by All / Owed / per-Set tabs. New sale sheet: Set (closed-Set warning), date, buyer or add one inline, linked birds × price = total (any two, price may be rounded from the total), paid now, still owed (worked out), method, deposit. Never more birds than are alive. Payments can't exceed the balance; manure sales; sale details with payments and history; late changes to a sale's birds or money need a reason. Buyers list and buyer page (average per bird against the bulk rate in Settings). Rail badge on Sales counts buyers who owe. Same clientId twice records a sale, payment or buyer once.
- **Files:** `src/server/services/{sales/*,buyers,settings}.ts`, `src/app/api/{sales,other-sales,buyers}/**`, `src/components/sales/*`, `src/app/(app)/sales/**`, `src/schemas/sale.ts`, `src/types/sale.ts`, `src/utils/metrics/{sale-amounts,sales-headline}.ts`, `src/constants/payment-methods.ts`, `src/components/layout/app-shell.tsx`, `e2e/sales.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** The owed banner on Today comes with P1.7. Buyer analytics beyond average vs bulk rate: P3.4.

### 2026-09-26 — Expenses
- **Agent:** Claude Code (Opus 5.5) · **Task:** P1.5
- **Summary:** `/expenses` with Set / category / month / Set-costs-or-overhead filters, figures (spent, on Sets, overhead; capital items kept apart), the list (ledger on desktop, rows on phones) and a by-category chart. Add / change sheet (bottom sheet on phones, opened by the + tab or `?add=1&set=`): amount, category, what for, Set or overhead (required: schema, API and database), paid on, capital item (only in capital categories), receipt photo. Same clientId twice adds it once; a matching expense entered separately is saved and flagged "looks like a repeat". Changing an old amount needs a reason; owners remove with a reason (soft delete); all audited. Receipts upload through the server to the private S3 bucket and open through 5-minute signed links. Settings › Expense categories (add, rename, capital-eligible).
- **Files:** `src/server/services/expenses/*`, `src/server/storage/receipts.ts`, `src/app/api/{expenses,expense-categories,uploads/receipt}/**`, `src/components/expenses/*`, `src/components/settings/{categories-screen,category-sheet}.tsx`, `src/app/(app)/{expenses,settings/categories}/page.tsx`, `src/schemas/expense.ts`, `src/types/expense.ts`, `src/utils/metrics/expense-summary.ts`, `src/utils/dates/recent-months.ts`, `e2e/expenses.spec.ts`
- **Packages:** @aws-sdk/client-s3@3.1141.0, @aws-sdk/s3-request-presigner@3.1141.0 (added)
- **Migrations:** none
- **Follow-ups:** Receipt upload is covered by API tests with S3 stubbed; it needs real S3 settings (and an answer on local dev) to try in the browser. Receipts need a connection; offline expenses (P1.8) save without one and the photo is added later.

### 2026-09-26 — Daily log
- **Agent:** Claude Code (Opus 5.5) · **Task:** P1.4
- **Summary:** Phone-first entry at `/log/[setId]/[date]`: deaths stepper first with the live count as it changes (alert colour above yesterday or the daily average), optional cause, feed (bags/kg, type), water, tags ("wet litter logged on the two days before too"), temperature, note. `/log` picks a Set; `/log/[setId]` lists the last 14 days with missed days named ("Set 5 has no log for Friday" → Fill in Friday); `/log/history` for recorders; the Set page shows the last week. Saving upserts by Set and day: the same clientId again returns the same log, someone else's log for that day answers 409 pointing at it (offline sync will record a conflict instead), a stale version answers 409. Changing deaths or feed after the day needs a reason; recorders may only change their own log on the same day. Every change is audited; the edit history sheet shows who, when, old → new and why.
- **Files:** `src/server/services/daily-logs/*`, `src/server/services/{audit-trail,feed-types}.ts`, `src/app/api/{sets/[id]/logs,sets/[id]/missing-days,logs/[id],audit,feed/types}/**`, `src/components/daily-log/*`, `src/components/audit/history-sheet.tsx`, `src/components/sets/set-logs-panel.tsx`, `src/app/(app)/log/**`, `src/schemas/daily-log.ts`, `src/constants/{observation-tags,death-causes}.ts`, `src/utils/metrics/missing-days.ts`, `src/utils/format/audit-value.ts`, `e2e/daily-log.spec.ts`, `playwright.config.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Fixed a bug the tests caught: the edit schema carried defaults (`tags: []`), so editing only deaths wiped the tags. e2e now runs against a production build (no dev compile delays) and waits for hydration before typing. Feed types can't be added until Settings › Feed types (P2.3), so the feed field shows how to add them. Offline saving arrives in P1.8. Restored `src/server/db.ts` after an outside typo (`creaeDb`), with Melvin's OK.

### 2026-09-26 — Sets
- **Agent:** Claude Code (Opus 5.5) · **Task:** P1.3
- **Summary:** Sets list (figures, All / Running / Closed, ledger on desktop, cards on phones), start a Set (sheet; same clientId twice returns the same Set; adds the vaccine schedule from the defaults and the day-olds as a Day-old chicks expense, in one transaction), Set detail (figures with this-week vs last-week mortality, deaths by day, spend by category), stage changes with a closing date (audited). Recorders get counts without money; the server strips money fields. All numbers from `utils/metrics` (new: mortality trend, day of age, Sets overview, category share).
- **Files:** `src/server/services/sets/*`, `src/app/api/sets/**`, `src/components/sets/*`, `src/app/(app)/sets/**`, `src/hooks/queries/use-sets.ts`, `src/schemas/set.ts`, `src/types/sets.ts`, `src/utils/metrics/{mortality-trend,sets-overview,category-share}.ts`, `e2e/sets.spec.ts`, `test/db/farm.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Growth chart (P2.2), feed left (P2.3) and the logs / weights / health / sales / expenses tabs arrive with those features. e2e setup now also creates a manager and a recorder test account in the throwaway e2e database.

### 2026-09-26 — App shell
- **Agent:** Claude Code (Opus 5.5) · **Task:** P1.2
- **Summary:** `(app)` layout with the frame from the designs: side rail on desktop (role-filtered, active section, sync status, person); on phones a green band, glass top bar (sync status, account) and glass tab bar. Recorders always get the phone frame. Owners/managers on a phone: Today, Sets, + (add expense), Sales, More (sheet with every section). Account sheet signs out and forgets the person for offline use. The app remembers who signed in on the device. Page headings go white over the band on phones.
- **Files:** `src/components/layout/{app-shell,account-sheet,more-sheet,phone-band,tab-bar,page-header}.tsx`, `src/app/(app)/layout.tsx`, `src/hooks/use-sync-summary.ts`, `src/constants/nav.ts`, `src/types/nav.ts`, `e2e/shell.spec.ts`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Sync status shows online/offline only until P1.8 reads the outbox. Tab bar items without `href` are buttons.

### 2026-09-26 — Auth: sign-in, invites, proxy, users and roles
- **Agent:** Claude Code (Opus 5.5) · **Task:** P1.1
- **Summary:** `/sign-in` (desktop split, phone band; offline "Open offline as <name>" for the last person on the device), invites with a link to share (copy or WhatsApp; no email service), `/invite/[token]` to set a password (also used as the password reset), `src/proxy.ts` (Next 16's middleware) sending signed-out people to sign-in and roles away from pages they can't use, Settings › Users and roles (list, change role, deactivate/reactivate; never below one active owner; audited). Sign-in is limited to 5 tries per email + IP per 15 minutes (in memory). Submit buttons wait for hydration so an early tap can't reload the page. First Playwright e2e: invite → accept → recorder kept out of Settings.
- **Files:** `src/components/auth/*`, `src/components/settings/*`, `src/app/(auth)/*`, `src/app/(app)/settings/*`, `src/app/api/{invites,users}/**`, `src/proxy.ts`, `src/constants/{route-access,role-abilities,settings-tabs}.ts`, `src/server/services/{invites,users,sign-in}.ts`, `src/server/{rate-limit,tokens}.ts`, `src/schemas/auth.ts`, `e2e/*`, `playwright.config.ts`, `test/api/*`
- **Packages:** react-hook-form@7.89.0, @hookform/resolvers@5.9.1 (added); @playwright/test@1.63.0 (added, dev)
- **Migrations:** `0001_invite_name.sql` (invites get the person's name)
- **Follow-ups:** "Keep me signed in" was left out: sessions last 30 days so the phone works offline. Route tests call the real handlers with a stand-in session and the test transaction (`test/api/*`). Other Settings tabs arrive with their features.

### 2026-09-26 — API plumbing
- **Agent:** Claude Code (Opus 5.5) · **Task:** P0.8
- **Summary:** `route()` wrapper maps errors to `{ error: { code, message, issues? } }` (ApiError, zod → 422, Postgres unique → 409, check/FK → 422, anything else → 500 without details). NextAuth v4 options (Credentials against `users`, Argon2id, JWT with id and role, role/active re-read every 5 minutes so a deactivated person loses access), `requireSession` / `requireRole`, audit helpers (one row per changed field, soft delete logged as delete). Client: query client (offline-first), key factory, `apiFetch` with typed errors, providers.
- **Files:** `src/server/{errors,http,auth,auth-options,audit}.ts`, `src/server/services/sign-in.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/lib/auth/roles.ts`, `src/lib/query/*`, `src/app/providers.tsx`, `src/types/{api,session,next-auth.d}.ts` + tests
- **Packages:** next-auth@4.24.15, @tanstack/react-query@5.103.3 (added); @tanstack/react-query-devtools@5.103.3 (added, dev)
- **Migrations:** none
- **Follow-ups:** Sign-in pages, invites, middleware and rate limiting come in P1.1.

### 2026-09-26 — Metrics module
- **Agent:** Claude Code (Opus 5.5) · **Task:** P0.7
- **Summary:** Pure metric functions in `src/utils/metrics`: live birds, mortality, sample average / CV / uniformity, growth (from P0.5), FCR, live weight, feed stock, daily use, days left, feed cost per kg, Set P&L (one or several Sets) with per-bird figures, sale balance, cash position, capital, ownership, loan interest (gross / WHT / net) and borrowing capacity. Tests reproduce the Set 3 calibration, both loan examples and the Set 4 growth numbers, using the doc's figures as fixtures (no database).
- **Files:** `src/utils/metrics/{birds,weight-sample,feed,set-pnl,money,loans}.ts` + tests (`set3-calibration`, `loans`, `set4-growth`, `everyday`)
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** Two doc figures don't match their own inputs: (1) feed cost per kg live weight "₦1,646 (₦2,066,412 ÷ 1,255 kg)" in `design/brand/20-numbers.md`, but Set 3's 465 birds × 2.46 kg = 1,143.9 kg gives ₦1,806; (2) Set 4 "projected 1.72 kg at day 35" uses a gain rounded to 63 g; the exact gain gives 1.73 kg (still −22%). Code uses the exact formulas. Money per bird rounds to whole naira; rates stay as ratios.

### 2026-09-26 — Database: schema, first migration, db:setup, db tests
- **Agent:** Claude Code (Opus 5.5) · **Task:** P0.6
- **Summary:** Drizzle schema for every table in the data model plus `devices` and `sync_mutations`, first migration, pg client. Melvin asked for a clean, blank database and tests instead of seed data: `pnpm db:setup` adds only the first owner (`FIRST_OWNER_*`) and the spec's fixed lists (10 expense categories, broiler, vaccine schedule, breed curve, settings), idempotently. 23 db tests run against a throwaway `kotila_test` database built from the committed migrations, each in a rolled-back transaction: Set-or-overhead, one log per Set per day, sale and feed amounts, clientId and mutationId duplicates, case-blind emails, setup idempotency. Checked end to end: `db:setup` twice on the dev DB, and `docker compose --profile app up --build` (migrate exits 0, app serves).
- **Files:** `src/db/schema/*`, `src/db/index.ts`, `src/db/migrations/0000_init.sql`, `src/db/setup/*`, `src/server/{db,password}.ts`, `src/utils/dates/*`, `drizzle.config.ts`, `vitest.config.mts` (unit + db projects), `test/db/*`, `test/server-only-stub.ts`, `tsconfig.json` (`@test/*`), `.env.example` (`FIRST_OWNER_*` replaces `SEED_OWNER_*`), `docs/03`, `docs/10`, `docs/11`, `docs/12`, `README.md`
- **Packages:** drizzle-orm@0.45.3, pg@8.23.0, @node-rs/argon2@2.2.1 (added); drizzle-kit@0.31.11, @types/pg@8.23.1, tsx@4.23.15 (added, dev)
- **Migrations:** `0000_init.sql`
- **Follow-ups:** Decisions recorded in `docs/03-data-model.md` › Decisions (expenses hold every naira out; amount-agreement tolerances fixed, the doc's ±1 would refuse real sales; named constraints). The db tests caught drizzle-kit naming column uniques in camelCase; all are named explicitly now. Your `.env` needs `DATABASE_URL`, `NEXTAUTH_*`, `S3_*`, `FIRST_OWNER_*` (see `.env.example`).

### 2026-09-26 — Kotila design components and /dev/components
- **Agent:** Claude Code (Opus 5.5) · **Task:** P0.5
- **Summary:** Ported every reference component to typed React + Tailwind v4 on shadcn/Base UI: fields (Field, TextInput, MoneyInput, Select, Checkbox), LinkedAmounts, Stepper, ChipGroup, Segmented, AttributionField, Button, IconButton, Tooltip, Tag, StatusChip, Delta, Figure, Money, Rows, Panel, LedgerTable, Notice, SyncStatus, Person, RoleBadge, AuditTrail, EmptyState, Tabs, Sheet, Wordmark, SideRail, TopBar, TabBar, GrowthChart, Sparkline, BarList. Dev-only `/dev/components` shows each with Set 3/4/5 data (404 in production; `?sheet=modal|sheet` opens a sheet). Checked by screenshot at 1280px and 390px.
- **Files:** `src/components/kotila/**`, `src/components/layout/{side-rail,top-bar,tab-bar}.tsx`, `src/components/dev/*`, `src/app/dev/components/page.tsx`, `src/svgs/{icon,icon-paths}.ts(x)`, `src/utils/format/*`, `src/utils/parse/parse-number.ts`, `src/utils/linked-amounts/*`, `src/utils/metrics/growth.ts`, `src/utils/charts/smooth-path.ts`, `src/utils/cn.ts`, `src/hooks/use-controlled.ts`, `src/types/*`, `src/constants/{nav,breed-standard}.ts`, `src/app/globals.css` (component tokens), `docs/08-design-system.md`
- **Packages:** none
- **Migrations:** none
- **Follow-ups:** `cn` is now configured for our theme (font sizes and shadows were being dropped next to colours); shadcn `ui/*` files import it from `@/utils/cn`. Prop differences from `index.d.ts` are listed in `docs/08-design-system.md` › Port notes. The growth projection label now flips left sooner so it isn't clipped.

### 2026-09-26 — UI base: shadcn (Base UI), Kotila theme, fonts, logos
- **Agent:** Claude Code (Opus 5.5) · **Task:** P0.4
- **Summary:** `shadcn init` with Base UI (base-nova). `globals.css` is now the Kotila theme from `design/theme.css` plus shadcn's colour utilities; dark theme removed, and `dark:` classes in primitives only apply under a `.dark` class we never set, so phones in dark mode still get the light app. Signika and Plus Jakarta Sans via `next/font`. Logos as React components. Added the shadcn primitives listed in `docs/08-design-system.md`.
- **Files:** `components.json`, `src/app/{globals.css,layout.tsx,page.tsx}`, `src/components/ui/*` (alert, avatar, badge, button, card, checkbox, dialog, drawer, empty, field, input, label, radio-group, select, separator, sheet, sidebar, skeleton, table, tabs, toggle, toggle-group, tooltip), `src/svgs/{kotila-icon,kotila-mark}.tsx`, `src/utils/cn.ts`, `src/hooks/{use-media-query,use-mobile}.ts`
- **Packages:** shadcn@4.21.0, @base-ui/react@1.8.0, cn@0.4.0, class-variance-authority@0.7.1, lucide-react@1.48.0, tw-animate-css@1.4.0 (added, pinned exact)
- **Migrations:** none
- **Follow-ups:** `cn` lives at `src/utils/cn.ts` (components.json points there). shadcn's `use-mobile` was rewritten on `useSyncExternalStore` to pass the React hooks lint rule.

### 2026-09-26 — Env validation
- **Agent:** Claude Code (Opus 5.5) · **Task:** P0.3
- **Summary:** `.env` is checked with zod when the server starts (`src/instrumentation.ts`), not at build time, so Docker builds need no secrets. A bad env stops the server with one list of every problem. The schema is pure (`env-schema.ts`) so seed scripts and tests can use it; `env.ts` is the server-only getter.
- **Files:** `src/lib/env-schema.ts`, `src/lib/env-schema.test.ts`, `src/lib/env.ts`, `src/instrumentation.ts`, `docs/11-versions.md`
- **Packages:** zod@4.6.5 (added), server-only@0.0.1 (added)
- **Migrations:** none
- **Follow-ups:** S3 keys are optional as a pair (none = use the machine's role). Seed-only vars (`SEED_OWNER_*`) get their own schema in P0.6.

### 2026-09-26 — Container versions pinned
- **Agent:** Claude Code (Opus 5.5) · **Task:** P0.2
- **Summary:** Pinned Node 24 (Active LTS; 26 becomes LTS on 28 Oct 2026) and PostgreSQL 18 (19 is still beta). Postgres 18 keeps data under `/var/lib/postgresql/18/docker`, so the volume now mounts `/var/lib/postgresql`. Host DB port is `DB_PORT` (default 5432). Docker build copies `pnpm-workspace.yaml` and turns off the corepack prompt. Checked: `docker compose up -d db` is healthy (18.6); the app image builds and serves on Node 24.21.0.
- **Files:** `Dockerfile`, `docker-compose.yml`, `.env.example`, `AGENTS.md`
- **Packages:** none (images: `node:24-alpine`, `postgres:18-alpine`)
- **Migrations:** none
- **Follow-ups:** the full `--profile app` stack needs `pnpm db:migrate`, which lands in P0.6; check it there. Dev container config unchanged (Node 24 image) and not opened here.

### 2026-09-26 — Harden offline sync against duplicates
- **Agent:** Claude Code (Opus 5.5) · **Task:** docs (shapes P0.6, P1.4, P1.5, P1.8, P2.1)
- **Summary:** Melvin asked for a robust offline sync that avoids duplicates. Rewrote the offline doc as seven layers: fixed ids per form, an outbox that edits pending items in place, one sync runner across tabs, a server ledger (`sync_mutations`) written in the same transaction, unique `clientId`, one daily log per Set per day, and a likely-repeat flag for expenses and weight samples. Added the retry, conflict and user-switch rules and the tests that must exist.
- **Files:** `docs/07-offline-sync.md`, `docs/03-data-model.md` (`version` column, `devices`, `sync_mutations`, `possibleDuplicateOf`, `daily_log_conflicts.mutationId`), `docs/04-api.md`
- **Packages:** none
- **Migrations:** none (the schema lands in P0.6)
- **Follow-ups:** none

### 2026-09-26 — Receipt photos go to S3
- **Agent:** Claude Code (Opus 5.5) · **Task:** docs (affects P0.3, P1.5)
- **Summary:** Melvin decided files are stored in an S3 bucket, not on a disk volume. Bucket is private: the upload route puts the photo in S3 and saves the object key; photos are shown through short-lived signed URLs.
- **Files:** `AGENTS.md`, `docs/03-data-model.md` (`receiptUrl` → `receiptKey`), `docs/04-api.md`, `.env.example` (`UPLOADS_DIR` → `S3_*`), `docker-compose.yml` (dropped `uploads` volume), `.gitignore`, `.dockerignore`
- **Packages:** none (S3 client is added in P1.5)
- **Migrations:** none
- **Follow-ups:** P0.3 validates the `S3_*` vars in `src/lib/env.ts`. P1.5 adds the S3 client. Open: which provider (AWS or S3-compatible), region, and how local dev gets a bucket.

### 2026-09-26 — Scaffold Next.js app
- **Agent:** Claude Code (Opus 5.5) · **Task:** P0.1
- **Summary:** Scaffolded with `create-next-app@16.3.6` (TypeScript strict, App Router, ESLint, Tailwind v4, `src/`, `@/*`). Set `output: 'standalone'`. Added `typecheck` and `test` scripts and a Vitest config. Placeholder home page and Kotila favicon. Added a Tailwind-v4-only styling rule (Melvin's request).
- **Files:** `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`, `vitest.config.mts`, `.gitignore`, `src/app/{layout.tsx,page.tsx,globals.css,icon.svg}`, `public/.gitkeep`, `AGENTS.md`, `docs/11-versions.md`
- **Packages:** next@16.3.6, react@19.3.0, react-dom@19.3.0 (added); tailwindcss@4.3.3, @tailwindcss/postcss@4.3.3, typescript@6.0.3, eslint@9.39.5, eslint-config-next@16.3.6, @types/node@24.19.0, @types/react@19.3.0, @types/react-dom@19.3.0, vitest@5.0.2 (added, dev). Three held below `latest`: typescript (7.0.2 breaks `typescript-eslint`, which needs <6.1), eslint (10.11.0 crashes `eslint-plugin-react` in `eslint-config-next`; 9.x is end-of-life, move to 10 when Next's config supports it), @types/node (matches the Node 24 runtime).
- **Migrations:** none
- **Follow-ups:** `db:generate`, `db:migrate`, `db:seed` scripts land with Drizzle in P0.6. Fonts and theme are still the scaffold defaults until P0.4. `design/` is excluded from lint and tsc (reference only). No commit made — no `main` or remote exists yet.

### 2026-09-26 — Handoff package created
- **Agent:** Claude (Cowork) · **Task:** handoff
- **Summary:** Repo seeded with folder layout and writing rules, product spec, architecture, data model, API, auth and roles, offline sync, design system (tokens, Tailwind v4 theme, reference components, screen designs), build plan, seed data, Docker and devcontainer setup. No application code yet.
- **Files:** `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/*`, `design/*`, `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `.env.example`, `.devcontainer/devcontainer.json`
- **Packages:** none installed. Versions observed on 2026-09-26 are listed in `docs/11-versions.md` for reference only — re-check before installing.
- **Migrations:** none
- **Follow-ups:** start at `docs/10-build-plan.md` task P0.1.
