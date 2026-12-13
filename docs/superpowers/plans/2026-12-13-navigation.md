# Navigation Implementation Plan (revamp project 2)

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Spec: `docs/superpowers/specs/2026-12-13-navigation-design.md`. Code map: `.superpowers/sdd/maps/navigation-map.md`. Built after project 3 (`docs/superpowers/plans/2026-12-13-recording-flows.md`), whose `AddExpenseFlow` (`/expenses?add=1&type=…`) and vet visits this plan links to.

**Goal:** Grouped rail with Quick access, a Quick actions button on phones and desktop, a phone top bar that names the section and goes back, and one tab component for every section with views.

**Architecture:** Nav data lives in constants (`RAIL_GROUPS`, `QUICK_ACTIONS`, tabs); layout components render them; a pure `src/utils/nav/` helper derives the title and back link from the pathname; `SectionTabs` wraps `Tabs` + `ViewSwap` with the view in the URL.

## Global constraints
Same as the recording-flows plan (AGENTS.md rules, design tokens only, 44px targets / 56px entry rows, `hover-fine:`, no per-component transitions, audit at 0 in shared folders, plain copy, commit on `main`, never push, trailer `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`). Each task ends with `pnpm lint && pnpm typecheck && pnpm vitest run --project unit`.

---

### Task 1: Nav data — groups, Quick actions, tabs, title and back helpers
**Files:** `src/types/nav.ts` (add `NavGroup = { id: string; label?: string; items: NavItem[] }`, `QuickAction = { id; label; icon: IconName; href: string; roles?: Role[] }`), `src/constants/nav.ts` (`RAIL_GROUPS: NavGroup[]` per spec decision 1; keep `RAIL_NAV` as `RAIL_GROUPS.flatMap(g => g.items)` so existing callers work; `MANAGER_TABS` → Today `/today`, Daily log `/log`, `{ id: "quick", label: "Quick actions", icon: "plus", primary: true }` (no href), Sales `/sales`, More; `RECORDER_TABS` → Today, Daily log, quick, Weigh `/weigh`, History `/log/history`; `activeNavId` unchanged in behaviour), create `src/constants/quick-actions.ts` (`QUICK_ACTIONS` per spec decision 2 + `quickActionsFor(role)`), create `src/utils/nav/section-title.ts` (`sectionTitle(pathname): string` from `RAIL_GROUPS` labels plus Settings/Profile) and `src/utils/nav/back-href.ts` (`backHref(pathname): string | undefined` per spec decision 5, longest-prefix rules; dynamic segments matched as any non-slash run).
**Tests:** `nav.test.ts` (groups contain each id once; recorder tabs; manager tabs have `quick` with no href), `quick-actions.test.ts` (recorder gets Log today + Weigh birds only), `section-title.test.ts`, `back-href.test.ts` (every example in spec decision 5, plus `/today` → undefined).
- [ ] Commit `feat: grouped nav data, quick actions and back links`

### Task 2: Rail groups and the Quick actions menu
**Files:** `src/components/layout/side-rail.tsx` (render `RAIL_GROUPS`: label `text-caption text-fg-secondary px-3 pt-4 pb-1` when expanded; `<hr class="mx-3 my-2 border-border">` when collapsed; first group without label; keep `items` prop for backward compatibility but prefer `groups`), create `src/components/layout/rail-group.tsx`, create `src/components/layout/quick-actions-menu.tsx` (Base UI `Menu` or the existing `ui/popover.tsx`; trigger = the foot `Button variant="inverse"` "Quick actions" with a plus icon, collapsed rail → icon-only with tooltip; items 44px rows with icon + label, `hover-fine:bg-surface-hover`, links via `next/link`; closes on select and Escape; returns focus to the trigger), `src/components/layout/app-shell.tsx` (pass `groups`, replace the hardcoded `action` with the menu; `onPress("quick")` opens the phone sheet from Task 3).
**Tests:** none beyond lint/typecheck; design audit 0 on `src/components/layout`.
- [ ] Commit `feat: the rail is grouped and ends in a Quick actions menu`

### Task 3: Phone — Quick actions sheet, grouped More sheet, top bar title and back
**Files:** create `src/components/layout/quick-actions-sheet.tsx` (bottom `Sheet` "Quick actions", rows `min-h-14` with icon, label and chevron; role-filtered), `src/components/layout/more-sheet.tsx` (grouped like the rail minus tab-bar items; Settings and "Your profile" rows at the foot), `src/components/layout/tab-bar.tsx` (primary item without href calls `onPress(id)`; label "Quick actions" for screen readers), `src/components/layout/app-shell.tsx` (sheet state `"quick" | "more" | "sync" | null`; `TopBar` gets `title={sectionTitle(pathname)}` and `back={backHref(pathname) ? { href, label: "Back" } : undefined}`), `src/components/layout/top-bar.tsx` (title in `text-title-5`, back `IconButton` 44px with `aria-label="Back to <parent section>"`).
**Tests:** none beyond lint/typecheck; audit 0.
- [ ] Commit `feat: quick actions sheet, grouped More, and a top bar that names the page`

### Task 4: `SectionTabs` and the sections that use it
**Files:** create `src/components/kotila/section-tabs.tsx` (`SectionTabs({ items: { value, label, count? }[], value, onChange, ariaLabel })` = `Tabs` restyled per project 1 + nothing else) and `src/hooks/use-url-view.ts` (`useUrlView(views, fallback)` → `[view, setView]` using `useSearchParams` + `router.replace` on `?view=`), modify `src/components/health/health-screen.tsx` (views `schedule` | `medicine` | `vet-visits`, each wrapped in `ViewSwap`; header action changes with the view: "Change schedule" / "Record a treatment" / "Record a vet visit"), `src/components/feed/feed-screen.tsx` (views `stock` | `purchases` | `prices`), `src/components/sales/sales-screen.tsx` (existing All / Owed / per-Set onto `SectionTabs`; `?new=1` opens `NewSaleSheet`, closing replaces the URL to `/sales`), `src/components/reports/report-tabs.tsx`, `src/components/finance/finance-tabs.tsx`, `src/components/settings/settings-tabs.tsx` (render through `SectionTabs`, keep route push).
**Tests:** `use-url-view.test.ts` for the pure part (parsing an unknown `?view=` falls back). Audit 0 on `src/components/{kotila,health,feed,sales,reports,finance,settings}` for the files touched.
- [ ] Commit `feat: one tab strip for sections with views; Health and Feed get views`

### Task 5: e2e, docs, change log
**Files:** `e2e/shell.spec.ts` (per spec Checks), `e2e/a11y.spec.ts` (+ `/health?view=vet-visits`, `/feed?view=purchases`), `e2e/screenshots.spec.ts` (+ `/health`, `/feed`), `e2e/expenses.spec.ts` phone test (tap "Quick actions" → "Add an expense" → Others → save), `docs/09-screens.md` (navigation section), `AGENTS.md` change-log entry at the top.
**Checks:** lint, typecheck, unit; with Docker: `pnpm test`, `pnpm test:e2e`, screenshots viewed.
- [ ] Commit `docs: navigation — screens doc, e2e and change log`
