# Design system in code

## Monochrome system (December 2026)

The app now follows the `monochrome-ui-system` skill in Refine mode. The decisions (fonts, ink, accent, radius, modes) live in `DESIGN.md` at the repo root; the rules live in the skill's style guide. In short: tokens only, pills for controls, flat hairline cards, near-black primary, green only as the accent and for the growing status, weights 400/500/700, `hover-fine:` for hover, dialogs 200/150ms, step switches 16px + fade. Check with `pnpm design:audit`. The sections below describe the original 2026 port and stay for history; where they disagree (glass bars, green primary buttons, 14px+ radii), `DESIGN.md` wins.

**Strict audit.** `pnpm design:audit:strict` runs the same audit over `src` and fails on any error, except in the files listed in `scripts/design-audit-legacy.txt` (24 files on 13 Dec 2026: print pages, emails, the manifest, logos and a few older screens). New files and files you touch must pass. When you clean a listed file, remove its line. The list may only shrink: never add a file to it.

## Charts

Charts live in `src/components/kotila/charts/`. They are inline SVG with a fixed `viewBox` and `block h-auto w-full`, so they scale with their panel; text steps up as the chart narrows (container queries) and stays about 11–15px on screen. Series data comes from `src/utils/metrics/series/*`; components only draw.

| Component | Props | Use |
| --- | --- | --- |
| `BarChart` | `categories: string[]`, `series: { id, label, values: (number \| null)[], tone? }[]`, `format: "naira" \| "plain" \| "percent"`, `ariaLabel`, `valueLabels?`, `height?: 200 \| 260`, `legend?` (on when there are 2+ series) | Grouped bars over weeks, months or Sets. Up to three series. |
| `LineChart` | `series: { id, label, points: { x, y }[], tone?, dashed? }[]`, `xLabel` (e.g. "Day"), `yFormat`, `ariaLabel`, `maxX?`, `maxY?`, `height?`, `legend?` | Lines over a numeric x such as day of age, with a label at each line's end. |

- **Greys, in series order:** ink, then `grey-2`, then `grey-3` (`chart-theme.ts`). Lines from the fourth on repeat those three, dashed. A screen may pick a tone, e.g. money out in `grey-2`. No colour in charts; a third grey would fall below 3:1 against white.
- **Tooltips:** hover, tap or keyboard focus on a bar or point shows a dark `ChartTooltip` with every series' value for that slot. It is kept inside the chart box and never takes the pointer. Each bar or point also has an `aria-label` with the same words, and the SVG has `role="img"` with the chart's name, so e2e and screen readers can find it by name.
- **Unknown is "—", zero is 0.** A `null` value draws no bar and reads "—" in the tooltip. Zeros are real: a chart of only zeros shows its frame with a zero baseline. Only a chart with no categories or nothing known shows "No data yet" in the same frame.
- Ticks come from `niceTicks` (round steps that cover the top value). Numbers never animate.
- Phones: pass `height={260}` on screens (not in the PDF) so bars stay readable.

The design system is **Kotila Farm Ledger**. Its full brand book is in `design/brand/` (start with `00-brand-book.md`). This doc says how to build it with shadcn (Base UI) and Tailwind.

## Setup

1. `pnpm dlx shadcn@latest init` → choose **Base UI** (the default), Next.js, CSS variables on.
2. Paste `design/theme.css` into `src/app/globals.css` as its header comment says. Delete the dark theme block — the product is light only (used outdoors).
3. Fonts with `next/font/google`: `Signika` (300, 400, 600, 700) as `--font-signika`, `Plus_Jakarta_Sans` (400–800) as `--font-jakarta`, applied on `<html>`.
4. Logos: turn `design/logos/*.svg` into React components in `src/svgs/` (`kotila-icon.tsx`, `kotila-mark.tsx` with a `color` prop for green or white). Use the icon beside a text wordmark (**Kotila** Signika 600, **Farms** Signika 300 in green-700); the white mark on green-700/green-900.

5. **After every `shadcn add`**, change `import { cn } from "cn"` in the new `components/ui` files to `import { cn } from "@/utils/cn"`. Our `cn` knows the theme's font sizes and shadows; the plain one mistakes `text-caption` for a colour and drops it.

## Port notes (P0.5)

Where the built components differ from `design/reference-components/index.d.ts`:

