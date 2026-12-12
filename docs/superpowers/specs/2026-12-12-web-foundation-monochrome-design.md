# Web foundation: monochrome design system — design

Agreed with Melvin on 12 Dec 2026. This is project 1 of a five-project revamp of the Kotila Farms app. It changes how the web app looks, never what it does. It follows the `monochrome-ui-system` skill in **Refine** mode; its style guide is the source for every value below.

## 0. The whole revamp, and decisions already taken

Five projects, each with its own spec, plan and build, in this order:

1. **Web foundation** (this spec): tokens, fonts, shared components, shells, motion.
2. **Navigation**: Quick Access (Daily log, Expenses, Health, Sales), Feed and Health as their own sections, grouped rail and menu, cleaner tabs.
3. **Recording flows**: the Expense type picker (Feed, Health, Others), the new category list, vet visits, and trimming required fields on every form.
4. **Reports**: charts and tables, better Set comparisons, more overview data.
5. **Native mobile app**: a separate Expo app for phones that covers only the frequent sections, with a floating Quick Actions button.

Decisions taken on 12 Dec 2026 that later specs inherit:

- The **web app stays responsive** (works on phones), but the native app is the real phone experience. The web's phone layout is kept simple.
- **Monochrome with green as the accent.** Primary buttons, active nav and titles are near-black. Green is for the logo, links, selected chips and the "growing" status. Red and amber carry deaths, overdue and owed.
- **"Others" expense categories keep all eight:** Birds, Transportation, Brooding, Litter, Labour, Equipment, Defeathering and gutting, Misc. Feed and medicine leave this list because they get their own sections (project 3).
- **Vet visits are their own record type** in Health, next to vaccines and medicine (project 3).
- **Soft transitions everywhere**, including modal step switches (this spec, §6).

## 1. Values, recorded in `DESIGN.md`

A short `DESIGN.md` at the repo root records these so later sessions make the same choices.

| Placeholder | Value | Why |
| --- | --- | --- |
| Product name | Kotila Farms | |
| Mode | Refine | Existing Tailwind v4 + shadcn (Base UI) codebase |
| UI font (scan) | Plus Jakarta Sans, weights 400, 500, 700 | Already the body font; neutral sans |
| Reading font | IBM Plex Mono, weights 400, 500 | Helper text, notices, meta lines, prose |
| Display font | Instrument Serif, weight 400 | Page titles and empty-state titles only, 24px and up. Never in Console |
| Ink | `#1f1f1f` | Guide default |
| Accent hue | the Kotila green `#478918` (OKLCH hue about 130) | Brand colour becomes the accent; the ink stays neutral |
| Base radius | 8px | Guide default |
| Item | Set / Sets | The main thing users manage |
| Dark mode | none | Light only, as today (phones in dark mode still get the light app) |

Signika is dropped. All three fonts load through `next/font/google` as `--font-sans`, `--font-reading` and `--font-display`.

## 2. Screen types

Every screen gets exactly one surface mode. This pass restyles; it does not move content.

| Mode | Screens |
| --- | --- |
| **Workspace** (grey rail, white canvas, pill nav, serif page titles, flat cards) | Today, Set detail, Daily log pages, Weigh pages, Feed, Health, Buyer page, Finance overview, Shareholder page, Loan page, Reports pages, Profile, Settings pages |
| **Console** (flat and compact; type only through roles; status as a grey chip with a coloured dot) | The ledger tables inside Sets, Expenses, Sales, Buyers, Finance capital and loans, Settings lists, Report tables, Activity |
| **Showcase** (centred frosted card on a soft ground, large pill button) | Sign-in, Invite / set password, Offline page |

A page can hold a Console table inside a Workspace page (the table is the Console part). Print pages under `(print)` keep their white A4 layout and only pick up the new tokens.

## 3. Tokens

All in `src/app/globals.css`. No second token file.

