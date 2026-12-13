# Recording Flows Implementation Plan (revamp project 3)

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax. Spec: `docs/superpowers/specs/2026-12-13-recording-flows-design.md` (read it first). Code maps for orientation: `.superpowers/sdd/maps/recording-flows-map.md`, `.superpowers/sdd/maps/api-auth-map.md`.

**Goal:** Adding an expense becomes Feed / Health / Others; Feed and Health keep their own forms and sections; vet visits become a record; only important fields are required; feed, medicine and vet entries work offline.

**Architecture:** One `AddExpenseFlow` (StepFlow) composed from reusable `*Fields` components; sectioned categories hidden on the client and refused on the server; a new `vet_visits` table and service; four new outbox mutation types dispatched to the existing idempotent services.

**Tech stack:** Next.js 16, Drizzle + drizzle-kit migrations, zod/mini, react-hook-form (expenses) / useState forms (feed, health, sales), shadcn on Base UI, Tailwind v4, Vitest, Playwright.

This plan is lean on purpose: each task states files, exact requirements, copy and tests, not full code. Implementers are capable models who read the spec and the maps.

## Global constraints

- AGENTS.md rules: one component per file, files under 250 lines (aim 150), one-line plain-English comments, `cn` from `@/utils/cn`, zod/mini only (`import * as z from "zod/mini"`), money integer naira, every write audited in the same transaction, server checks role → schema → service.
- Design rules from project 1 (`DESIGN.md`, `docs/08-design-system.md`): tokens only, no raw colours, no `style` props except CSS variables, weights 400/500/700, 56px targets on entry screens (`min-h-14`) and 44px elsewhere, `hover-fine:` for hover fills, no per-component `transition-*` lists, `pnpm design:audit` 0 errors on touched shared folders.
- Copy: sentence case, plain words, the farm's words (Set, day-olds, bags, buyer). Required fields show `*`; optional ones show the "Optional" chip via `FieldLabel optional`.
- Idempotency: every create takes `clientId`; the same `clientId` twice returns the first row.
- Each task ends with `pnpm lint && pnpm typecheck && pnpm vitest run --project unit` passing. Db tests (`pnpm test`) need Docker; write them, run them if `docker compose ps` shows the db, otherwise say so in the report. Commit on `main` (project rule), never push.
- Commit message trailer: `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`.

---

### Task 1: Database — category names, the `vet` category, `vet_visits`, nullable Set fields

