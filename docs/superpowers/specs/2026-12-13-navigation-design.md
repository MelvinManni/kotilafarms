# Navigation — design spec (revamp project 2 of 5)

Date: 2026-12-13. Built after project 3 (recording flows), because the Quick actions and the Health section depend on the new expense flow and vet visits. Decisions are mine, taken from Melvin's request ("Quick Access: Daily log, Expenses, Health, Sales"; "Feed" and "Medicine & Vet visits" as their own sections; "cleaner sidebar and menu for desktop and moving"; "cleaner tab displays"); he asked for the programme to be built without further gates.

## Decisions

1. **The rail is grouped.** Owners and managers see, top to bottom: *Today*; **Quick access** — Daily log, Expenses, Health, Sales; **Farm** — Sets, Feed, Weights; **Money** — Finance, Reports. Group labels are small secondary-ink captions in the expanded rail and become hairline dividers when the rail is collapsed. Each item appears once. Role filtering is unchanged (recorders never see the rail).
2. **One Quick actions source.** `src/constants/quick-actions.ts` lists the actions, each with id, label, icon, href and roles: Log today → `/log`; Add an expense → `/expenses?add=1`; Medicine or vaccine → `/expenses?add=1&type=medicine`; Vet visit → `/expenses?add=1&type=vet`; New sale → `/sales?new=1`; Weigh birds → `/weigh` (every role: owners, managers and recorders). Recorders get Log today and Weigh birds only.
3. **Phones get a Quick actions button instead of a bare `+`.** The raised ink button in the tab bar opens a bottom sheet listing the Quick actions as 56px rows with icons. Owner/manager tabs: Today, Log (the Daily log section), Quick actions, Sales, More. Recorder tabs: Today, Log, Quick actions, Weigh, History. The tab label is the short "Log" so five labels fit a 360px phone. The More sheet lists the remaining sections in the same groups as the rail, then Settings and the person's profile; nothing already in the tab bar is repeated.
4. **Desktop keeps one primary action in the rail foot**, now labelled "Quick actions": it opens a small ink-on-white menu (popover from the trigger, 150ms) with the same actions. Everything else in the foot stays (sync status, Settings, person).
5. **The phone top bar shows where you are.** Title = the active section's label (Today, Daily log, Sets, …) and, on nested pages, a back chevron to the parent: `/sets/[id]` → `/sets`, `/log/[setId]` → `/log`, `/log/[setId]/[date]` → `/log/[setId]`, `/weigh/[setId]` → `/weigh`, `/sales/buyers/[id]` → `/sales/buyers`, `/sales/buyers` → `/sales`, `/finance/capital/[id]` → `/finance/capital`, `/finance/loans/[id]` → `/finance/loans`, `/profile` → `/today`; Settings tabs show no back chevron (`/settings` only redirects to the first tab). A pure helper `sectionTitle(pathname)` / `backHref(pathname)` in `src/utils/nav/` with tests.
6. **Sections with views use the same tabs.** A `SectionTabs` component (pill `Tabs` + `ViewSwap`, view kept in the URL with `?view=` via `history.replaceState`, so switching views never refetches the page) is used on: **Health** — Schedule, Medicine, Vet visits; **Feed** — Stock, Purchases, Prices; and the existing Reports / Finance / Settings tab strips are restyled to it (route-based, so they keep `router.push`). Sales keeps its All / Owed / per-Set tabs but moves them onto `SectionTabs`. Each view keeps its own loading, empty and error states.
7. **Sales opens New sale from the URL** (`/sales?new=1`) the way Expenses opens its flow, so Quick actions can deep-link it.
8. **Nothing moves in access control.** `route-access.ts` is unchanged; Quick actions and groups are filtered by the same roles.

## Out of scope
- Reports content (project 4). The native app (project 5), which copies the Quick actions list.
- Badges beyond the Sales owed count.

## Checks
- `nav.test.ts` covers groups and `activeNavId`; new tests for `backHref`, `sectionTitle`, `quickActionsFor(role)`.
- e2e `shell.spec.ts`: rail has "Finance"; "Today" is current; phone: Quick actions button opens the sheet with "Add an expense"; More → "Expenses" (now under Quick access group in the rail, but still listed in More? no — see decision 3: Expenses is not in the tab bar, so it IS in More) → Settings → profile → sign out. `a11y.spec.ts` sweeps `/health?view=vet-visits`, `/feed?view=purchases` too. Screenshots add `/health`, `/feed`.
- `pnpm design:audit` 0 errors in `src/components/layout`.
- Docs: `docs/09-screens.md` navigation table; `AGENTS.md` change-log entry.