- **Add the starter token set** from the skill (`assets/globals.starter.css`): core pairs, text ramp, surfaces, edges, status families (success, warning, info, danger), special-purpose colours, the greyscale chart ramp, radii, shadows, blur, motion easings, the `hover-fine` variant, and the `shake`, `breathe` and `sharpen-in` keyframes.
- **Old names become aliases** so nothing breaks on day one. Examples: `--color-line` → `border`, `--color-line-soft` → `border-soft`, `--color-ink` → `foreground`, `--color-ink-muted` → `fg-secondary`, `--color-ground` → `surface-page`, `--color-surface-sunken` → `surface-subtle`, `--color-alert*` → the danger family, `--color-warning*` → the warning family, `--color-owed` → `warning-fg`. The green ramp stays as it is; it is only for status meaning and the wordmark until the screens pass removes the rest.
- **shadcn mapping:** `primary` is ink, `ring` is ink, `destructive` is `danger`, `accent` is the soft green tint, `chart-1…5` is the greyscale ramp.
- **Type scale** becomes the guide's steps: `page-title` 24/40, `title-5` 24/32, `title-6` 20/24, `label` 14/16, `body` 16/20, `body-dense` 14/18, `caption` 12/14, `small` 11/12, plus `title-4` 32/40 for big figures. The old `text-caption/body/title/figure…` names stay as aliases to the nearest step. Weights 400, 500, 700 only; every `font-semibold` becomes `font-medium` or `font-bold`.
- **Type roles:** copy `assets/type-roles.ts` to `src/lib/type-roles.ts`. New code uses `TYPE.pageTitle`, `TYPE.heading`, `TYPE.label`, `TYPE.prose`, `TYPE.caption`, `TYPE.stat` rather than sizes.
- **Class merger:** register every new `text-*`, `leading-*`, `tracking-*`, `shadow-*` and radius token in `src/utils/cn.ts`.
- **Motion tokens:** `ease-out-strong`, `ease-in-out-strong`, `ease-drawer`, `ease-ambient-*`; durations are written per use (150, 200, 240, 250, 300ms).
- **Rules from here on:** every colour, radius, shadow, size and duration comes from a token. No raw hex, no raw palette classes, no bracket values except `calc()`, viewport units and grid templates, no `style` prop except to pass a runtime value as a CSS variable.

## 4. Shared components

Restyled in place, in `src/components/kotila/**` and `src/components/ui/**`. **Public props stay the same**; an old variant name maps onto a new look. Where a screen needs something new it becomes a variant, never a fork.

| Component | New look |
| --- | --- |
| `Button` | Pill. `primary` = ink fill, white text, hover lowers to 90%. `secondary` = grey (`secondary`) fill. `outline` = hairline. `quiet` = ghost. `danger` = tinted brick red; a new `dangerSolid` for the final irreversible confirm. `owed` maps to the warning tint. Disabled is a grey surface swap, never opacity. Loading keeps the label under a 40% ink overlay with a spinner. Sizes keep the repo's touch rule: `md` 44px, `lg` 56px (entry screens), `xl` 64px. Press is a 1px nudge |
| `IconButton` | Round, 44px, `aria-label` required, `active:scale-96` |
| `Tag`, `StatusChip` | Tinted fill with same-hue text. Set stages: brooding = warning, growing = success, selling = info, closed = neutral. In Console tables the chip is grey with a 6px coloured dot |
| `Panel` | Flat white, hairline `border`, `rounded-lg`, no shadow. `sunken` = `surface-subtle` with `border-soft`. `raised` = same as base (shadows are for floating things only). `deep` = ink banner (`bg-foreground text-background`) |
| `Figure`, `Money`, `Delta` | Sans, bold, tabular digits scoped to the digits. Sizes from the scale (`title-5`, `title-4`). Tones map to status tokens. The tone follows the metric, not the direction: more weight is green, more deaths is red, and a flat or harmless change stays grey. Unknown shows "—", never 0 |
| `Tabs` | Pill tabs: `h-8 rounded-full px-3`, active = ink fill with white text, idle = `fg-secondary`. The row scrolls sideways with an edge fade. Underline tabs go |
| `Segmented`, `ChipGroup` | Pill track (`bg-secondary p-1`), active segment white with a soft shadow. Chips are pills; selected = ink |
| Fields (`Field`, `TextInput`, `MoneyInput`, `Select`, `DateInput`, `Checkbox`, `CellInput`, `Stepper`) | Input 40px high, 48px below `md`, 16px text on phones. `rounded-lg`, hairline `input` border, focus = ink border + 3px ring at 10%. Invalid = pink fill + red edge, no ring. Label above in `TYPE.label`; a red 12px asterisk for required; an "Optional" grey chip for the rest. Helper and error text in the reading face, caption size, error with `role="alert"` |
| `Sheet` | No glass. Desktop: form modal (`rounded-4xl` white shell, header with round back and close buttons, title `title-6`, body scrolls alone, footer with the one primary). Phone: bottom sheet with a grab handle and safe-area padding |
| `ui/dialog` (confirmations) | Centred, `rounded-xl`, `ring-1 ring-foreground/10`, title is a question, optional effect line, footer on `surface-subtle` with Cancel first |
| `Notice` | `rounded-lg`, status families (neutral, warning, danger, success, info). `owed` maps to warning. Text in the reading face |
| `LedgerTable` and `table/*` | Console recipe: header on `surface-subtle`, hairline rows, tabular digits, row hover `surface-hover`, selected `surface-selected`, pinned first column keeps its fade. Status dots. Placeholder rows use `motion-safe:animate-pulse` |
| `ui/popover`, `ui/select`, `ui/combobox`, menus | One floating surface: `rounded-xl bg-popover p-1 shadow-float`, rows `min-h-9 rounded-lg`, checks on the right, destructive row last. Grows from the trigger in 150ms |
| `Tooltip` | `bg-overlay-ink` white caption text, 150ms, arrow |
| `EmptyState` | Title in the display face (24px), body in the reading face, one primary action. Still invites the next action |
| `SyncStatus`, `Person`, `RoleBadge`, `InitialsAvatar` | Round avatar; chip styles from `Tag`; no green fills |
| Charts (`GrowthChart`, `Sparkline`, `BarList`, `PriceChart`) | Theme file moves to tokens: greyscale ramp, the standard curve in `fg-disabled`, the Set's line in ink, the late zone in the warning tint, the accent only to pick out one series |