- `SideRail` and `TabBar` take `items` (required); nav lives in `src/constants/nav.ts`. No `logoSrc`: the logo is `src/svgs/kotila-icon.tsx`.
- `TopBar.back` is `{ label, href }` (a link), not a string.
- `Sheet` has no `fixed` prop: it always renders in a portal over the whole screen.
- `SyncStatus` has a fifth state, `rejected` (see `docs/07-offline-sync.md`).
- `LinkedAmounts.onChange` values can be `null` until two fields are filled.
- `Tooltip` wraps exactly one focusable element.
- Formatting: `kg()` takes grams, `pct()` takes a ratio (0.036 → 3.6%). Growth maths live in `src/utils/metrics/growth.ts`.
- Finance shows in the rail for managers too (cash and P&L); capital and loans inside it stay owner-only.
- `SideRail` is a plain `nav`, not shadcn `sidebar`: the sidebar's provider brings phone-drawer behaviour we don't use (phones get TopBar + TabBar).

## Component mapping

`design/reference-components/kotila-ui.js` is a working React reference for every component, with the props contract in `index.d.ts` and live previews in the Design System artifact. Rebuild each as a typed component, composing shadcn primitives where one exists. **Keep the props from `index.d.ts`** so screens can be built straight from the designs.

| Kotila component | Build on | Location |
| --- | --- | --- |
| Button, IconButton | shadcn `button` (+ `tooltip` for IconButton; `label` required → aria-label + tooltip) | `components/kotila/button.tsx` |
| Tooltip | shadcn `tooltip` | re-export |
| Field, TextInput, MoneyInput, Select, Checkbox | shadcn `field`/`label`, `input`, `select`, `checkbox` | `components/kotila/fields/*` |
| LinkedAmounts | 3 inputs; any two → third; marks the calculated one | `components/kotila/linked-amounts.tsx` |
| Stepper | custom (72px − / + buttons, big tabular value, `alertAbove`) | `components/kotila/stepper.tsx` |
| ChipGroup | shadcn `toggle-group` (multiple / single) | `components/kotila/chip-group.tsx` |
| Segmented | shadcn `toggle-group` single or `tabs` | `components/kotila/segmented.tsx` |
| AttributionField | `radio-group` styled as tiles + "Farm overhead"; required | `components/kotila/attribution-field.tsx` |
| Tag, StatusChip, Delta | shadcn `badge` variants | `components/kotila/tag.tsx` |
| Figure, Money, Rows | plain components + `utils/format` | `components/kotila/figure.tsx` |
| Panel | shadcn `card` (border, 24px radius; `raised`, `deep` variants) | `components/kotila/panel.tsx` |
| LedgerTable | shadcn `table` + TanStack Table v9 (search, filters); first column pinned when it scrolls sideways | `components/kotila/ledger-table.tsx`, parts in `components/kotila/table/` |
| Notice | shadcn `alert` with tones: neutral, warning, alert, success, owed | `components/kotila/notice.tsx` |
| SyncStatus | badge + tooltip, reads the offline queue store | `components/kotila/sync-status.tsx` |
| Person, RoleBadge | shadcn `avatar` + badge | `components/kotila/person.tsx` |
| AuditTrail | list; data from `/api/audit` | `components/kotila/audit-trail.tsx` |
| EmptyState | shadcn `empty` if available, else custom | `components/kotila/empty-state.tsx` |
| SideRail | shadcn `sidebar`, glass | `components/layout/side-rail.tsx` |
| TopBar, TabBar | custom, glass, phone only | `components/layout/*` |
| Quick actions | Base UI `menu` from the rail foot (laptop); `Sheet` with 56px link rows (phone); one list in `constants/quick-actions.ts` | `components/layout/quick-actions-menu.tsx`, `quick-actions-sheet.tsx` |
| Tabs | shadcn `tabs` (underline style) | re-export |
| SectionTabs | pill `Tabs` + `ViewSwap`; the view in `?view=` through `useUrlView` (history `replaceState`, no page load) | `components/kotila/section-tabs.tsx` |
| Sheet | shadcn `dialog` (desktop) / `drawer` or `sheet` bottom (phone), glass surface | `components/kotila/sheet.tsx` |
| GrowthChart, Sparkline, BarList | hand-written SVG (port from reference; keep the maths) | `components/kotila/charts/*` |

## Rules that must survive the port

- One primary button per view. Entry screens: 56px controls, 72px stepper, full-width 64px save button.
- Mortality and money are the heaviest figures (800 weight, tabular). `alert` colour only when action is needed.
- Glass only on rail, phone top/tab bars, dialogs and sheets. Content panels are solid white with a 1px `line` border (desktop) or `shadow-raise` (phone over the green band).
- Collections are ledger tables, not card grids. Figures right-aligned.
- Every icon-only control: `aria-label` + tooltip. No emoji.
- Copy: sentence case, plain verbs, the farm's words (`design/brand/10-writing.md`).
- Empty states say what the section is for and offer the action.