**Files:**
- Modify: `src/db/setup/reference-data.ts` (names per spec decision 4; add `{ key: "vet", name: "Vet visits", isCapitalEligible: false }`)
- Create: `src/db/schema/vet-visits.ts`; export from `src/db/schema/index.ts`
- Modify: `src/db/schema/sets.ts` (`dayOldSupplier`, `dayOldUnitCost` nullable)
- Create: `src/db/migrations/0006_sectioned_categories_vet_visits.sql` via `pnpm db:generate` (needs a local `DATABASE_URL`; use `DATABASE_URL=postgres://kotila:kotila@localhost:5434/kotila_test pnpm db:generate` if Docker is up, otherwise write the SQL by hand in drizzle-kit's style and update `src/db/migrations/meta/_journal.json` + snapshot the same way earlier migrations did — check `0005` as the model) and append data statements:
  - `update expense_categories set name = '<new>' where key = '<key>' and name = '<old default>'` for each renamed key (old defaults are in the current `reference-data.ts`)
  - `insert into expense_categories (…) values (…) on conflict (key) do nothing` for `vet` — needs `client_id` and `created_by`: copy how `insert-reference-data.ts` builds those (owner id). If a pure SQL insert cannot know the owner, skip the SQL insert and rely on `insertReferenceData` running at start (`DB_SETUP_ON_START`) plus a one-line note in the change log; the server's `categoryIdByKey` error already says to run `pnpm db:setup`.
- Create: `src/constants/expense-categories.ts` — `SECTIONED_CATEGORY_KEYS = ["feed", "drugs", "vet"] as const`, `SECTION_OF_KEY: Record<SectionedKey, "feed" | "health">`, `SECTIONED_COPY = { feed: "Record feed under Feed.", health: "Record medicine and vet visits under Health." }`, `isSectionedKey(key)`.
- Modify: `src/constants/activity-kinds.ts` (add `vet_visits` to the health kind; `TABLE_NOUN.vet_visits = "a vet visit"`).

**Requirements:**
- `vet_visits`: `...commonColumns("vet_visits")`, `setId uuid references sets`, `overhead boolean notNull default false`, `date farmDay notNull`, `vetName text notNull`, `reason text`, `findings text`, `cost money`, `expenseId uuid unique("vet_visits_expense_id_unique") references expenses`; indexes `vet_visits_date`, `vet_visits_set`; check `vet_visits_set_or_overhead` `(set_id is not null) <> overhead`; check `vet_visits_cost_positive` `cost is null or cost >= 0`.
- `pnpm db:generate` after the hand edits must report no further changes (snapshot in sync).

**Tests:** extend `src/db/setup/*.db.test.ts` (or the existing setup idempotency test) to assert `vet` exists after setup and names match the spec; `src/db/schema/vet-visits.db.test.ts` asserts the set-or-overhead check refuses a row with both.

- [ ] Schema + reference data + constants
- [ ] Migration generated/written and journal in sync
- [ ] Tests written (run if Docker up)
- [ ] Commit `feat: vet visits table, sectioned categories and the new category names`

---

### Task 2: Schemas — only important fields required

**Files:**
- Modify: `src/schemas/expense.ts` (description optional nullable `text(200)`), `src/schemas/feed.ts` (supplier optional nullable `text(120)`; `kgPerBag` optional), `src/schemas/health.ts` (reason optional nullable `text(300)`), `src/schemas/sale.ts` (`paidAtSale` optional default 0; `method` optional default `"cash"`), `src/schemas/set.ts` (`pen` optional nullable; `dayOldSupplier` optional nullable `text(120)`; `dayOldUnitCost` optional nullable whole ≥ 0).
- Create: `src/schemas/vet-visit.ts` — `vetVisitCreateSchema { clientId uuid, setId optional nullable uuid, overhead optional boolean default false, date farmDateSchema, vetName text(80,{length:2,message:"Who was the vet?"}), reason optional nullable text(300), findings optional nullable text(1000), cost optional nullable whole("Whole naira only.") gte 0, enteredOfflineAt optional iso datetime }` with refine set-xor-overhead → message "Choose the Set they came for, or the whole farm." on path `setId`; `vetVisitRemoveSchema { reason: text(300,{length:3,message:"Say why it's being removed."}) }`; export types `VetVisitCreate`, `VetVisitCreateInput`.
- Modify client form schemas to match: `src/components/expenses/expense-form-schema.ts`, `src/components/daily-log/log-form-schema.ts` only if needed (no change expected).
- Server defaults: `src/server/services/expenses/insert.ts` and `create-shared.ts` save `description = category.name` when blank (pass the category through from `create.ts`); `src/server/services/expenses/update.ts` same when description becomes blank; `src/server/services/feed/purchases.ts` uses the feed type's `kgPerBag` when the input has none and builds the description without the supplier when it is blank (`"{bags} bags {feed}"`); `src/server/services/health/records.ts` accepts no reason; `src/server/services/sets/start.ts` skips the day-old expense when `dayOldUnitCost` is null or 0 and stores null supplier/pen; sales service treats missing `paidAtSale` as 0 and missing `method` as `"cash"` (the schema defaults already do this — confirm).

**Tests:** `src/schemas/trimmed-required.test.ts` (unit): each schema accepts the minimal payload from the spec table and still rejects the truly required ones with the exact copy. Adjust existing db tests that asserted the old errors ("Who sold it?", "Say why it was given.", "Who supplied the day-olds?") — remove or invert them.

- [ ] Schemas + server defaults
- [ ] Unit tests
- [ ] Commit `feat: only important fields are required`

---

### Task 3: Server — sectioned-category guard, vet visits API, four new sync types

**Files:**
- Modify: `src/server/services/expenses/create.ts` (`CreateMeta` gains `manual?: boolean`; when `manual` and `isSectionedKey(category.key)` → `unprocessable(SECTIONED_COPY[SECTION_OF_KEY[key]])`), `update.ts` (same guard when the category changes to a sectioned key), `src/app/api/expenses/route.ts` POST passes `{ manual: true }`, `src/server/services/sync/apply.ts` passes `{ manual: true, deviceId }` for `expense.create`.
- Modify: `src/server/services/expenses/categories.ts` — refuse retiring a sectioned category (422 "This category is recorded under its own section and can't be retired.").
- Create: `src/server/services/health/vet-visits.ts` — `createVetVisit(db, input, actor, today, meta?)` (idempotent by clientId; date must be ≤ today and, with a Set, ≥ set.startDate using the same copy as treatments; cost > 0 → `createExpense`-style insert via `insertExpense` with `categoryIdByKey(tx,"vet")`, description `Vet visit · {vetName}`, same Set/overhead, `clientId = deriveUuid(input.clientId, "expense")`; `recordCreate`), `listVetVisits(db, setId?)` → `VetVisitRow[]` (id, setId, setNumber, overhead, date, vetName, reason, findings, cost, by: { id, name }, createdAt), `removeVetVisit(db, id, reason, actor)` (owner; soft-delete visit + linked expense; `recordChange` with reason).
- Create: `src/app/api/health/vet-visits/route.ts` (GET list O/M with optional `?setId=`; POST O/M), `src/app/api/health/vet-visits/[id]/route.ts` (DELETE owner, body `vetVisitRemoveSchema`). Add rows to `docs/04-api.md`.
- Modify: `src/types/health.ts` (add `VetVisitRow`), `src/schemas/sync.ts` (`MUTATION_TYPES` + `feedPurchase.create`, `ingredientPurchase.create`, `healthRecord.create`, `vetVisit.create`), `src/server/services/sync/apply.ts` (dispatch each to `createFeedPurchase`, `createIngredientPurchase`, `createHealthRecord`, `createVetVisit` with `requireRole(user, OWNER_MANAGER)`; return applied/duplicate + id/version), `src/lib/offline/describe-item.ts` (labels: "Feed purchase · {date}", "Ingredients · {date}", "Medicine · {item}", "Vet visit · {date}").
- Modify: `src/utils/activity/describe-activity.ts` only if a vet visit's fields need friendly names (`vetName` → "vet's name", `findings` → "what they found").

**Tests (db):** `src/app/api/health/vet-visits.db.test.ts` — create with cost writes a `vet` expense on the same Set; same clientId twice → one row, 200 not 201; both Set and overhead → 422 with the copy; recorder → 403; remove needs a reason, soft-deletes visit and expense, writes audit rows; manager cannot remove (403). `src/app/api/expenses/expenses.db.test.ts` — manual create with the `feed` category → 422 "Record feed under Feed."; `drugs`/`vet` → "Record medicine and vet visits under Health."; feed purchase still writes its Feed expense. `src/app/api/sync/sync.db.test.ts` — one mutation of each new type applies; a replay returns `duplicate`.

- [ ] Guard + categories rule
- [ ] Vet visits service + routes + types
- [ ] Sync types + apply + describe-item
- [ ] Tests (run if Docker up)
- [ ] Commit `feat: vet visits API, sectioned-category guard and offline feed, medicine and vet entries`

---

### Task 4: Kotila primitives — `MoreDetails` and `ChoiceTiles`

**Files:**
- Create: `src/components/kotila/fields/more-details.tsx` — `MoreDetails({ label = "More details", summary?, defaultOpen = false, children })` on `@base-ui/react/collapsible`: a quiet pill trigger (44px, chevron rotates via `data-panel-open`), panel content `animate-in fade-in duration-200` (no height animation), `aria-controls` wired by Base UI.
- Create: `src/components/kotila/fields/choice-tiles.tsx` — `ChoiceTiles<V extends string>({ options: { value: V; label: string; hint?: string; icon?: IconName }[]; value?: V; onChange(v: V); columns?: 1 | 3; ariaLabel })` on `@base-ui/react/radio-group`: tiles `min-h-16 rounded-2xl border border-border bg-background p-4 text-left hover-fine:bg-surface-hover data-checked:bg-foreground data-checked:text-background data-checked:hover-fine:bg-foreground`, icon 24px, label `text-title-5`, hint `text-caption` (secondary ink; on checked `text-background/70`), focus ring like the Button. Phone: one column; `sm:` three columns when `columns = 3`.
- Modify: `src/components/dev/*` component gallery: add both with sample data (the gallery is dev-only).
- Register nothing new in `cn` unless a new token is used (prefer none).

**Tests:** `src/components/kotila/fields/choice-tiles.test.tsx` (unit, jsdom if the repo has it; otherwise a render-less test of the option mapping) and a `more-details` test that the trigger has `aria-expanded`. Check `vitest.config.mts` for the unit project's environment before writing DOM tests; if there is no DOM environment, test pure helpers only and say so.

- [ ] Both components + gallery
- [ ] `pnpm design:audit src/components/kotila` 0 errors
- [ ] Commit `feat: MoreDetails disclosure and ChoiceTiles`

---

### Task 5: Forms — extract `*Fields`, trim what shows, save feed and medicine through the outbox

**Files:**
- Expenses: `src/components/expenses/expense-fields.tsx` — categories filtered with `isSectionedKey` (needs `key` on the category payload: confirm `GET /api/expense-categories` returns `key`; if not, add it), description labelled "What for" with `optional`, receipt picker + capital item moved under `MoreDetails`, date defaults to today. `expense-sheet.tsx` keeps the edit path; the add path moves to Task 7.
- Feed: create `src/components/feed/feed-purchase-fields.tsx` and `ingredient-fields.tsx` (controlled: `value`, `onChange`, `errors`), extracted from the two sheets; supplier, weight per bag and transport under `MoreDetails` with Optional chips; the sheets become thin wrappers for now (Task 7 removes them).
- Health: create `src/components/health/treatment-fields.tsx` from `treatment-sheet.tsx`; "Why" optional under `MoreDetails` with dose and cost staying visible (cost is money).
- Sales: `new-sale-sheet.tsx` — "Paid now" optional (blank = 0), deposit + note under `MoreDetails`, method stays a Segmented defaulting to cash.
- Sets: `start-set-sheet.tsx` — pen, supplier, price per day-old under `MoreDetails` as optional; copy for the helper: "Add the price to record the day-olds as an expense."
- Hooks: `src/hooks/queries/use-feed.ts` `useAddFeedPurchase`/`useAddIngredientPurchase` and `src/hooks/queries/use-health.ts` `useAddHealthRecord` go through `submitViaOutbox` (mirror `useAddExpense`), returning the same `{ state }`; the field wrappers show the existing `SavedOnPhone` notice when `state === "on-phone"` and the error + `removeItem` path when `rejected` (copy `expense-sheet.tsx`'s handling).
- Query invalidation after save unchanged (feed purchases, stock, prices, expenses, finance).

**Tests:** unit tests for any pure helper you extract (for example the feed description builder). Update e2e specs that filled now-optional fields only if a label changed; labels should not change.

- [ ] Fields components extracted, forms trimmed
- [ ] Outbox hooks for feed and health
- [ ] `pnpm design:audit src/components/{expenses,feed,health,sales,sets}` → 0 errors (fix old aliases you touch)
- [ ] Commit `feat: shorter forms with optional details, feed and medicine save offline`

---

### Task 6: Vet visits UI on Health

**Files:**
- Create: `src/components/health/vet-visit-fields.tsx` (Set or farm via `AttributionField` single, date, vet's name, then `MoreDetails`: why they came, what they found or advised, cost), `src/components/health/vet-visits-panel.tsx` (Panel "Vet visits", `LedgerTable` on laptops / rows on phones: date, vet, Set or Farm, cost, by; row opens a small detail sheet with reason/findings and, for owners, "Remove" → `remove-vet-visit-sheet.tsx` asking for a reason), hooks in `src/hooks/queries/use-health.ts`: `useVetVisits(setId?)` key `qk.health.vetVisits(setId)`, `useAddVetVisit()` via `submitViaOutbox({ type: "vetVisit.create" })`, `useRemoveVetVisit()`.
- Modify: `src/lib/query/query-keys.ts` (`health.vetVisits`), `src/components/health/health-screen.tsx` (panel under treatments; header action "Record a vet visit" opens the flow at the vet step — wire the real flow in Task 7, for now a prop callback), empty state copy: "No vet visits yet. Record one when the vet comes." with the action.
- Set detail: nothing (vet visits show via Health; the Set's spend already includes the expense).

**Tests:** unit test for any row-shaping helper (e.g. `vetVisitRows`). e2e in Task 8.

- [ ] Fields, panel, remove sheet, hooks
- [ ] Audit 0 errors on `src/components/health`
- [ ] Commit `feat: vet visits on the Health page`

---

### Task 7: `AddExpenseFlow` — the Feed / Health / Others picker and every entry point

**Files:**
- Create: `src/components/expenses/add-expense-flow.tsx` — `AddExpenseFlow({ open, onClose, start?: "picker" | "feed" | "ingredients" | "medicine" | "vet" | "others", presetSet?: string })` on `StepFlow` + `useStepFlow(["pick", "form"])`; step titles per spec decision 1; `onBack` only when the flow started at the picker; footer holds the one primary "Save" pill plus the sub-choice Segmented where a step has one ("Feed bags | Ingredients", "Medicine or vaccine | Vet visit") rendered at the top of the form step.
- Create: `src/components/expenses/expense-type-step.tsx` (the `ChoiceTiles` with Feed / Health / Others, hints from spec decision 1) and `src/components/expenses/other-expense-form.tsx` (react-hook-form wrapper around `ExpenseFields` + `useAddExpense`, the add half of today's `expense-sheet.tsx`).
- Modify: `src/components/expenses/expenses-screen.tsx` — `?add=1` opens the flow; `?type=feed|health|others` picks `start`; `?set=` presets; closing replaces the URL to `/expenses`. `expense-sheet.tsx` becomes edit-only (rename to `edit-expense-sheet.tsx` if it clarifies; update imports).
- Modify: `src/components/feed/feed-screen.tsx` ("Record a purchase" → flow `start="feed"`; ingredients action → `start="ingredients"`), `src/components/health/health-screen.tsx` ("Record a treatment" → `start="medicine"`, "Record a vet visit" → `start="vet"`), `src/components/today/manager-today.tsx` (Add expense → `/expenses?add=1`, unchanged href), rail/tab bar hrefs unchanged (`/expenses?add=1`).
- Delete: `feed-purchase-sheet.tsx`, `ingredient-sheet.tsx`, `treatment-sheet.tsx` once nothing imports them.
- Motion: step change uses `StepPanel` (already animated); focus moves to the first field; Escape closes; state resets on open.

**Tests:** unit test for the `startStep(start)` helper (maps `start` to step + sub-choice). Screens are covered by e2e in Task 8.

- [ ] Flow + steps + entry points
- [ ] Old sheets removed
- [ ] Audit 0 errors on `src/components/{expenses,feed,health}`
- [ ] Commit `feat: adding an expense starts with Feed, Health or Others`

---

### Task 8: e2e, docs, cache buster, change log

**Files:**
- Modify: `e2e/expenses.spec.ts` (every add now clicks "Others" first; phone `+` test too), `e2e/feed.spec.ts` and `e2e/health.spec.ts` (open the flow from the page buttons; a treatment saves with no "Why"), add `e2e/vet-visits.spec.ts` (owner records a visit with a cost from Health → row appears → the Expenses list shows a "Vet visits" row → remove with a reason), `e2e/screenshots.spec.ts` PAGES add `/health` and `/feed`.
- Modify: `src/lib/query/persister.ts` `CACHE_BUSTER = "2026-12-13"`.
- Docs: `docs/01-product-spec.md` §4.6 (new category names, vet visits, the required-field rule), `docs/03-data-model.md` (`vet_visits`, nullable Set fields, category list), `docs/04-api.md` (vet visit routes, sectioned guard), `docs/07-offline-sync.md` (four new types), `docs/09-screens.md` (ExpenseQuickAdd → picker; Health gains vet visits).
- `AGENTS.md`: one change-log entry at the top for project 3 (summary, files, packages none, migration `0006_sectioned_categories_vet_visits.sql`, follow-ups).

**Checks:** `pnpm lint && pnpm typecheck && pnpm vitest run --project unit`; if Docker is up also `pnpm test`, `pnpm test:e2e`, `SCREENSHOTS=1 pnpm test:e2e e2e/screenshots.spec.ts` and look at `test-results/screens/*`.

- [ ] e2e updated and added
- [ ] Docs + change log + cache buster
- [ ] Commit `docs: recording flows — specs, API, offline types and change log`