## 5. Shells and layout

Files: `src/components/layout/*` and `src/app/(app)/layout.tsx`.

**Desktop (lg and up, owners and managers)**
- Rail: 260px, `bg-sidebar` (#ededed), **no border**, floats on `shadow-md`. Wordmark at the top. Nav items `h-11 rounded-full p-3` with a 20px icon; active = white pill; idle hover = white at fine pointers only. Collapses to an 80px icon rail with ⌘B / Ctrl+B and remembers its state. The rail can show section labels (used by project 2). At the foot: the one primary action ("Add an expense" today, a white pill), then sync status, Settings, and the person.
- Canvas: `main` is `h-svh overflow-hidden bg-white`; the content region scrolls, not the page. Page header (serif title 24px, eyebrow, actions), then toolbar, then content at `max-w-324`.
- Page navigation swaps only the content region (§6).

**Phone (below lg, and always for recorders)**
- The green band and the glass bars go. Top bar: white, hairline bottom, title in the serif, sync chip, 44px avatar. Tab bar: white, hairline top, safe-area padding; active tab = grey pill with ink text; the "+" tab stays a round 48px ink button. Sheets open from the bottom.
- The body scrolls on phones (keeps the browser's natural address-bar and pull behaviour); bars stay fixed.
- Recorder frame and tabs keep their structure.

**Showcase (sign-in, invite, offline)**
- A soft ground (`surface-page`) with the Kotila mark, a centred frosted card (`rounded-3xl`, hairline, light blur), inputs 48px, one large pill button. No photo is needed.

## 6. Motion

Built once in the foundation so every later project uses it.

- **Global softness:** a 200ms `ease-out-strong` transition on colour, background, border, opacity, transform and shadow for interactive elements. Never `transition-all`, never `ease-in`, never bounce, never an enter from scale 0.
- **Dialogs and sheets:** enter in 200ms (fade + zoom from 95%), exit in 150ms. The scrim animates its colour and blur, not its opacity. Bottom sheets slide up over 300ms on `ease-drawer`. Under reduced motion only the fade remains.
- **Step flows (modal view switches):** a new `StepFlow` shell in `src/components/kotila/step-flow/`. One shell for the whole flow; a typed union of step names plus a direction; the title is the progress (no dots); back button from step 2; exactly one step mounted. The panel height follows the content over 300ms (measured with a `ResizeObserver`, set as a CSS variable). The incoming step fades in and slides 16px from the right going forward or from the left going back, over 250ms. Focus moves to the new step's first field or heading. Escape closes; focus returns to the trigger. State resets on open, not on close. Reduced motion = instant swap. The expense type picker (project 3) is its first user; this project ships it with a demo on `/dev/components`.
- **View swaps inside a page** (tabs, segments, filters): a `ViewSwap` wrapper using `AnimatePresence mode="wait" initial={false}` from the `motion` package: in = opacity 0→1 and y 10px→0, out = opacity→0 and y→−6px, 240ms, zero under reduced motion. Pills just change colour; no sliding indicator.
- **Page navigation:** a 2px ink progress bar at the top while a route loads. Loading skeletons draw inside the real shell and toolbar; content sharpens out of the skeleton (`animate-sharpen-in`, 240ms). Never a blank page or bare "Loading…". Previous rows stay while filters change, with an "Updating" live region.
- **Menus and popovers** grow from the trigger (`zoom-in-98`, 150ms). **Tooltips** slide 2px over 150ms.
- **Never animate layout**: no morphing between positions, no animated list heights, no reflowing grids. The one exception is the step-flow panel's measured height.
- **Frequency rule:** things used all day (row focus, tab switches, the search box) respond instantly. Numbers never count up in working dashboards.
- Nothing animates on first page load. Every keyframe loop has a reduced-motion override; decorative loops are gated with `motion-safe:`.

## 7. States and copy touched by this pass

Only what the shared components own:

- Skeleton rows and placeholders in tables and panels (`motion-safe:animate-pulse`), "—" for unknown values in `Figure` and `Money`.
- Empty states keep their inviting copy; the title moves to the display face.
- Field errors read "Couldn't … . Try …" and confirmations are past tense with no subject, where the shared components carry the words. Screen copy is for projects 2 to 4.

## 8. Out of scope

- Moving, grouping or renaming navigation (project 2).
- The expense type picker, categories, vet visits, required fields, and any change to forms' fields or validation (project 3).
- New charts or report layouts (project 4).
- The native app (project 5).
- Any behaviour change. If a visual fix would change what a flow does, it is listed as a proposal instead.

## 9. Checks and definition of done

1. **Audit before and after** with the skill's script on `src/`, excluding `globals.css`. Baseline on 12 Dec 2026 in `src/components`: about 261 bracket values in 82 files, 10 raw colours in 4 files, 8 inline styles in 6 files, 5 `transition-all`, 52 `font-semibold` in 42 files. After this project every error inside `kotila/`, `ui/` and `layout/` is zero; screen folders go down and the rest is listed for projects 2 to 4.
2. `pnpm lint`, `pnpm typecheck`, `pnpm test` and the e2e accessibility sweep pass. Failures are pasted, not summarised.
3. Screenshots at 375px and 1280px of sign-in, Today, Sets, Set detail, Expenses (with the add sheet open) and Sales, checked against §4 to §6.
4. The ship checklist in the guide's §16; items that could not be checked are named.
5. A `pnpm design:audit` script is added (non-strict). Strict mode, with a per-file legacy list that may only shrink, is switched on at the end of project 4.
6. `DESIGN.md` written; `docs/08-design-system.md` updated to point at it and at the guide's rules; change-log entry in `AGENTS.md`.

## Packages and files

- **Packages:** `motion` (latest stable, checked with `pnpm view motion version` before adding) for view-swap exits. Fonts come from `next/font/google` (no package). No other additions planned; `tw-animate-css`, `lucide-react` and `@base-ui/react` are already installed.
- **New files:** `DESIGN.md`, `src/lib/type-roles.ts`, `src/components/kotila/step-flow/*`, `src/components/kotila/view-swap.tsx`, `src/components/layout/route-progress.tsx`, `src/components/layout/content-skeleton.tsx`.
- **Changed files:** `src/app/globals.css`, `src/app/layout.tsx`, `src/utils/cn.ts`, `src/components/kotila/**`, `src/components/ui/**`, `src/components/layout/**`, `src/app/(app)/layout.tsx`, `src/components/dev/*` (the component gallery shows every variant and the step-flow demo), `docs/08-design-system.md`.
- **Migrations:** none.
