# Web foundation on the monochrome system — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the Kotila Farms web app onto the monochrome design system (near-black ink, greys, green as the one accent, pill controls, flat hairline cards, soft motion) without changing what any screen does.

**Architecture:** Refine mode from the `monochrome-ui-system` skill. One token stylesheet (`src/app/globals.css`) gains the system's tokens while old names stay as aliases; the shared primitives in `src/components/kotila/**`, `src/components/ui/**` and `src/components/layout/**` are restyled in place with the same props; three small motion components (step flow, view swap, route progress) are added once for every later project to use. Screens are not touched except where a shell change forces it.

**Tech Stack:** Next.js 16 (App Router), React 19.3, Tailwind CSS v4 (CSS-first), shadcn/ui on Base UI (`@base-ui/react`), `class-variance-authority`, `cn` (tailwind-merge wrapper) at `@/utils/cn`, `tw-animate-css`, `motion` 15 (new), `next/font/google`, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-12-web-foundation-monochrome-design.md`. **Style guide:** `~/.claude/skills/monochrome-ui-system/references/style-guide.md` (read the section named in each task before writing its code).

## Global constraints

- Every colour, radius, shadow, size and duration comes from a token in `src/app/globals.css`. No raw hex or `rgb()`/`oklch()` in components, no `bg-green-600`-style palette classes, no bracket values except `calc()`, viewport units (`dvh`, `svh`, `vw`) and grid templates, no `style` prop except to pass a runtime value as a CSS variable (`style={{ "--x": … }}`).
- Weights 400, 500 and 700 only. Never `font-semibold`.
- Hover fills always use `hover-fine:`, never plain `hover:`.
- Motion: components do not carry their own `transition-*` property lists; the global 200ms transition in `globals.css` covers colour, border, opacity, shadow and transform, and a one-off property gets a named utility (`transition-height`, `transition-width`). Never `transition-all`, never `ease-in`, never bounce, never an enter from scale 0. Dialogs 200ms in / 150ms out. Step switch 250ms slide of 16px + fade, height 300ms. View swap 240ms. Every loop is `motion-safe:` or has a reduced-motion override, except a lone spinner inside a button, which keeps spinning (guide §10: frozen, it looks broken).
- Disabled is a grey surface swap (`disabled:bg-surface-disabled disabled:text-fg-disabled`), never `disabled:opacity-*`.
- Touch targets stay at least 44px (`min-h-11`), 56px (`min-h-14`) on entry screens, 64px (`min-h-16`) for the phone's main action. (Repo rule; stricter than the guide.)
- Keep every component's public props and variant names. Map old variants onto the new look. No behaviour change anywhere.
- Plain English in comments, UI text and commit messages. One short comment at the top of each file. No `//TODO` without a build-plan id.
- Files under 250 lines; split when a file does two things.
- Verify after every task: `pnpm lint && pnpm typecheck && pnpm test` and `node scripts/audit-design.mjs <files you touched>` must show `Errors: 0` for files in `src/components/kotila`, `src/components/ui` and `src/components/layout`.
- The change log in `AGENTS.md` carries one entry for this project, added as "in progress" during Task 3 and finished in Task 12; tasks do not add their own entries.
- Commit each finished task on `main` with the attribution line `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`. Never push.
- Tests that need the database (`*.db.test.ts`) need `docker compose up -d db` and `TEST_DATABASE_URL`; the local `.env` points at production, so never run anything against `DATABASE_URL`.

## File structure

New files:

| File | Responsibility |
| --- | --- |
| `DESIGN.md` | The chosen values (fonts, ink, accent, radius, modes) so later sessions choose the same |
| `scripts/audit-design.mjs` | Copy of the skill's audit script, so `pnpm design:audit` works in CI and for every worker |
| `src/lib/type-roles.ts` | `TYPE` constants: one face, step and weight per text role |
| `src/utils/cn.test.ts` | Proves the class merger knows the new type and shadow tokens |
| `src/components/kotila/step-flow/step-state.ts` (+ test) | Pure step/direction maths for multi-step flows |
| `src/components/kotila/step-flow/use-step-flow.ts` | Hook over the step state (`step`, `direction`, `goTo`, `next`, `back`, `reset`) |
| `src/components/kotila/step-flow/step-panel.tsx` | The panel whose height follows its content and slides the one mounted step 16px |
| `src/components/kotila/step-flow/step-flow.tsx` | The modal shell: back / title / close header, body, footer |
| `src/components/kotila/view-swap.tsx` | Fades a view out and the next one in (tabs, segments) |
| `src/components/layout/route-progress.tsx` | 2px ink bar at the top while a route loads |
| `src/components/layout/content-skeleton.tsx` | Skeleton drawn inside the real layout while a page loads |
| `src/components/layout/content-enter.tsx` | Sharpens new page content in; skips the first paint |
| `src/app/(app)/loading.tsx` | Uses the two above as the route-level fallback |
| `src/hooks/use-rail-collapsed.ts` (+ `src/utils/rail/rail-state.ts` + test) | Remembered open/collapsed state of the desktop rail |
| `src/components/dev/step-flow-preview.tsx` | Gallery demo of the step flow |

Changed files (restyled in place): `src/app/globals.css`, `src/app/layout.tsx`, `src/app/manifest.ts`, `src/utils/cn.ts`, every file in `src/components/kotila/` listed per task, `src/components/ui/{badge,button,dialog,popover,select,skeleton,tabs,tooltip,toggle,sidebar}.tsx`, `src/components/layout/{app-shell,side-rail,top-bar,tab-bar,page-header,more-sheet}.tsx` (and `phone-band.tsx` deleted), `src/app/(auth)/layout.tsx`, `src/components/auth/brand-panel.tsx`, `src/app/~offline/page.tsx`, `src/components/dev/*`, `e2e/a11y.spec.ts`, `docs/08-design-system.md`, `docs/11-versions.md`, `AGENTS.md`.

---

### Task 1: Baseline, audit script, DESIGN.md and the `motion` package

**Files:**
- Create: `scripts/audit-design.mjs` (copy), `DESIGN.md`
- Modify: `package.json` (script + dependency), `docs/11-versions.md`

**Interfaces:**
- Produces: `pnpm design:audit` (runs the audit on `src/`, excluding the token file); `motion` importable as `motion/react`.

- [ ] **Step 1: Copy the audit script into the repo and add the script**

```bash
cd /Users/melvin/Developer/kotila/farm-record
mkdir -p scripts
cp /Users/melvin/.claude/skills/monochrome-ui-system/scripts/audit_design.mjs scripts/audit-design.mjs
```

Then, in `scripts/audit-design.mjs`, widen the variant skip list so shadcn's `has-data-[…]` and `group-data-[…]` variants stop counting as bracket values. Replace

```js
if (/^(?:data|aria|supports|has|group|peer|in|not|nth|min|max)$/.test(util)) continue;
```
with
```js
if (/^(?:data|aria|supports|has|group|peer|in|not|nth|min|max|has-data|has-aria|group-data|group-aria|group-has|peer-data|peer-has|in-data|not-data)$/.test(util)) continue;
```

Add to `package.json` `"scripts"`, after `"test:e2e"`:

```json
"design:audit": "node scripts/audit-design.mjs src --exclude src/app/globals.css",
```

- [ ] **Step 2: Record the baseline**

Run: `pnpm design:audit --json > /private/tmp/claude-501/-Users-melvin-Developer-kotila-farm-record/ca2a49e4-9ef9-439b-beec-b37f9f8d3e27/scratchpad/design-audit-before.json && pnpm design:audit | head -8`
Expected (12 Dec 2026): `Scanned 709 files. Errors: 341. Warnings: 77.` with raw-color 44, palette-class 73, bracket-value 142, inline-style 20, weight-600 56, transition-all 5, ungated-loop 1. Paste the actual numbers into the final report.

- [ ] **Step 3: Add `motion`**

Run: `pnpm view motion version && pnpm view motion peerDependencies`
Expected: `15.0.2` (checked 12 Dec 2026; if newer and still a plain `x.y.z`, use that) and peers `react ^18 || ^19`.

Run: `pnpm add motion@15.0.2` (replace with the version printed). Then confirm `grep '"motion"' package.json` shows the exact version.

- [ ] **Step 4: Write `DESIGN.md`**

```md
# Kotila Farms — design decisions

Follows the `monochrome-ui-system` skill in **Refine** mode. Read this before touching styling.

| Value | Choice |
| --- | --- |
| Product | Kotila Farms |
| UI font (scan: titles, labels, numbers, controls) | Plus Jakarta Sans 400 / 500 / 700 (`font-sans`) |
| Reading font (helper text, notices, meta lines) | IBM Plex Mono 400 / 500 (`font-reading`) |
| Display font (page titles, empty-state titles, 24px+ only, never in tables) | Instrument Serif 400 (`font-display`) |
| Ink | `#1f1f1f` (`foreground`, `primary`) |
| Accent | Kotila green, OKLCH hue 130 (`accent`, `brand`, `brand-deep`, `brand-soft`) |
| Base radius | 8px (`rounded-lg`); pills for every control |
| Dark mode | none, light only |
| Item | Set / Sets |

Surface modes: **Workspace** for signed-in pages, **Console** for ledger tables and settings lists, **Showcase** for sign-in, invite and offline pages.

Rules in short: tokens only (no raw colours, palette classes, bracket values or inline styles), weights 400/500/700, `hover-fine:` for hover fills, dialogs 200/150ms, step switches 16px + fade in 250ms, never `transition-all`. Check with `pnpm design:audit`. Decisions and the five-project programme: `docs/superpowers/specs/2026-12-12-web-foundation-monochrome-design.md`.
```

- [ ] **Step 5: Record the package in `docs/11-versions.md`**

Add a row in the same table style the file uses (open it and copy the format): `motion | 15.0.2 | View-swap exit animations (AnimatePresence) and reduced-motion hook | P-revamp-1`.

- [ ] **Step 6: Verify and commit**

Run: `pnpm lint && pnpm typecheck && pnpm test`
Expected: all pass (nothing changed in `src`).

```bash
git add scripts/audit-design.mjs DESIGN.md package.json pnpm-lock.yaml docs/11-versions.md
git commit -m "chore: design audit script, DESIGN.md and motion for the monochrome foundation

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 2: Tokens, fonts, class merger and type roles

Read guide §3 (tokens) and §4 (starter stylesheet) first. The skill's starter file is `~/.claude/skills/monochrome-ui-system/assets/globals.starter.css`.

**Files:**
- Modify: `src/app/globals.css` (full rewrite below), `src/app/layout.tsx`, `src/app/manifest.ts`, `src/utils/cn.ts`
- Create: `src/utils/cn.test.ts`, `src/lib/type-roles.ts`

**Interfaces:**
- Produces: utilities `text-page-title|title-1…6|label|copy|body|body-dense|caption|small`, `font-reading`, `font-display`; colours `foreground`, `fg-secondary`, `fg-disabled`, `surface-page|subtle|hover|selected|disabled`, `border`, `border-soft`, `border-strong`, `sidebar`, `success-fg|bg|border|mark`, `warning-fg|bg|border|mark`, `info-fg|bg|border`, `danger|danger-bg|danger-border`, `brand|brand-deep|brand-soft`, `overlay-ink`, `required`, `chart-1…5`; radii `rounded-sm…5xl` (lg = 8px); shadows `shadow-control|selected|float|soft-sm|soft-lg|drawer`; easings `ease-out-strong|in-out-strong|drawer`; animations `animate-shake|breathe|sharpen-in|spin-slow|progress`; variant `hover-fine:`; utilities `transition-height`, `press-soft`, `scroll-thin`, `scrollbar-none`, `mask-fade-y`; spacing `safe-bottom-3|6|8`. `TYPE` from `@/lib/type-roles`.
- Old names keep working: every `--color-green-*`, `--color-yellow-*`, `ink*`, `line*`, `surface*`, `ground`, `alert*`, `warning*`, `owed`, `on-deep*`, `glass*`, `scrim`, the old `text-*` steps and `shadow-raise|glass|modal|primary|focus|tabbar|seg`.

- [ ] **Step 1: Write the failing class-merger test**

`src/utils/cn.test.ts`:

```ts
// The class merger must know our type and shadow tokens, or a later colour class silently drops a size
import { describe, expect, it } from "vitest";
import { cn } from "@/utils/cn";

describe("cn", () => {
  it("lets a later type step replace an earlier one", () => {
    expect(cn("text-label", "text-title-6")).toBe("text-title-6");
    expect(cn("text-body-dense", "text-caption")).toBe("text-caption");
  });
  it("keeps a type step next to a colour", () => {
    expect(cn("text-label text-foreground")).toBe("text-label text-foreground");
    expect(cn("text-page-title", "text-fg-secondary")).toBe("text-page-title text-fg-secondary");
  });
  it("lets a later shadow token replace an earlier one", () => {
    expect(cn("shadow-float", "shadow-soft-sm")).toBe("shadow-soft-sm");
  });
  it("lets a later easing replace an earlier one", () => {
    expect(cn("ease-out-strong", "ease-drawer")).toBe("ease-drawer");
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `pnpm vitest run src/utils/cn.test.ts`
Expected: FAIL on "lets a later type step replace an earlier one" (both classes are kept because `text-label` is unknown).

- [ ] **Step 3: Register the tokens in the class merger**

`src/utils/cn.ts`:

```ts
// Class-name merge for Tailwind, taught our theme's type steps, shadows and easings so they aren't mistaken for colours
import { createCn } from "cn/config";

const TYPE_STEPS = ["title-1", "title-2", "title-3", "title-4", "title-5", "title-6", "page-title", "label", "copy", "body", "body-dense", "caption", "small"];
// Old step names, kept as aliases until the screens pass (projects 2 to 4)
const OLD_TYPE_STEPS = ["body-lg", "title", "figure", "title-lg", "display-sm", "figure-xl", "display", "display-xl"];
const SHADOWS = ["control", "selected", "float", "soft-sm", "soft-lg", "drawer", "card-hover", "modal-dark", "hero", "table-header", "glass-ring"];
const OLD_SHADOWS = ["raise", "glass", "modal", "primary", "focus", "tabbar", "seg"];

export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [{ text: [...TYPE_STEPS, ...OLD_TYPE_STEPS] }],
      shadow: [{ shadow: [...SHADOWS, ...OLD_SHADOWS] }],
      tracking: [{ tracking: ["micro", "micro-snug"] }],
      ease: [{ ease: ["out-strong", "in-out-strong", "emphasized", "drawer", "ambient-in", "ambient-out"] }],
      animate: [{ animate: ["shake", "breathe", "sharpen-in", "spin-slow", "progress"] }],
      blur: [{ blur: ["card", "pill", "glass", "bar"] }],
      rounded: [{ rounded: ["5xl"] }],
    },
  },
});
```

- [ ] **Step 4: Run the test again**

Run: `pnpm vitest run src/utils/cn.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Add the type roles**

`src/lib/type-roles.ts`:

```ts
// One face, one size step and one weight per text role; call sites use a role, never raw sizes
export const TYPE = {
  // Regular, not bold: Instrument Serif ships only one weight
  pageTitle: "font-display text-page-title font-normal text-balance",
  title: "font-sans text-title-5 font-bold text-balance",
  heading: "font-sans text-title-6 font-bold text-balance",
  label: "font-sans text-label font-medium",
  cell: "font-sans text-label font-normal",
  stat: "font-sans text-title-5 font-bold tabular-nums",
  prose: "font-reading text-body-dense font-normal",
  caption: "font-reading text-caption font-normal text-fg-secondary",
  input: "font-sans text-body md:text-body-dense",
  code: "font-mono text-caption",
} as const;
```

- [ ] **Step 6: Rewrite the token stylesheet**

Replace the whole of `src/app/globals.css` with:

```css
/* Global styles: Tailwind v4 + shadcn on the Kotila monochrome system (see DESIGN.md). Light only. */
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";

/* Light only: dark: utilities in shadcn primitives need a .dark class we never set */
@custom-variant dark (&:is(.dark *));

/* Hover only on real pointers; on touch, :hover sticks after a tap and reads as "selected" */
@custom-variant hover-fine {
  @media (hover: hover) and (pointer: fine) {
    &:hover { @slot; }
  }
}

/* 1. Core pairs */
:root {
  --background: #ffffff;
  --foreground: #1f1f1f;
  --card: #ffffff;
  --popover: #ffffff;
  --primary: #1f1f1f;
  --primary-foreground: #ffffff;
  --secondary: #eeeeee;
  --muted: #f7f7f7;
  --muted-foreground: #a2a1a1;
  /* The Kotila green as the one accent */
  --accent: oklch(0.95 0.03 130);
  --accent-foreground: oklch(0.42 0.12 130);
  --border: #e1e1e1;
  --sidebar: #ededed;
  --radius: 8px;
  --brand: #478918;
  --brand-deep: #2f6410;
  --brand-soft: #e4f2d8;

  /* 2. Old Kotila names, kept as aliases until the screens pass (projects 2 to 4) removes them */
  --green-900: #16300c; --green-800: #1f470a; --green-700: #2f6410; --green-600: #3d7a12; --green-500: #478918;
  --green-300: #8be55c; --green-100: #dcefcb; --green-50: #e4f2d8;
  --yellow-500: #f9c930; --yellow-300: #f0d27a; --yellow-100: #fff6d8; --yellow-ink: #3a2600; --orange-500: #f7a231;
  --warning-bg: #fef8e9; --warning-line: #f2d195; --warning-ink: oklch(0.45 0.1 80); --warning-dot: oklch(0.62 0.13 75);
  --alert: #9d0d11; --alert-bg: #f5e7e7; --alert-ink: #9d0d11; --owed: oklch(0.45 0.1 80);
  --ground: #f8f8f8; --surface: #ffffff; --surface-sunken: #fbfbfb;
  --line: #e1e1e1; --line-soft: #e9e9e9; --line-strong: #e1e1e1;
  --ink: #1f1f1f; --ink-2: #1f1f1f; --ink-muted: #6b6b6b; --ink-faint: #9c9c9c;
  --on-deep: #ffffff; --on-deep-muted: rgb(255 255 255 / 0.7);
  --glass: #ffffff; --glass-line: #e1e1e1; --scrim: rgb(0 0 0 / 0.1);
}

/* 3. Colours and type as utilities */
@theme inline {
  /* Faces (next/font variables) */
  --font-sans: var(--font-jakarta), "Segoe UI", system-ui, sans-serif;
  --font-reading: var(--font-plex-mono), ui-monospace, monospace;
  --font-display: var(--font-instrument), ui-serif, Georgia, serif;
  --font-heading: var(--font-jakarta), "Segoe UI", system-ui, sans-serif;

  /* Type scale: size, line height and tracking in one class */
  --text-title-1: 4rem;        --text-title-1--line-height: 4.5rem;    --text-title-1--letter-spacing: -2px;
  --text-title-2: 3rem;        --text-title-2--line-height: 3.5rem;    --text-title-2--letter-spacing: -1.5px;
  --text-title-3: 2.5rem;      --text-title-3--line-height: 3rem;      --text-title-3--letter-spacing: -1.25px;
  --text-title-4: 2rem;        --text-title-4--line-height: 2.5rem;    --text-title-4--letter-spacing: -1px;
  --text-page-title: 1.5rem;   --text-page-title--line-height: 2.5rem; --text-page-title--letter-spacing: -1px;
  --text-title-5: 1.5rem;      --text-title-5--line-height: 2rem;      --text-title-5--letter-spacing: -0.75px;
  --text-title-6: 1.25rem;     --text-title-6--line-height: 1.5rem;    --text-title-6--letter-spacing: -0.5px;
  --text-label: 0.875rem;      --text-label--line-height: 1rem;        --text-label--letter-spacing: 0px;
  --text-copy: 1.125rem;       --text-copy--line-height: 1.5rem;       --text-copy--letter-spacing: -0.25px;
  --text-body: 1rem;           --text-body--line-height: 1.25rem;      --text-body--letter-spacing: -0.2px;
  --text-body-dense: 0.875rem; --text-body-dense--line-height: 1.125rem; --text-body-dense--letter-spacing: -0.1px;
  --text-caption: 0.75rem;     --text-caption--line-height: 0.875rem;  --text-caption--letter-spacing: 0px;
  --text-small: 0.6875rem;     --text-small--line-height: 0.75rem;     --text-small--letter-spacing: 0px;
  --tracking-micro: 0.18em;
  --tracking-micro-snug: 0.16em;
  /* Old step names mapped to the nearest step */
  --text-body-lg: 1.125rem;    --text-body-lg--line-height: 1.5rem;    --text-body-lg--letter-spacing: -0.25px;
  --text-title: 1.25rem;       --text-title--line-height: 1.5rem;      --text-title--letter-spacing: -0.5px;
  --text-figure: 1.5rem;       --text-figure--line-height: 2rem;       --text-figure--letter-spacing: -0.75px;
  --text-title-lg: 1.5rem;     --text-title-lg--line-height: 2rem;     --text-title-lg--letter-spacing: -0.75px;
  --text-display-sm: 2rem;     --text-display-sm--line-height: 2.5rem; --text-display-sm--letter-spacing: -1px;
  --text-figure-xl: 2.5rem;    --text-figure-xl--line-height: 3rem;    --text-figure-xl--letter-spacing: -1.25px;
  --text-display: 2.5rem;      --text-display--line-height: 3rem;      --text-display--letter-spacing: -1.25px;
  --text-display-xl: 4rem;     --text-display-xl--line-height: 4.5rem; --text-display-xl--letter-spacing: -2px;

  /* Core pairs */
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-border: var(--border);
  --color-input: var(--border);
  --color-ring: var(--foreground);
  --color-destructive: #9d0d11;
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--foreground);
  --color-sidebar-primary: var(--primary);
  --color-sidebar-primary-foreground: var(--primary-foreground);
  --color-sidebar-accent: #ffffff;
  --color-sidebar-accent-foreground: var(--foreground);
  --color-sidebar-border: #e9e9e9;
  --color-sidebar-ring: var(--foreground);

  /* Brand green: wordmark, links, selected chips, the "growing" status */
  --color-brand: var(--brand);
  --color-brand-deep: var(--brand-deep);
  --color-brand-soft: var(--brand-soft);

  /* Text ramp */
  --color-fg-secondary: #6b6b6b;
  --color-fg-disabled: #9c9c9c;
  --color-fg-strong: rgb(5 5 5 / 0.88);
  --color-fg-muted: rgb(5 5 5 / 0.56);
  --color-fg-dim: rgb(5 5 5 / 0.4);

  /* Surfaces */
  --color-surface-page: #f8f8f8;
  --color-surface-subtle: #fbfbfb;
  --color-surface-hover: #f2f2f2;
  --color-surface-selected: #ebebeb;
  --color-surface-disabled: #eaeaea;
  --color-sidebar-dense: #f6f6f6;
  --color-graphite: #3f3f3f;
  --color-tray-button: #525252;
  --color-tray-button-hover: #737373;

  /* Edges */
  --color-border-soft: #e9e9e9;
  --color-border-strong: #949494;
  --color-edge-translucent: color-mix(in oklab, #fff 30%, transparent);
  --color-edge-translucent-ink: color-mix(in oklab, var(--foreground) 30%, transparent);

  /* Status families */
  --color-success-fg: #167e60;  --color-success-bg: #e8f2ef;  --color-success-border: #b9d8cf;
  --color-success-mark: oklch(0.62 0.14 150);
  --color-warning-fg: oklch(0.45 0.1 80);  --color-warning-bg: #fef8e9;  --color-warning-border: #f2d195;
  --color-warning-mark: oklch(0.62 0.13 75);
  --color-info-fg: #0d729d;     --color-info-bg: #e7f1f5;     --color-info-border: #b6d5e2;
  --color-danger: #9d0d11;      --color-danger-bg: #f5e7e7;   --color-danger-border: #e2b6b8;
  --color-danger-on-dark: #ffb4b6;

  /* Special-purpose */
  --color-attention: #fe9b00;
  --color-required: #d11a2a;
  --color-frost: rgb(47 47 47 / 0.1);
  --color-overlay-ink: rgb(0 0 0 / 0.75);
  --color-chart-1: oklch(0.87 0 0);
  --color-chart-2: oklch(0.556 0 0);
  --color-chart-3: oklch(0.439 0 0);
  --color-chart-4: oklch(0.371 0 0);
  --color-chart-5: oklch(0.269 0 0);
  --color-cat-mist: #e3e3e3;
  --color-cat-rose: #cdb1b3;
  --color-cat-periwinkle: #b1b7cd;
  --color-cat-sage: #b1cdb9;
  --color-cat-sand: #cdbab1;
  --color-tier-low-from: #f3dddd;   --color-tier-low-to: #eab4b7;
  --color-tier-mid-from: #ede5d1;   --color-tier-mid-to: #f1d595;
  --color-tier-high-from: #d9f0e9;  --color-tier-high-to: #a5d1c5;

  /* Old Kotila colour names as utilities (aliases) */
  --color-green-900: var(--green-900); --color-green-800: var(--green-800); --color-green-700: var(--green-700);
  --color-green-600: var(--green-600); --color-green-500: var(--green-500); --color-green-300: var(--green-300);
  --color-green-100: var(--green-100); --color-green-50: var(--green-50);
  --color-yellow-500: var(--yellow-500); --color-yellow-300: var(--yellow-300); --color-yellow-100: var(--yellow-100); --color-yellow-ink: var(--yellow-ink);
  --color-orange-500: var(--orange-500);
  --color-warning-bg: var(--warning-bg); --color-warning-line: var(--warning-line); --color-warning-ink: var(--warning-ink); --color-warning-dot: var(--warning-dot);
  --color-alert: var(--alert); --color-alert-bg: var(--alert-bg); --color-alert-ink: var(--alert-ink); --color-owed: var(--owed);
  --color-ground: var(--ground); --color-surface: var(--surface); --color-surface-sunken: var(--surface-sunken);
  --color-line: var(--line); --color-line-soft: var(--line-soft); --color-line-strong: var(--line-strong);
  --color-ink: var(--ink); --color-ink-2: var(--ink-2); --color-ink-muted: var(--ink-muted); --color-ink-faint: var(--ink-faint);
  --color-on-deep: var(--on-deep); --color-on-deep-muted: var(--on-deep-muted);
  --color-glass: var(--glass); --color-glass-line: var(--glass-line); --color-scrim: var(--scrim);
  --color-green-600-hover: var(--green-700);
  --color-alert-line: #e2b6b8;
  --color-alert-surface: #f5e7e7;
  --color-warning-tag: #fef8e9;
  --color-warning-icon: #f2d195;
  --color-warning-title: oklch(0.45 0.1 80);
  --color-success-line: #b9d8cf;
  --color-bar-soft: oklch(0.87 0 0);
  --color-row-hover: #f2f2f2;
}

/* 4. Radius, elevation, blur, layout and motion (plain @theme so aliases can refer to each other) */
@theme {
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-xl: 12px;
  --radius-2xl: 16px;
  --radius-3xl: 24px;
  --radius-4xl: 28px;
  --radius-5xl: 32px;

  --shadow-control: 0 0 0 1px rgb(0 0 0 / 0.09), 0 1px 1px rgb(0 0 0 / 0.03);
  --shadow-selected: 0 0 0 1.5px var(--foreground);
  --shadow-float: 0 0 0 1px rgb(0 0 0 / 0.07), 0 2px 4px -1px rgb(0 0 0 / 0.05), 0 12px 24px -6px rgb(0 0 0 / 0.1);
  --shadow-soft-sm: 0 1px 2px rgb(60 66 87 / 0.08), 0 1px 1px rgb(0 0 0 / 0.06);
  --shadow-soft-lg: 0 8px 16px rgb(60 66 87 / 0.08), 0 4px 8px rgb(0 0 0 / 0.12);
  --shadow-drawer: -7px 0 15px rgb(0 0 0 / 0.04), -28px 0 38px rgb(0 0 0 / 0.05);
  --shadow-card-hover: 0 3px 6px rgb(0 0 0 / 0.19), 0 11px 11px rgb(0 0 0 / 0.17), 0 25px 15px rgb(0 0 0 / 0.1);
  --shadow-modal-dark: 0 60px 120px -40px rgb(0 0 0 / 0.7);
  --shadow-hero: 0 55px 110px rgb(0 0 0 / 0.22);
  --shadow-table-header: inset 0 -1px 0 #e9e9e9;
  --shadow-glass-ring: inset 0 0 0 1px rgb(156 156 156 / 0.2);
  /* Old shadow names */
  --shadow-raise: var(--shadow-soft-sm);
  --shadow-glass: var(--shadow-float);
  --shadow-modal: var(--shadow-float);
  --shadow-primary: 0 0 #0000;
  --shadow-focus: 0 0 0 3px rgb(31 31 31 / 0.12);
  --shadow-tabbar: var(--shadow-soft-lg);
  --shadow-seg: var(--shadow-soft-sm);

  --blur-card: 7px;
  --blur-pill: 12px;
  --blur-glass: 16px;
  --blur-bar: 24px;

  --breakpoint-split: 53.75rem;
  --breakpoint-wide: 75rem;
  --spacing-safe-bottom-8: max(2rem, env(safe-area-inset-bottom));
  --spacing-safe-bottom-6: max(1.5rem, env(safe-area-inset-bottom));
  --spacing-safe-bottom-3: max(0.75rem, env(safe-area-inset-bottom));

  --ease-out-strong: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out-strong: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-emphasized: cubic-bezier(0.2, 0, 0, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --ease-ambient-in: cubic-bezier(0.18, 0.52, 0.16, 1);
  --ease-ambient-out: cubic-bezier(0.4, 0.02, 0.62, 0.9);
  --animate-shake: shake 200ms cubic-bezier(0.36, 0.07, 0.19, 0.97);
  --animate-breathe: breathe 1.8s ease-in-out infinite;
  --animate-sharpen-in: sharpen-in 240ms var(--ease-out-strong) both;
  --animate-spin-slow: spin 1.2s linear infinite;
  --animate-progress: progress 1.2s var(--ease-out-strong) both;
}

@layer base {
  * { @apply border-border outline-ring/50; }
  html { @apply font-sans antialiased; }
  body { @apply bg-background text-foreground; font-variant-numeric: tabular-nums; }
  /* Printed reports are white paper */
  @media print { body { background: #ffffff; } }
  :focus-visible { outline: none; box-shadow: 0 0 0 3px rgb(31 31 31 / 0.12); }
  button:not(:disabled) { cursor: pointer; }
  /* Global softness: every hover and state change eases, on listed properties only */
  @media (prefers-reduced-motion: no-preference) {
    * {
      transition-property: background-color, border-color, color, fill, stroke, opacity, box-shadow, transform;
      transition-duration: 200ms;
      transition-timing-function: cubic-bezier(0.23, 1, 0.32, 1);
    }
  }
}

/* Error shake: small, translateX only */
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-5px); }
  40% { transform: translateX(5px); }
  60% { transform: translateX(-3px); }
  80% { transform: translateX(2px); }
}
/* Urgency: an opacity breathe, never a scale */
@keyframes breathe {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}
/* Skeleton to content: the real content sharpens out of the placeholder */
@keyframes sharpen-in {
  from { filter: blur(4px); opacity: 0.85; }
  to { filter: none; opacity: 1; }
}
/* Route progress bar: fills most of the way and waits for the page */
@keyframes progress {
  from { transform: scaleX(0); }
  to { transform: scaleX(0.9); }
}

/* Softer press for full-width buttons, where scale(0.96) reads as a jump */
@utility press-soft {
  &:active { scale: 0.985; }
}
/* A flow panel whose height follows its content (guide §9.2) */
@utility transition-height {
  transition-property: height;
}
@utility mask-fade-y {
  mask-image: linear-gradient(to bottom, transparent, black 24px, black calc(100% - 24px), transparent);
}
@utility scrollbar-none {
  scrollbar-width: none;
  &::-webkit-scrollbar { display: none; }
}
/* Slim scrollbar: ink at 25%, gutter kept */
@utility scroll-thin {
  scrollbar-width: thin;
  scrollbar-color: rgb(0 0 0 / 0.25) transparent;
  scrollbar-gutter: stable;
}
/* Kept until Task 9 rewrites the phone bars; no blur any more */
@utility glass {
  background: var(--glass);
  border: 1px solid var(--glass-line);
}

@media (prefers-reduced-motion: reduce) {
  .animate-breathe,
  .animate-sharpen-in,
  .animate-progress { animation: none; }
  .transition-height { transition: none; }
}
```

- [ ] **Step 7: Load the three fonts and fix the theme colour**

`src/app/layout.tsx`, replace the font block and the viewport:

```ts
// Root layout: html shell, Kotila fonts and global styles
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SerwistProvider } from "@serwist/turbopack/react";
import { Providers } from "@/app/providers";
import "./globals.css";

// Scan face: titles, labels, numbers, controls
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

// Reading face: helper text, notices, meta lines
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// Display face: page titles only
const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Kotila Farm",
  description: "Daily records, sales and money for Kotila Farms",
  appleWebApp: { capable: true, title: "Kotila", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${plexMono.variable} ${instrument.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/* Registers the offline service worker (off in development, where it would cache stale code) */}
        <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"} cacheOnNavigation reloadOnOnline={false}>
          <Providers>
            <TooltipProvider>{children}</TooltipProvider>
          </Providers>
        </SerwistProvider>
      </body>
    </html>
  );
}
```

`src/app/manifest.ts`: change `background_color: "#eef2ea"` to `"#ffffff"` and `theme_color: "#2f6410"` to `"#1f1f1f"`.

- [ ] **Step 8: Build and look**

Run: `pnpm lint && pnpm typecheck && pnpm test`
Expected: pass. (Signika is gone; any `font-light` wordmark weight falls back, that is fixed in Task 5.)

Run: `pnpm build 2>&1 | tail -5`
Expected: `✓ Compiled` with no CSS errors. If Tailwind complains about a token, the name is wrong in the stylesheet, not in a component.

Run: `pnpm design:audit | head -4`
Expected: error count unchanged or lower (no component changed yet).

- [ ] **Step 9: Commit**

```bash
git add src/app/globals.css src/app/layout.tsx src/app/manifest.ts src/utils/cn.ts src/utils/cn.test.ts src/lib/type-roles.ts
git commit -m "feat: monochrome tokens, fonts and type roles with the old names kept as aliases

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 3: Buttons, chips and status

Read guide §6.1 (buttons) and §6.2 (badges) first.

**Files:**
- Modify: `src/components/kotila/button.tsx`, `icon-button.tsx`, `tag.tsx`, `status-chip.tsx`, `role-badge.tsx`, `delta.tsx`, `sync-status.tsx`, `panel-action.tsx`, `set-action-link.tsx`, `src/components/ui/badge.tsx`, `src/components/ui/button.tsx`, `src/components/ui/toggle.tsx`, `src/components/ui/tabs.tsx`, `src/components/ui/sidebar.tsx`, `e2e/a11y.spec.ts`

**Interfaces:**
- Produces: `Button` keeps `variant: "primary" | "secondary" | "outline" | "quiet" | "danger" | "owed"` and adds `"dangerSolid"` and `"inverse"`, plus a `loading?: boolean` prop. `Tag` keeps `tone` and adds `quiet?: boolean` (grey chip with a coloured dot, for tables). `IconButton` unchanged props.

- [ ] **Step 1: Button**

Replace `src/components/kotila/button.tsx` with:

```tsx
// Pill button; one primary (ink) per view, lg on entry screens, xl for the phone's main action
import Link from "next/link";
import type { ReactNode } from "react";
import { cva } from "class-variance-authority";
// Base UI directly, not shadcn's Button: its variants add hover text colours we don't want
import { Button as ButtonBase } from "@base-ui/react/button";
import { Icon } from "@/svgs/icon";
import type { IconName } from "@/svgs/icon-paths";
import { cn } from "@/utils/cn";

export const kotilaButtonVariants = cva(
  "relative inline-flex h-auto min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-transparent px-5 font-sans text-label font-medium whitespace-nowrap no-underline select-none outline-none transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-out-strong focus-visible:ring-3 focus-visible:ring-ring/15 active:translate-y-px disabled:pointer-events-none disabled:border-transparent disabled:bg-surface-disabled disabled:text-fg-disabled aria-disabled:pointer-events-none aria-disabled:border-transparent aria-disabled:bg-surface-disabled aria-disabled:text-fg-disabled aria-busy:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover-fine:bg-primary/90 aria-expanded:bg-primary/90",
        secondary: "bg-secondary text-foreground hover-fine:bg-secondary/80 aria-expanded:bg-secondary/80",
        outline: "border-border bg-background text-foreground hover-fine:bg-muted aria-expanded:bg-muted",
        quiet: "px-3 text-foreground hover-fine:bg-secondary/70 aria-expanded:bg-secondary/70",
        inverse: "bg-white text-foreground hover-fine:bg-white/80",
        danger: "bg-danger-bg text-danger hover-fine:bg-danger-bg/90",
        dangerSolid: "bg-danger text-white hover-fine:bg-danger/90",
        owed: "bg-warning-bg text-warning-fg hover-fine:bg-warning-bg/90",
      },
      size: {
        md: "",
        lg: "min-h-14 px-6 text-body",
        xl: "min-h-16 px-7 text-body press-soft",
      },
      full: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "secondary", size: "md", full: false },
  },
);

export type ButtonVariant = "primary" | "secondary" | "outline" | "quiet" | "inverse" | "danger" | "dangerSolid" | "owed";

type ButtonProps = {
  variant?: ButtonVariant;
  size?: "md" | "lg" | "xl";
  icon?: IconName;
  full?: boolean;
  href?: string;
  // A file to save (e.g. a PDF): a plain link, not page navigation
  download?: boolean;
  disabled?: boolean;
  // Shows a spinner over the label; the label stays so the width doesn't jump
  loading?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  className?: string;
  children?: ReactNode;
};

export function Button({ variant, size, icon, full, href, download, disabled, loading, type = "button", onClick, className, children }: ButtonProps) {
  const classes = cn(kotilaButtonVariants({ variant, size, full }), className);
  const content = (
    <>
      {icon ? <Icon name={icon} size={size === "xl" ? 22 : 18} strokeWidth={2.4} /> : null}
      {children}
      {loading ? (
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-foreground/40 text-white" aria-hidden>
          {/* A lone spinner keeps spinning under reduced motion: frozen, it would look broken */}
          <Icon name="sync" size={14} className="animate-spin" />
        </span>
      ) : null}
    </>
  );
  if (href && download) {
    return (
      <a href={href} download className={classes} aria-disabled={disabled || undefined} onClick={onClick}>
        {content}
      </a>
    );
  }
  if (href) {
    return (
      <Link href={href} className={classes} aria-disabled={disabled || undefined} onClick={onClick}>
        {content}
      </Link>
    );
  }
  return (
    <ButtonBase type={type} className={classes} disabled={disabled} aria-busy={loading || undefined} onClick={onClick}>
      {content}
    </ButtonBase>
  );
}
```

- [ ] **Step 2: IconButton**

In `src/components/kotila/icon-button.tsx` replace the `className={cn(…)}` block with:

```tsx
        className={cn(
          "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-background p-0 text-foreground outline-none transition-[background-color,border-color,box-shadow,transform] duration-200 ease-out-strong hover-fine:bg-muted focus-visible:ring-3 focus-visible:ring-ring/15 active:scale-96 disabled:pointer-events-none disabled:border-transparent disabled:bg-surface-disabled disabled:text-fg-disabled",
          variant === "ghost" && "border-transparent bg-transparent hover-fine:bg-secondary/70",
          size === "lg" && "size-14",
        )}
```

- [ ] **Step 3: Tag and StatusChip**

Replace `src/components/kotila/tag.tsx` with:

```tsx
// Small pill label; tone carries meaning; `quiet` is the table form: grey chip, coloured dot
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/utils/cn";

export type TagTone = "neutral" | "success" | "warning" | "alert" | "deep" | "closed";

// Tinted fill with text of the same hue
const TONES: Record<TagTone, string> = {
  neutral: "bg-secondary text-foreground",
  success: "bg-success-bg text-success-fg",
  warning: "bg-warning-bg text-warning-fg",
  alert: "bg-danger-bg text-danger",
  deep: "bg-info-bg text-info-fg",
  closed: "bg-secondary text-fg-secondary",
};

// The dot that carries the colour on a quiet chip
const DOTS: Record<TagTone, string> = {
  neutral: "bg-fg-disabled",
  success: "bg-success-mark",
  warning: "bg-warning-mark",
  alert: "bg-danger",
  deep: "bg-info-fg",
  closed: "bg-fg-disabled",
};

type TagProps = { tone?: TagTone; dot?: boolean; quiet?: boolean; title?: string; children: ReactNode };

export function Tag({ tone = "neutral", dot, quiet, title, children }: TagProps) {
  return (
    <Badge title={title} className={cn("h-6 gap-1.5 rounded-full border-0 px-2.5 py-0 text-label font-medium", quiet ? "bg-secondary text-foreground" : TONES[tone])}>
      {dot || quiet ? <span className={cn("size-1.5 rounded-full", quiet ? DOTS[tone] : "bg-current")} aria-hidden /> : null}
      {children}
    </Badge>
  );
}
```

In `src/components/kotila/status-chip.tsx` add a `quiet` pass-through:

```tsx
// Stage of a Set as a tag: Brooding · day 6
import { Tag, type TagTone } from "@/components/kotila/tag";
import { SET_STATUS_LABEL } from "@/constants/set-status-labels";
import type { SetStatus } from "@/types/set-status";

// Brooding = amber, growing = green, selling = blue, closed = grey
const TONE: Record<SetStatus, TagTone> = { brooding: "warning", growing: "success", selling: "deep", closed: "closed" };

export function StatusChip({ status, day, quiet }: { status: SetStatus; day?: number; quiet?: boolean }) {
  const label = SET_STATUS_LABEL[status];
  return (
    <Tag tone={TONE[status]} quiet={quiet}>
      {day === undefined ? label : `${label} · day ${day}`}
    </Tag>
  );
}
```

- [ ] **Step 4: RoleBadge, Delta, SyncStatus**

`src/components/kotila/role-badge.tsx`, replace `TONES` and the Badge classes:

```tsx
const TONES: Record<Role, string> = {
  owner: "bg-primary text-primary-foreground",
  manager: "bg-accent text-accent-foreground",
  recorder: "bg-secondary text-foreground",
};
```
and `className={cn("h-5 rounded-full border-0 px-2 py-0 text-caption font-medium", TONES[role])}`.

`src/components/kotila/delta.tsx`, replace the chip's class block with:

```tsx
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-full px-2 text-caption font-medium tabular-nums whitespace-nowrap",
        direction === "flat" && "bg-secondary text-fg-secondary",
        direction !== "flat" && resolved === "good" && "bg-success-bg text-success-fg",
        direction !== "flat" && resolved === "bad" && "bg-danger-bg text-danger",
      )}
```
and the focus wrapper's class to `"inline-flex rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/15"`.

`src/components/kotila/sync-status.tsx`, replace `TONES` and the button classes:

```tsx
const TONES: Record<SyncState, { box: string; dot: string }> = {
  synced: { box: "bg-success-bg text-success-fg", dot: "bg-success-mark" },
  syncing: { box: "bg-secondary text-foreground", dot: "" },
  offline: { box: "bg-warning-bg text-warning-fg", dot: "bg-warning-mark" },
  conflict: { box: "bg-danger-bg text-danger", dot: "bg-danger" },
  rejected: { box: "bg-danger-bg text-danger", dot: "bg-danger" },
};
```
```tsx
        className={cn(
          "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-transparent pr-3.5 pl-3 text-label font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/15",
          TONES[state].box,
          block && "min-h-11 w-full px-3",
        )}
```

- [ ] **Step 5: PanelAction and SetActionLink**

`src/components/kotila/panel-action.tsx`:

```tsx
const classes = "text-label font-medium whitespace-nowrap text-brand-deep underline-offset-3 no-underline hover-fine:underline";
```
and `const tone = onDeep ? "text-background hover-fine:text-background/80" : "";`

`src/components/kotila/set-action-link.tsx`:

```tsx
// A big ink button for one Set (log today, weigh), or a quiet white one once it's done
import Link from "next/link";
import { Icon } from "@/svgs/icon";
import { cn } from "@/utils/cn";

type SetActionLinkProps = { href: string; title: string; detail: string; done?: boolean };

export function SetActionLink({ href, title, detail, done }: SetActionLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "flex h-19 items-center gap-3.5 rounded-xl pr-4.5 pl-5 no-underline outline-none focus-visible:ring-3 focus-visible:ring-ring/15",
        done ? "border border-border bg-background text-foreground hover-fine:bg-muted" : "bg-primary text-primary-foreground hover-fine:bg-primary/90",
      )}
    >
      <span className="flex grow flex-col gap-0.5">
        <strong className="text-title-6 font-bold">{title}</strong>
        <span className={cn("font-reading text-caption", done ? "text-fg-secondary" : "text-background/80")}>{detail}</span>
      </span>
      <span className={cn("flex size-11 items-center justify-center rounded-full", done ? "bg-success-bg text-success-fg" : "bg-white/20")}>
        <Icon name={done ? "check" : "chevron-right"} />
      </span>
    </Link>
  );
}
```

- [ ] **Step 6: Remove `transition-all` from the five shadcn files**

Run:

```bash
cd /Users/melvin/Developer/kotila/farm-record
sed -i '' 's/\btransition-all\b/transition-[background-color,border-color,color,box-shadow,transform]/g' src/components/ui/badge.tsx src/components/ui/button.tsx src/components/ui/toggle.tsx src/components/ui/tabs.tsx src/components/ui/sidebar.tsx
grep -c "transition-all" src/components/ui/*.tsx | grep -v ":0" || echo "none left"
```
Expected: `none left`.

- [ ] **Step 7: Update the sign-in colour the accessibility test waits for**

`e2e/a11y.spec.ts` line 19: `rgb(61, 122, 18)` becomes `rgb(31, 31, 31)` and the comment on line 16 ends "…then fades to ink".

- [ ] **Step 8: Verify**

Run: `pnpm lint && pnpm typecheck && pnpm test`
Expected: pass.

Run: `node scripts/audit-design.mjs src/components/kotila/button.tsx src/components/kotila/icon-button.tsx src/components/kotila/tag.tsx src/components/kotila/status-chip.tsx src/components/kotila/role-badge.tsx src/components/kotila/delta.tsx src/components/kotila/sync-status.tsx src/components/kotila/panel-action.tsx src/components/kotila/set-action-link.tsx | head -3`
Expected: `Errors: 0`.

- [ ] **Step 9: Commit**

```bash
git add src/components/kotila src/components/ui e2e/a11y.spec.ts
git commit -m "feat: ink pill buttons, tinted status chips and quiet table chips

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 4: Fields

Read guide §6.3 (forms) first.

**Files:**
- Modify: `src/components/kotila/fields/input-classes.ts`, `field-label.tsx`, `field-message.tsx`, `select.tsx`, `date-input.tsx`, `checkbox.tsx`, `password-input.tsx`, `cell-input.tsx`, `src/components/kotila/choice-label.tsx`, `stepper.tsx`, `segmented.tsx`, `chip-group.tsx`, `attribution-tile.tsx`, `linked-amounts.tsx`

**Interfaces:**
- Produces: `inputClasses`, `calculatedPillClasses`, `affixClasses` (same names, new look). No prop changes.

- [ ] **Step 1: Shared input look**

`src/components/kotila/fields/input-classes.ts`:

```ts
// Shared look for Kotila inputs: 48px on phones, 40px from md up, hairline border, ink ring on focus
export const inputClasses =
  "h-auto min-h-12 w-full min-w-0 rounded-lg border border-input bg-background px-3 py-1 font-sans text-body font-normal text-foreground tabular-nums shadow-none outline-none placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:ring-3 focus-visible:ring-foreground/10 read-only:bg-surface-subtle read-only:text-fg-secondary disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-fg-disabled aria-invalid:border-danger-border aria-invalid:bg-danger-bg aria-invalid:ring-0 md:min-h-10 md:text-body-dense";

// Pill that marks a value worked out from the other two
export const calculatedPillClasses =
  "pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full bg-secondary px-2 py-0.5 text-caption font-medium text-fg-secondary";

// Unit or currency sign sitting inside an input
export const affixClasses = "pointer-events-none absolute inset-y-0 flex items-center text-label font-medium text-fg-secondary";
```

- [ ] **Step 2: Label, message, choice label**

`src/components/kotila/fields/field-label.tsx`:

```tsx
// Field label with a red * when required, or an "Optional" chip
import type { ReactNode } from "react";

type FieldLabelProps = {
  children: ReactNode;
  htmlFor?: string;
  id?: string;
  required?: boolean;
  optional?: boolean;
};

export function FieldLabel({ children, htmlFor, id, required, optional }: FieldLabelProps) {
  const Tag = htmlFor ? "label" : "span";
  return (
    <Tag htmlFor={htmlFor} id={id} className="inline-flex items-center gap-1.5 text-label font-medium text-foreground">
      {children}
      {required ? (
        <span className="text-caption text-required" aria-hidden>
          *
        </span>
      ) : null}
      {optional ? <span className="rounded-full bg-border px-1.5 py-0.5 font-reading text-caption font-normal text-fg-secondary">Optional</span> : null}
    </Tag>
  );
}
```

`src/components/kotila/fields/field-message.tsx`:

```tsx
// One line under a field: the error if there is one, otherwise the hint
import type { ReactNode } from "react";
import { Icon } from "@/svgs/icon";

export function FieldMessage({ error, hint, id }: { error?: ReactNode; hint?: ReactNode; id?: string }) {
  if (error) {
    return (
      <div id={id} role="alert" className="flex items-center gap-1.5 font-reading text-caption font-medium text-danger animate-in fade-in slide-in-from-top-1 duration-200 ease-out-strong">
        <Icon name="alert" size={14} />
        {error}
      </div>
    );
  }
  if (hint) return <div id={id} className="font-reading text-caption text-fg-secondary">{hint}</div>;
  return null;
}
```

`src/components/kotila/choice-label.tsx`: the span becomes `className="inline-flex items-center gap-1.5 text-label font-medium text-foreground"` and the optional marker becomes `<span className="rounded-full bg-border px-1.5 py-0.5 font-reading text-caption font-normal text-fg-secondary">Optional</span>`.

Also in `src/components/kotila/fields/field.tsx` change the outer `gap-2` to `gap-1.5` (label sits 4px over the input, guide §6.3).

- [ ] **Step 3: Select, DateInput, Checkbox, PasswordInput, CellInput**

`fields/select.tsx`: trigger class → `cn(inputClasses, "w-full justify-between pr-3 text-left data-placeholder:text-muted-foreground [&_svg:not([class*='size-'])]:size-4")`; `SelectContent` class → `"rounded-xl bg-popover p-1 shadow-float ring-0"`; `SelectItem` class → `"min-h-11 rounded-lg px-2 text-label text-foreground data-highlighted:bg-surface-hover md:min-h-9"`.

`fields/date-input.tsx`: trigger class → `cn(inputClasses, "flex cursor-pointer items-center justify-between gap-3 text-left data-popup-open:border-foreground data-popup-open:ring-3 data-popup-open:ring-foreground/10", !value && "text-muted-foreground")`; the icon class → `"shrink-0 text-fg-secondary"`; `PopoverContent` class → `"w-auto rounded-xl bg-popover p-2 shadow-float ring-0"`.

`fields/checkbox.tsx`: label class → `"inline-flex min-h-11 cursor-pointer items-center gap-3 text-label font-medium text-foreground"`; checkbox class → `"size-5 rounded-sm border border-input bg-background focus-visible:ring-3 focus-visible:ring-ring/15 data-checked:border-foreground data-checked:bg-foreground data-checked:text-background"`.

`fields/password-input.tsx` line 43 (the eye button): its class becomes `"absolute inset-y-0 right-1 my-auto flex size-10 cursor-pointer items-center justify-center rounded-full text-fg-secondary outline-none hover-fine:bg-muted focus-visible:ring-3 focus-visible:ring-ring/15"`.

`fields/cell-input.tsx` line 10: `"h-11 min-h-11 px-3 text-base"` → `"h-11 min-h-11 px-3"`; line 14 caption: `"text-caption font-semibold text-ink-muted sm:hidden"` → `"font-reading text-caption text-fg-secondary sm:hidden"`.

- [ ] **Step 4: Stepper**

In `src/components/kotila/stepper.tsx` replace:

```ts
const buttonClasses =
  "flex size-18 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-background text-foreground outline-none hover-fine:bg-muted focus-visible:ring-3 focus-visible:ring-ring/15 active:scale-96 disabled:pointer-events-none disabled:border-transparent disabled:bg-surface-disabled disabled:text-fg-disabled";
```
label span → `className="text-label font-medium text-foreground"`; the raise button's extra classes → `"border-primary bg-primary text-primary-foreground hover-fine:bg-primary/90"`; the `output` classes →

```tsx
          className={cn(
            "flex h-18 min-w-0 grow items-center justify-center gap-2 rounded-xl border border-border bg-surface-subtle text-title-3 font-bold text-foreground tabular-nums",
            md && "h-14 rounded-lg text-title-5",
            isAlert && "border-danger-border bg-danger-bg text-danger",
          )}
```
unit span → `"text-label font-medium text-fg-secondary"`; hint → `"font-reading text-caption text-fg-secondary"`; `md && "size-14 rounded-md"` on both buttons → `md && "size-14 rounded-lg"`.

- [ ] **Step 5: Segmented and ChipGroup**

`segmented.tsx` ToggleGroup class → `"grid w-full auto-cols-fr grid-flow-col gap-0.5 rounded-full bg-secondary p-1"`; item class →

```
"h-auto min-h-11 rounded-full border-0 bg-transparent px-3.5 text-label font-medium text-fg-secondary hover-fine:text-foreground focus-visible:ring-3 focus-visible:ring-ring/15 data-pressed:bg-background data-pressed:text-foreground data-pressed:shadow-soft-sm data-pressed:hover-fine:text-foreground"
```

`chip-group.tsx` item class →

```
cn(
  "h-auto min-h-11 gap-1.5 rounded-full border border-border bg-background px-4 text-label font-medium text-foreground hover-fine:bg-muted focus-visible:ring-3 focus-visible:ring-ring/15 data-pressed:border-foreground data-pressed:bg-foreground data-pressed:text-background data-pressed:hover-fine:bg-foreground/90",
  size === "sm" && "min-h-9 px-3",
)
```
hint div → `"font-reading text-caption text-fg-secondary"`.

- [ ] **Step 6: Attribution tiles and linked amounts**

`attribution-tile.tsx`:

```ts
export const tileClasses =
  "flex min-h-14 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border border-border bg-background px-4 py-2 text-left text-foreground outline-none hover-fine:bg-muted focus-visible:ring-3 focus-visible:ring-ring/15";
// A picked Set gets the green accent; picked overhead goes ink
export const pickedSetClasses = "border-brand bg-brand-soft shadow-selected";
export const pickedOverheadClasses = "border-foreground bg-surface-subtle shadow-selected";
export const checkedSetClasses = "data-checked:border-brand data-checked:bg-brand-soft data-checked:shadow-selected";
export const checkedOverheadClasses = "data-checked:border-foreground data-checked:bg-surface-subtle data-checked:shadow-selected";
```
`TileText`: strong → `"text-label font-medium"`, meta → `"font-reading text-caption text-fg-secondary"`.

`linked-amounts.tsx` line 67: `"col-span-full text-caption font-medium text-ink-muted"` → `"col-span-full font-reading text-caption text-fg-secondary"`.

- [ ] **Step 7: Verify and commit**

Run: `pnpm lint && pnpm typecheck && pnpm test && node scripts/audit-design.mjs src/components/kotila/fields src/components/kotila/stepper.tsx src/components/kotila/segmented.tsx src/components/kotila/chip-group.tsx src/components/kotila/attribution-tile.tsx src/components/kotila/linked-amounts.tsx src/components/kotila/choice-label.tsx | head -3`
Expected: all pass, `Errors: 0`.

```bash
git add src/components/kotila
git commit -m "feat: hairline inputs, pill segments and ink chips on every field

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 5: Panels, figures, notices, empty state, tooltip, hint, wordmark, people

Read guide §6.5 (cards), §6.9 (stats), §6.11 (empty, loading, error) and §13 (voice) first.

**Files:**
- Modify: `src/components/kotila/panel.tsx`, `figure.tsx`, `rows.tsx`, `notice.tsx`, `empty-state.tsx`, `tooltip.tsx`, `hint.tsx`, `wordmark.tsx`, `initials-avatar.tsx`, `person.tsx`, `src/components/ui/tooltip.tsx`, `src/components/ui/skeleton.tsx`

- [ ] **Step 1: Panel**

In `src/components/kotila/panel.tsx` replace the `Card` className block and the title/subtitle classes:

```tsx
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-card p-4 text-foreground shadow-none ring-0 sm:p-5",
        variant === "sunken" && "rounded-2xl border-border-soft bg-surface-subtle",
        variant === "raised" && "rounded-lg",
        deep && "rounded-2xl border-transparent bg-foreground p-5 text-background sm:p-6",
        flush && "gap-0 overflow-hidden p-0",
        className,
      )}
```
Title: `<h2 className={cn("m-0 font-sans font-bold text-balance", headline ? "text-title-5" : "text-title-6")}>`. Subtitle: `<p className={cn("m-0 font-reading text-body-dense", deep ? "text-background/70" : "text-fg-secondary")}>`. Hint on deep: `className={deep ? "text-background/70 hover-fine:text-background" : undefined}`. The flush header padding becomes `"px-4 pt-4 pb-3 sm:px-5"`. Update the top comment: `// Flat white card with a hairline; `headline` titles state a finding, `deep` is the ink banner for the growth chart`.

- [ ] **Step 2: Figure and Rows**

`src/components/kotila/figure.tsx`:

```tsx
// A step smaller on phones, so big naira figures fit two to a row
const VALUE_SIZE = {
  sm: "text-body font-bold",
  md: "text-title-6 font-bold sm:text-title-5",
  lg: "text-title-5 font-bold sm:text-title-4",
  xl: "text-title-4 font-bold sm:text-title-3",
};

const VALUE_TONE = { alert: "text-danger", owed: "text-warning-fg", ondeep: "text-background", standard: "text-warning-mark" };
```
`muted` → `tone === "ondeep" || tone === "standard" ? "text-background/70" : "text-fg-secondary"`; the label span → `"flex items-center gap-1 text-label font-medium"`; the value → `cn("text-foreground tabular-nums", VALUE_SIZE[size], tone && VALUE_TONE[tone])`; the sub/delta row → `"flex flex-wrap items-center gap-1.5 font-reading text-caption"`.

`src/components/kotila/rows.tsx`: row → `"flex items-baseline justify-between gap-4 border-t border-border-soft py-2.5 text-body-dense text-foreground first:border-t-0"`, total → `"mt-0.5 border-t border-foreground pt-3 first:border-t"`, label total → `"font-bold"`, sub → `"block font-reading text-caption text-fg-secondary"`, value → `"text-right text-body-dense font-medium text-foreground tabular-nums"`, total value → `"text-body font-bold"`, tones → `text-danger` / `text-warning-fg`.

- [ ] **Step 3: Notice**

Replace `TONES` in `src/components/kotila/notice.tsx`:

```tsx
const TONES: Record<NoticeTone, { box: string; icon: string; title: string; text: string; glyph: IconName }> = {
  neutral: { box: "border-border bg-card", icon: "bg-secondary text-foreground", title: "text-foreground", text: "text-fg-secondary", glyph: "info" },
  warning: { box: "border-warning-border bg-warning-bg", icon: "bg-warning-border text-warning-fg", title: "text-warning-fg", text: "text-warning-fg", glyph: "alert" },
  alert: { box: "border-danger-border bg-danger-bg", icon: "bg-danger-border text-danger", title: "text-danger", text: "text-danger", glyph: "alert" },
  success: { box: "border-success-border bg-success-bg", icon: "bg-success-border text-success-fg", title: "text-success-fg", text: "text-success-fg", glyph: "check" },
  owed: { box: "border-warning-border bg-warning-bg", icon: "bg-warning-border text-warning-fg", title: "text-warning-fg", text: "text-warning-fg", glyph: "naira" },
};
```
Alert class → `cn("flex flex-wrap items-start gap-3.5 rounded-lg border px-4 py-3.5 sm:flex-nowrap", compact && "rounded-lg px-3 py-2.5", t.box)`; title → `cn("text-label font-bold", t.title)`; body → `cn("font-reading text-body-dense text-pretty", t.text, compact && "pt-0.5")`.

- [ ] **Step 4: EmptyState**

```tsx
// What an empty section is for, and the one action that fills it
import type { ReactNode } from "react";
import { Button } from "@/components/kotila/button";
import { Icon } from "@/svgs/icon";
import type { IconName } from "@/svgs/icon-paths";
import { isActionObject, type ActionObject, type ActionProp } from "@/types/action";

type EmptyStateProps = {
  title: string;
  icon?: IconName;
  action?: ActionProp<ActionObject & { icon?: IconName }>;
  children?: ReactNode;
};

export function EmptyState({ title, icon = "note", action, children }: EmptyStateProps) {
  const actionNode = isActionObject(action) ? (
    <Button variant="primary" icon={action.icon ?? "plus"} href={action.href} onClick={action.onClick}>
      {action.label}
    </Button>
  ) : (
    action
  );
  return (
    <div className="flex max-w-140 flex-col items-start gap-3 rounded-2xl border border-dashed border-border bg-card p-8">
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-foreground">
        <Icon name={icon} size={24} />
      </span>
      <h3 className="m-0 font-display text-page-title font-normal text-balance text-foreground">{title}</h3>
      {children ? <p className="m-0 max-w-115 font-reading text-body-dense text-pretty text-fg-secondary">{children}</p> : null}
      {actionNode}
    </div>
  );
}
```

- [ ] **Step 5: Tooltip, Hint, Skeleton**

`src/components/kotila/tooltip.tsx` content class → `"max-w-xs rounded-sm bg-overlay-ink px-2 py-1 font-reading text-caption font-medium text-white duration-150"`.

`src/components/ui/tooltip.tsx`: in the Popup class replace `rounded-md bg-foreground px-3 py-1.5 text-xs text-background` with `rounded-sm bg-overlay-ink px-2 py-1 text-xs text-white`, and in the Arrow replace `bg-foreground fill-foreground` with `bg-overlay-ink fill-overlay-ink`.

`src/components/kotila/hint.tsx`: `bubble` → `"max-w-xs rounded-sm border-0 bg-overlay-ink px-2 py-1 font-reading text-caption font-medium text-white shadow-none ring-0"`; trigger class → `cn("relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 align-middle text-fg-secondary outline-none before:absolute before:-inset-2.5 hover-fine:text-foreground focus-visible:ring-3 focus-visible:ring-ring/15", className)`.

`src/components/ui/skeleton.tsx` class → `"motion-safe:animate-pulse rounded-md bg-muted"`.

- [ ] **Step 6: Wordmark, avatar, person**

`src/components/kotila/wordmark.tsx`:

```tsx
// "Kotila Farms": Kotila in ink, Farms in the brand green
export function Wordmark() {
  return (
    <span className="font-sans text-title-6 leading-none font-bold text-foreground">
      Kotila <span className="font-normal text-brand">Farms</span>
    </span>
  );
}
```

`src/components/kotila/initials-avatar.tsx`: `SIZES` → `{ sm: "size-7 text-caption", md: "size-10 text-label", lg: "size-13 text-title-6" }`; fallback class → `"bg-secondary font-sans font-medium text-foreground"`.

`src/components/kotila/person.tsx`: name → `"text-label font-medium text-foreground"`; line → `"font-reading text-caption text-fg-secondary"`.

- [ ] **Step 7: Verify and commit**

Run: `pnpm lint && pnpm typecheck && pnpm test && node scripts/audit-design.mjs src/components/kotila/panel.tsx src/components/kotila/figure.tsx src/components/kotila/rows.tsx src/components/kotila/notice.tsx src/components/kotila/empty-state.tsx src/components/kotila/tooltip.tsx src/components/kotila/hint.tsx src/components/kotila/wordmark.tsx src/components/kotila/initials-avatar.tsx src/components/kotila/person.tsx src/components/ui/tooltip.tsx src/components/ui/skeleton.tsx | head -3`
Expected: pass, `Errors: 0`. `pnpm test` includes `hint-messages.test.ts`; it must still pass.

```bash
git add src/components/kotila src/components/ui
git commit -m "feat: flat hairline panels, sans figures, tinted notices and the serif empty-state title

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 6: Pill tabs and Console tables

Read guide §6.4 (tabs) and §6.8 (data tables) first.

**Files:**
- Modify: `src/components/kotila/tabs.tsx`, `src/components/kotila/table/ledger-classes.ts`, `ledger-skeleton-rows.tsx`, `src/components/kotila/ledger-table.tsx`, `src/components/kotila/table/table-toolbar.tsx`, `table-search.tsx`, `table-filter-popover.tsx`, `no-matches-row.tsx`, `frozen-column-fade.tsx`

**Interfaces:**
- Produces: `Tabs` keeps `{ items, active, onChange }`. `HEAD_CELL`, `EDGE`, `PINNED`, `ALIGN` keep their names.

- [ ] **Step 1: Pill tabs on Base UI**

Replace `src/components/kotila/tabs.tsx`:

```tsx
"use client";
// Pill tabs for switching views inside a page, with optional counts; the row scrolls sideways on phones
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { toOption } from "@/types/option";
import { cn } from "@/utils/cn";

type TabItem = string | { value: string; label: string; count?: number };

type TabsProps = { items: TabItem[]; active?: string; onChange?: (value: string) => void };

export function Tabs({ items, active, onChange }: TabsProps) {
  return (
    <TabsPrimitive.Root value={active} onValueChange={(v) => onChange?.(String(v))} className="min-w-0">
      <TabsPrimitive.List className="flex w-full gap-1 overflow-x-auto scrollbar-none py-0.5">
        {items.map((item) => {
          const opt = toOption(typeof item === "string" ? item : { value: item.value, label: item.label });
          const itemCount = typeof item === "string" ? undefined : item.count;
          return (
            <TabsPrimitive.Tab
              key={opt.value}
              value={opt.value}
              className={cn(
                "inline-flex h-10 flex-none items-center gap-2 rounded-full px-4 text-label font-medium whitespace-nowrap text-fg-secondary outline-none",
                "hover-fine:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/15",
                "data-active:bg-foreground data-active:text-background data-active:hover-fine:bg-foreground",
              )}
            >
              {opt.label}
              {itemCount !== undefined ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-surface-selected px-1.5 text-small font-medium tabular-nums in-data-active:bg-background/20 in-data-active:text-background">{itemCount}</span>
              ) : null}
            </TabsPrimitive.Tab>
          );
        })}
      </TabsPrimitive.List>
    </TabsPrimitive.Root>
  );
}
```

Check: `grep -rn "components/ui/tabs" src --include=*.tsx` — if nothing else imports the shadcn tabs, leave the file in place (it stays close to upstream) but note it in the final report.

- [ ] **Step 2: Table classes**

`src/components/kotila/table/ledger-classes.ts`:

```ts
// Shared cell classes for LedgerTable: alignment, edge padding, the pinned first column
export const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;

// Wider padding on the outer edges lines the table up with its panel
export const EDGE = "first:pl-5 last:pr-5";

// The first column stays put while the rest scroll sideways
export const PINNED = "sticky left-0";

// Header cells: quiet fill, sentence case, no uppercase
export const HEAD_CELL = "h-auto bg-surface-subtle px-4 py-2.5 text-label font-medium whitespace-nowrap text-fg-secondary shadow-table-header";
```

`ledger-skeleton-rows.tsx`: row class → `"border-b border-border-soft last:border-b-0 hover:bg-transparent"`; `Skeleton` class → `cn("inline-block h-4 rounded-sm bg-surface-selected", …)`.

- [ ] **Step 3: LedgerTable**

In `src/components/kotila/ledger-table.tsx` make these exact replacements:
- line 44 `"w-full border-collapse text-body text-ink tabular-nums"` → `"w-full border-collapse text-label text-foreground tabular-nums"`
- line 45 `"outline-none focus-visible:shadow-focus"` → `"outline-none focus-visible:ring-3 focus-visible:ring-ring/15"`
- line 49 `"border-b border-line hover:bg-transparent"` → `"border-b border-border-soft hover:bg-transparent"`
- line 67 `"border-t-[1.5px] border-ink bg-transparent font-extrabold"` → `"border-t border-foreground bg-transparent font-bold"`
- line 70 `"bg-surface px-4 py-3.5"` → `"bg-card px-4 py-3"`
- line 78 `"… from-ink/6 to-transparent"` → `"… from-foreground/6 to-transparent"`

Then open `src/components/kotila/table/ledger-body-row.tsx` and replace its row classes so a row is `border-b border-border-soft last:border-b-0 hover-fine:bg-surface-hover data-[selected=true]:bg-surface-selected` and a cell is `px-4 py-3`. Replace any `text-ink*` with `text-foreground` / `text-fg-secondary`, `text-[…px]` with `text-label` or `text-caption`, `font-semibold` with `font-medium`, `hover:` with `hover-fine:`.

In `table-toolbar.tsx`, `table-search.tsx`, `table-filter-popover.tsx`, `no-matches-row.tsx`, `frozen-column-fade.tsx`: same substitutions, plus `rounded-md|rounded-[…]` on inputs → `rounded-full` (the search box is a pill: `h-10 rounded-full border border-border bg-background pl-9 pr-3 text-label`), popover panels → `rounded-xl bg-popover p-1 shadow-float ring-0`, filter rows → `min-h-9 rounded-lg px-2 text-label data-highlighted:bg-surface-hover`.

- [ ] **Step 4: Verify and commit**

Run: `pnpm lint && pnpm typecheck && pnpm test && node scripts/audit-design.mjs src/components/kotila/tabs.tsx src/components/kotila/ledger-table.tsx src/components/kotila/table | head -3`
Expected: pass, `Errors: 0`, and the `uppercase` info line is gone.

```bash
git add src/components/kotila
git commit -m "feat: pill tabs and quiet Console tables

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 7: Overlays — sheet, dialog, popover, select, menus

Read guide §6.6 (overlays) first.

**Files:**
- Modify: `src/components/kotila/sheet.tsx`, `src/components/ui/dialog.tsx`, `src/components/ui/popover.tsx`, `src/components/ui/select.tsx`

**Interfaces:**
- Produces: `Sheet` keeps `{ title, description, open, variant, wide, onClose, footer, children }` and adds `onBack?: () => void` (shows the round back button; used by `StepFlow` in Task 8).

- [ ] **Step 1: Sheet as form modal and bottom sheet**

Replace `src/components/kotila/sheet.tsx`:

```tsx
"use client";
// Form modal on desktop, bottom sheet on phones (unless `variant` says otherwise); closes on Escape or the backdrop
import { useRef, type ReactNode } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Dialog, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { IconButton } from "@/components/kotila/icon-button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/utils/cn";

type SheetProps = {
  title: ReactNode;
  description?: ReactNode;
  open?: boolean;
  variant?: "modal" | "sheet";
  wide?: boolean;
  // Shows a round back button before the title (step flows)
  onBack?: () => void;
  onClose?: () => void;
  footer?: ReactNode;
  children?: ReactNode;
};

export function Sheet({ title, description, open = true, variant, wide, onBack, onClose, footer, children }: SheetProps) {
  const phone = useMediaQuery("(max-width: 639px)");
  const sheet = (variant ?? (phone ? "sheet" : "modal")) === "sheet";
  // Focus the panel itself on open, so the close button's tooltip doesn't pop up
  const popupRef = useRef<HTMLDivElement>(null);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose?.()}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Popup
          ref={popupRef}
          initialFocus={popupRef}
          tabIndex={-1}
          className={cn(
            "fixed z-50 flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-hidden bg-popover text-foreground outline-none ring-1 ring-foreground/10 ease-out-strong data-open:animate-in data-open:duration-200 data-closed:animate-out data-closed:duration-150",
            sheet
              ? "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-3xl ease-drawer data-open:duration-300 data-open:slide-in-from-bottom data-closed:slide-out-to-bottom"
              : "top-1/2 left-1/2 max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-4xl sm:max-w-135 data-open:fade-in-0 data-open:zoom-in-95 data-closed:fade-out-0 data-closed:zoom-out-95",
            !sheet && wide && "sm:max-w-180",
          )}
        >
          {sheet ? <span className="mt-2.5 h-1 w-10 shrink-0 self-center rounded-full bg-border-strong" aria-hidden /> : null}
          <div className={cn("flex shrink-0 items-center justify-between gap-4 border-b border-border-soft px-6 py-4", sheet && "px-5 pt-3")}>
            {onBack ? <IconButton icon="chevron-left" label="Back" variant="ghost" onClick={onBack} tooltipPlacement="below" /> : null}
            <div className="min-w-0 grow">
              <DialogTitle className="m-0 font-sans text-title-6 font-medium text-balance">{title}</DialogTitle>
              {description ? <DialogDescription className="mt-1 font-reading text-body-dense text-fg-secondary">{description}</DialogDescription> : null}
            </div>
            <IconButton icon="x" label="Close" variant="ghost" onClick={onClose} tooltipPlacement="below" />
          </div>
          <div className={cn("flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5 scroll-thin", sheet && "px-5")}>{children}</div>
          {footer ? (
            <div className={cn("flex shrink-0 flex-wrap justify-end gap-3 border-t border-border-soft bg-surface-subtle px-6 py-4", sheet && "flex-col-reverse flex-nowrap px-5 pb-safe-bottom-6 *:w-full")}>
              {footer}
            </div>
          ) : null}
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}
```

Note `sm:max-w-135` is a spacing-scale value (540px) and `sm:max-w-180` is 720px, so no brackets are needed.

- [ ] **Step 2: Dialog overlay, confirmation dialog, footer**

In `src/components/ui/dialog.tsx`:
- `DialogOverlay` class → `"fixed inset-0 isolate z-50 bg-black/10 supports-backdrop-filter:backdrop-blur-xs ease-out-strong data-open:animate-in data-open:fade-in-0 data-open:duration-200 data-closed:animate-out data-closed:fade-out-0 data-closed:duration-150"`.
- `DialogContent` class: replace `duration-100` with `ease-out-strong data-open:duration-200 data-closed:duration-150` and `gap-4 … p-4 text-sm` stays.
- `DialogFooter` class → `"-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t border-border-soft bg-surface-subtle p-4 sm:flex-row sm:justify-end"`.
- `DialogTitle` class → `"font-sans text-title-6 leading-none font-medium"`.
- `DialogDescription` class: replace `text-sm text-muted-foreground` with `font-reading text-body-dense text-fg-secondary`, and `*:[a]:hover:text-foreground` with `*:[a]:hover-fine:text-foreground`.

- [ ] **Step 3: One floating surface for popover and select**

`src/components/ui/popover.tsx` Popup class: replace `gap-2.5 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100` with `gap-2.5 rounded-xl bg-popover p-2.5 text-sm text-popover-foreground shadow-float outline-hidden ease-out-strong data-open:duration-150 data-closed:duration-150`, and every `zoom-in-95` / `zoom-out-95` in that string with `zoom-in-98` / `zoom-out-98`.

`src/components/ui/select.tsx` Popup class (line 85): replace `rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10` with `rounded-xl bg-popover p-1 text-popover-foreground shadow-float`, and `duration-100` with `ease-out-strong data-open:duration-150 data-closed:duration-150`; the item class (around line 118) gets `min-h-9 rounded-lg px-2 text-label data-highlighted:bg-surface-hover` in place of its size, radius and highlight classes (read the line; keep the layout classes).

- [ ] **Step 4: Verify and commit**

Run: `pnpm lint && pnpm typecheck && pnpm test && node scripts/audit-design.mjs src/components/kotila/sheet.tsx src/components/ui/dialog.tsx src/components/ui/popover.tsx src/components/ui/select.tsx | head -3`
Expected: pass, `Errors: 0`.

Run the dev server (`pnpm dev` on a free port, e.g. `PORT=3100 pnpm dev`; Melvin holds :3000) and open `http://localhost:3100/dev/components?sheet=modal` then `?sheet=sheet`. The modal grows from 95% in 200ms and leaves in 150ms; the bottom sheet slides up. Close with Escape. Stop the server.

```bash
git add src/components/kotila/sheet.tsx src/components/ui
git commit -m "feat: solid form modals and bottom sheets, one floating surface for menus

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 8: Motion primitives — step flow, view swap, route progress, skeleton

Read guide §9.2 (modal flows), §9.3 (page transitions) and §10 (motion) first.

**Files:**
- Create: `src/components/kotila/step-flow/step-state.ts`, `step-state.test.ts`, `use-step-flow.ts`, `step-panel.tsx`, `step-flow.tsx`, `src/components/kotila/view-swap.tsx`, `src/components/layout/route-progress.tsx`, `content-skeleton.tsx`, `content-enter.tsx`, `src/app/(app)/loading.tsx`, `src/components/dev/step-flow-preview.tsx`
- Modify: `src/app/dev/components/page.tsx`

**Interfaces:**
- Produces: `moveTo(steps, current, next)`, `stepAfter(steps, step)`, `stepBefore(steps, step)`; `useStepFlow(steps, initial?)` → `{ step, direction, goTo, next, back, reset, isFirst, isLast }`; `<StepFlow title step direction onBack? onClose footer? wide? open?>`; `<ViewSwap viewKey className?>`; `<RouteProgress />`; `<ContentSkeleton />`; `<ContentEnter>` (wraps page content, used by Task 9).

- [ ] **Step 1: Write the failing step-state test**

`src/components/kotila/step-flow/step-state.test.ts`:

```ts
// Step maths for multi-step flows: direction follows the order of the steps
import { describe, expect, it } from "vitest";
import { moveTo, stepAfter, stepBefore } from "@/components/kotila/step-flow/step-state";

const STEPS = ["type", "details", "done"] as const;

describe("step state", () => {
  it("moves forward when the next step comes later", () => {
    expect(moveTo(STEPS, "type", "details")).toEqual({ step: "details", direction: "forward" });
  });
  it("moves back when the next step comes earlier", () => {
    expect(moveTo(STEPS, "done", "type")).toEqual({ step: "type", direction: "back" });
  });
  it("names the steps either side", () => {
    expect(stepAfter(STEPS, "type")).toBe("details");
    expect(stepAfter(STEPS, "done")).toBeUndefined();
    expect(stepBefore(STEPS, "details")).toBe("type");
    expect(stepBefore(STEPS, "type")).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `pnpm vitest run src/components/kotila/step-flow`
Expected: FAIL, module not found.

- [ ] **Step 3: Step state and hook**

`src/components/kotila/step-flow/step-state.ts`:

```ts
// Pure step maths for a multi-step flow: which step comes next and which way the panel moves
export type Direction = "forward" | "back";
export type StepState<S extends string> = { step: S; direction: Direction };

export function moveTo<S extends string>(steps: readonly S[], current: S, next: S): StepState<S> {
  return { step: next, direction: steps.indexOf(next) < steps.indexOf(current) ? "back" : "forward" };
}

export function stepAfter<S extends string>(steps: readonly S[], step: S): S | undefined {
  return steps[steps.indexOf(step) + 1];
}

export function stepBefore<S extends string>(steps: readonly S[], step: S): S | undefined {
  const i = steps.indexOf(step);
  return i > 0 ? steps[i - 1] : undefined;
}
```

`src/components/kotila/step-flow/use-step-flow.ts`:

```ts
"use client";
// State for a step flow: the current step, which way it moved, and next / back / reset. Pass a constant steps array.
import { useCallback, useState } from "react";
import { moveTo, stepAfter, stepBefore, type StepState } from "@/components/kotila/step-flow/step-state";

export function useStepFlow<S extends string>(steps: readonly S[], initial: S = steps[0]!) {
  const [state, setState] = useState<StepState<S>>({ step: initial, direction: "forward" });
  const goTo = useCallback((next: S) => setState((s) => moveTo(steps, s.step, next)), [steps]);
  const next = useCallback(() => setState((s) => {
    const n = stepAfter(steps, s.step);
    return n ? moveTo(steps, s.step, n) : s;
  }), [steps]);
  const back = useCallback(() => setState((s) => {
    const p = stepBefore(steps, s.step);
    return p ? moveTo(steps, s.step, p) : s;
  }), [steps]);
  // Call this when the flow opens, never when it closes
  const reset = useCallback(() => setState({ step: initial, direction: "forward" }), [initial]);
  return {
    step: state.step,
    direction: state.direction,
    goTo,
    next,
    back,
    reset,
    isFirst: stepBefore(steps, state.step) === undefined,
    isLast: stepAfter(steps, state.step) === undefined,
  };
}
```

- [ ] **Step 4: Run the test again**

Run: `pnpm vitest run src/components/kotila/step-flow`
Expected: PASS (3 tests).

- [ ] **Step 5: The step panel and the flow shell**

`src/components/kotila/step-flow/step-panel.tsx`:

```tsx
"use client";
// The one mounted step: slides 16px in the direction of travel with a fade, while the panel height follows the content
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Direction } from "@/components/kotila/step-flow/step-state";
import { cn } from "@/utils/cn";

type StepPanelProps = { step: string; direction: Direction; children: ReactNode; className?: string };

export function StepPanel({ step, direction, children, className }: StepPanelProps) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);

  // Measure the step's content; the wrapper animates to that height (auto until the first measurement)
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    setHeight(el.getBoundingClientRect().height);
    const watcher = new ResizeObserver(([entry]) => entry && setHeight(entry.contentRect.height));
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [step]);

  // Focus the new step's first field, or its heading (give headings tabIndex={-1})
  useEffect(() => {
    const target = inner.current?.querySelector<HTMLElement>("input, select, textarea, button, [tabindex]");
    target?.focus({ preventScroll: true });
  }, [step]);

  return (
    <div
      className={cn("h-(--step-height) overflow-hidden transition-height duration-300 ease-in-out-strong", className)}
      style={{ "--step-height": height === null ? "auto" : `${height}px` } as CSSProperties}
    >
      <div
        key={step}
        ref={inner}
        className={cn("animate-in fade-in duration-250 ease-out-strong motion-reduce:animate-none", direction === "forward" ? "slide-in-from-right-4" : "slide-in-from-left-4")}
      >
        {children}
      </div>
    </div>
  );
}
```

`src/components/kotila/step-flow/step-flow.tsx`:

```tsx
"use client";
// One shell for a whole multi-step task: back, the title (which is the progress), close; one mounted step; the primary action in the footer
import type { ReactNode } from "react";
import { Sheet } from "@/components/kotila/sheet";
import { StepPanel } from "@/components/kotila/step-flow/step-panel";
import type { Direction } from "@/components/kotila/step-flow/step-state";

type StepFlowProps = {
  title: ReactNode;
  description?: ReactNode;
  step: string;
  direction: Direction;
  open?: boolean;
  wide?: boolean;
  // Pass from the second step on; leave out on the first
  onBack?: () => void;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
};

export function StepFlow({ title, description, step, direction, open, wide, onBack, onClose, footer, children }: StepFlowProps) {
  return (
    <Sheet title={title} description={description} open={open} wide={wide} onBack={onBack} onClose={onClose} footer={footer}>
      <StepPanel step={step} direction={direction}>
        {children}
      </StepPanel>
    </Sheet>
  );
}
```

- [ ] **Step 6: View swap, route progress, skeleton, content enter, loading route**

`src/components/kotila/view-swap.tsx`:

```tsx
"use client";
// Fades one view out and the next in (tabs, segments): 10px up on enter, 6px up on exit, 240ms; instant under reduced motion
import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export function ViewSwap({ viewKey, children, className }: { viewKey: string; children: ReactNode; className?: string }) {
  const still = useReducedMotion();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={viewKey}
        className={className}
        initial={{ opacity: 0, y: still ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: still ? 0 : -6 }}
        transition={{ duration: still ? 0 : 0.24, ease: [0.23, 1, 0.32, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
```

`src/components/layout/route-progress.tsx`:

```tsx
// 2px ink bar along the top of the viewport while a route loads
export function RouteProgress() {
  return <div role="progressbar" aria-label="The page is loading" className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-foreground animate-progress motion-reduce:w-1/3" />;
}
```

`src/components/layout/content-skeleton.tsx`:

```tsx
// Placeholder drawn inside the real page frame while a route loads: a title and three cards
import { Skeleton } from "@/components/ui/skeleton";

export function ContentSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-56" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-3 rounded-lg border border-border p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-28" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
  );
}
```

`src/components/layout/content-enter.tsx`:

```tsx
"use client";
// New page content sharpens out of the skeleton; the very first paint is left alone
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

export function ContentEnter({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    first.current = false;
  }, []);
  return (
    <div key={pathname} className={first.current ? undefined : "animate-sharpen-in"}>
      {children}
    </div>
  );
}
```

`src/app/(app)/loading.tsx`:

```tsx
// Route-level fallback inside the app frame: the progress bar and a skeleton in the page's place
import { ContentSkeleton } from "@/components/layout/content-skeleton";
import { RouteProgress } from "@/components/layout/route-progress";

export default function Loading() {
  return (
    <>
      <RouteProgress />
      <ContentSkeleton />
    </>
  );
}
```

- [ ] **Step 7: Gallery demo**

`src/components/dev/step-flow-preview.tsx`:

```tsx
"use client";
// Dev preview: a three-step flow in one shell, the title as the progress
import { useState } from "react";
import { Button } from "@/components/kotila/button";
import { MoneyInput } from "@/components/kotila/fields/money-input";
import { TextInput } from "@/components/kotila/fields/text-input";
import { Segmented } from "@/components/kotila/segmented";
import { StepFlow } from "@/components/kotila/step-flow/step-flow";
import { useStepFlow } from "@/components/kotila/step-flow/use-step-flow";
import { PreviewSection } from "@/components/dev/preview-section";

const STEPS = ["type", "details", "done"] as const;
const TITLES = { type: "What kind of expense?", details: "Expense details", done: "Saved" } as const;

export function StepFlowPreview() {
  const [open, setOpen] = useState(false);
  const flow = useStepFlow(STEPS);
  const start = () => {
    flow.reset();
    setOpen(true);
  };
  return (
    <PreviewSection title="Step flow">
      <div className="flex gap-3">
        <Button onClick={start}>Open a three-step flow</Button>
      </div>
      {open ? (
        <StepFlow
          title={TITLES[flow.step]}
          step={flow.step}
          direction={flow.direction}
          onBack={flow.isFirst ? undefined : flow.back}
          onClose={() => setOpen(false)}
          footer={
            flow.isLast ? (
              <Button variant="primary" onClick={() => setOpen(false)}>Done</Button>
            ) : (
              <Button variant="primary" onClick={flow.next}>Continue</Button>
            )
          }
        >
          {flow.step === "type" ? <Segmented label="Type" options={["Feed", "Health", "Others"]} defaultValue="Others" /> : null}
          {flow.step === "details" ? (
            <div className="flex flex-col gap-4">
              <MoneyInput label="Amount" required />
              <TextInput label="What for" optional />
            </div>
          ) : null}
          {flow.step === "done" ? <p className="m-0 font-reading text-body-dense text-fg-secondary">Expense saved. This is only a preview.</p> : null}
        </StepFlow>
      ) : null}
    </PreviewSection>
  );
}
```

In `src/app/dev/components/page.tsx` import `StepFlowPreview` and render `<StepFlowPreview />` after `<SheetPreview … />`; change the `h1` class to `"m-0 font-display text-page-title font-normal"`. In `src/components/dev/preview-section.tsx` the `h2` becomes `"m-0 font-sans text-title-6 font-bold text-foreground"` and the section border `border-border-soft`.

- [ ] **Step 8: Verify and commit**

Run: `pnpm lint && pnpm typecheck && pnpm test && node scripts/audit-design.mjs src/components/kotila/step-flow src/components/kotila/view-swap.tsx src/components/layout/route-progress.tsx src/components/layout/content-skeleton.tsx src/components/layout/content-enter.tsx "src/app/(app)/loading.tsx" src/components/dev | head -3`
Expected: pass, `Errors: 0`.

Run `PORT=3100 pnpm dev`, open `/dev/components`, press "Open a three-step flow": the title changes per step, the panel grows and shrinks smoothly, the new step slides in 16px (from the right going forward, from the left on Back), Escape closes. Stop the server.

```bash
git add src/components/kotila/step-flow src/components/kotila/view-swap.tsx src/components/layout "src/app/(app)/loading.tsx" src/components/dev src/app/dev
git commit -m "feat: step flow shell, view swap, route progress and page skeleton

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 9: Shells — grey rail, white canvas, phone bars

Read guide §5.1 (Workspace shell), §5.3 (scrolling), §5.8 (responsive) and §9.6 (shortcuts) first.

**Files:**
- Create: `src/utils/rail/rail-state.ts`, `src/utils/rail/rail-state.test.ts`, `src/hooks/use-rail-collapsed.ts`
- Modify: `src/components/layout/app-shell.tsx`, `side-rail.tsx`, `top-bar.tsx`, `tab-bar.tsx`, `page-header.tsx`, `more-sheet.tsx`, `src/components/kotila/sync-status.tsx`, `src/app/globals.css` (remove the `glass` utility)
- Delete: `src/components/layout/phone-band.tsx`

**Interfaces:**
- Produces: `useRailCollapsed()` → `{ collapsed: boolean; toggle(): void }`; `SideRail` gains `action?: { label: string; href: string; icon?: IconName }`; `SyncStatus` gains `compact?: boolean` (marker only).

- [ ] **Step 1: Failing test for the remembered rail state**

`src/utils/rail/rail-state.test.ts`:

```ts
// The rail remembers open or collapsed on this device, and copes with storage that throws
import { describe, expect, it } from "vitest";
import { RAIL_KEY, readRailCollapsed, writeRailCollapsed } from "@/utils/rail/rail-state";

function fakeStore() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

describe("rail state", () => {
  it("starts open", () => {
    expect(readRailCollapsed(fakeStore())).toBe(false);
    expect(readRailCollapsed(undefined)).toBe(false);
  });
  it("remembers collapsed and open", () => {
    const store = fakeStore();
    writeRailCollapsed(store, true);
    expect(store.getItem(RAIL_KEY)).toBe("collapsed");
    expect(readRailCollapsed(store)).toBe(true);
    writeRailCollapsed(store, false);
    expect(readRailCollapsed(store)).toBe(false);
  });
  it("treats a throwing store as open", () => {
    const broken = { getItem: () => { throw new Error("private mode"); }, setItem: () => { throw new Error("private mode"); } };
    expect(readRailCollapsed(broken)).toBe(false);
    expect(() => writeRailCollapsed(broken, true)).not.toThrow();
  });
});
```

Run: `pnpm vitest run src/utils/rail` → FAIL, module not found.

- [ ] **Step 2: Rail state and hook**

`src/utils/rail/rail-state.ts`:

```ts
// Remembered open or collapsed state of the desktop rail; a store that throws (private mode) means open
export const RAIL_KEY = "kotila.rail";

type Store = Pick<Storage, "getItem" | "setItem">;

export function readRailCollapsed(store: Store | undefined): boolean {
  try {
    return store?.getItem(RAIL_KEY) === "collapsed";
  } catch {
    return false;
  }
}

export function writeRailCollapsed(store: Store | undefined, collapsed: boolean): void {
  try {
    store?.setItem(RAIL_KEY, collapsed ? "collapsed" : "open");
  } catch {
    return;
  }
}
```

`src/hooks/use-rail-collapsed.ts`:

```ts
"use client";
// Desktop rail open or collapsed, remembered on this device; ⌘B / Ctrl+B toggles it outside text fields
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { readRailCollapsed, writeRailCollapsed } from "@/utils/rail/rail-state";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
}

export function useRailCollapsed() {
  const collapsed = useSyncExternalStore(subscribe, () => readRailCollapsed(window.localStorage), () => false);
  const toggle = useCallback(() => {
    writeRailCollapsed(window.localStorage, !readRailCollapsed(window.localStorage));
    listeners.forEach((listener) => listener());
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "b" && !isTyping(e.target)) {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);
  return { collapsed, toggle };
}
```

Run: `pnpm vitest run src/utils/rail` → PASS (3 tests).

- [ ] **Step 3: SyncStatus compact form**

In `src/components/kotila/sync-status.tsx` add `compact?: boolean` to the props type and destructure it. Render: when `compact`, the button class gets `"size-10 justify-center p-0"` instead of `pr-3.5 pl-3` and the text span becomes `<span className="sr-only">{text}</span>`:

```tsx
        className={cn(
          "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-transparent text-label font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/15",
          compact ? "size-10 justify-center p-0" : "pr-3.5 pl-3",
          TONES[state].box,
          block && !compact && "min-h-11 w-full px-3",
        )}
      >
        {marker}
        <span className={compact ? "sr-only" : undefined}>{text}</span>
```

- [ ] **Step 4: The rail**

Replace `src/components/layout/side-rail.tsx`:

```tsx
"use client";
// Desktop side rail: wordmark, role-filtered nav as pills with badges, the main action, sync status, settings and the signed-in person. Collapses to icons.
import Link from "next/link";
import { Button } from "@/components/kotila/button";
import { Person } from "@/components/kotila/person";
import { SyncStatus } from "@/components/kotila/sync-status";
import { Tooltip } from "@/components/kotila/tooltip";
import { Wordmark } from "@/components/kotila/wordmark";
import { useRailCollapsed } from "@/hooks/use-rail-collapsed";
import { KotilaIcon } from "@/svgs/kotila-icon";
import { Icon } from "@/svgs/icon";
import type { IconName } from "@/svgs/icon-paths";
import type { NavItem } from "@/types/nav";
import type { Role } from "@/types/role";
import type { SyncSummary } from "@/types/sync-state";
import { cn } from "@/utils/cn";

type SyncWithAction = SyncSummary & { onClick?: () => void };
type Badge = number | { count: number; title: string };

type SideRailProps = {
  items: NavItem[];
  active?: string;
  badges?: Record<string, Badge>;
  user?: { name: string; role: Role };
  sync?: SyncWithAction;
  settingsHref?: string;
  // The one main action at the foot of the rail
  action?: { label: string; href: string; icon?: IconName };
};

const itemClasses =
  "relative flex h-11 w-full items-center gap-3 rounded-full p-3 text-label font-medium text-foreground no-underline outline-none hover-fine:bg-white focus-visible:ring-3 focus-visible:ring-ring/15 aria-[current=page]:bg-white";

function RailItem({ href, icon, label, current, badge, collapsed }: { href: string; icon: IconName; label: string; current: boolean; badge?: Badge; collapsed: boolean }) {
  const count = typeof badge === "object" ? badge.count : badge;
  const title = typeof badge === "object" ? badge.title : undefined;
  const link = (
    <Link href={href} aria-current={current ? "page" : undefined} aria-label={collapsed ? label : undefined} className={cn(itemClasses, collapsed && "justify-center")}>
      <Icon name={icon} size={20} />
      {collapsed ? null : label}
      {count && !collapsed ? (
        <span title={title} className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-warning-bg px-1.5 text-small font-medium text-warning-fg tabular-nums">
          {count}
        </span>
      ) : null}
      {count && collapsed ? <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-attention" aria-hidden /> : null}
    </Link>
  );
  if (!collapsed) return link;
  return <Tooltip label={title ? `${label} · ${title}` : label}>{link}</Tooltip>;
}

export function SideRail({ items, active, badges = {}, user, sync, settingsHref = "/settings", action }: SideRailProps) {
  const { collapsed, toggle } = useRailCollapsed();
  const visible = items.filter((it) => !it.roles || !user || it.roles.includes(user.role));
  return (
    <nav aria-label="Main" className={cn("flex h-full flex-col bg-sidebar px-3 py-7.5 shadow-md transition-width duration-200 ease-out-strong", collapsed ? "w-20" : "w-65")}>
      <div className={cn("flex items-center gap-2.5 px-2", collapsed && "justify-center px-0")}>
        <KotilaIcon className="w-9 shrink-0" title="Kotila Farms" />
        {collapsed ? null : <Wordmark />}
      </div>
      <div className="mt-10 flex flex-col gap-0.5">
        {visible.map((it) => (
          <RailItem key={it.id} href={it.href} icon={it.icon} label={it.label} current={active === it.id} badge={badges[it.id]} collapsed={collapsed} />
        ))}
      </div>
      <div className="mt-auto flex flex-col gap-2">
        {action ? (
          <Button variant="inverse" icon={action.icon} href={action.href} full className={collapsed ? "px-0" : undefined}>
            {collapsed ? <span className="sr-only">{action.label}</span> : action.label}
          </Button>
        ) : null}
        {sync ? <SyncStatus variant={collapsed ? "pill" : "block"} compact={collapsed} {...sync} /> : null}
        <Tooltip label={collapsed ? "Open the menu (⌘B)" : "Collapse the menu (⌘B)"}>
          <button type="button" onClick={toggle} aria-keyshortcuts="Meta+B Control+B" aria-label={collapsed ? "Open the menu" : "Collapse the menu"} className={cn(itemClasses, collapsed && "justify-center")}>
            <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={20} />
            {collapsed ? null : "Collapse menu"}
          </button>
        </Tooltip>
        <RailItem href={settingsHref} icon="settings" label="Settings" current={active === "settings"} collapsed={collapsed} />
        {user ? (
          <Link
            href="/profile"
            aria-label={`Your profile: ${user.name}`}
            aria-current={active === "profile" ? "page" : undefined}
            className={cn("flex rounded-full p-1.5 outline-none hover-fine:bg-white focus-visible:ring-3 focus-visible:ring-ring/15 aria-[current=page]:bg-white", collapsed && "justify-center")}
          >
            <Person name={user.name} role={user.role} hideText={collapsed} />
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
```

- [ ] **Step 5: App shell scroll model and phone frame**

In `src/components/layout/app-shell.tsx`:
- remove the `PhoneBand` import and `<PhoneBand … />` line; import `ContentEnter` from `@/components/layout/content-enter`;
- outer div → `className={cn("relative flex min-h-dvh bg-background", !phoneOnly && "lg:h-dvh lg:overflow-hidden")}`;
- rail wrapper → `<div className="hidden h-full shrink-0 lg:block">` and pass `action={can.seeMoney(user.role) ? { label: "Add an expense", href: "/expenses?add=1", icon: "plus" } : undefined}`;
- content column → `className={cn("relative flex min-w-0 grow flex-col", phoneOnly && "mx-auto w-full max-w-120")}`;
- top bar wrapper → `className={cn("fixed inset-x-0 top-0 z-30", phoneOnly ? "mx-auto max-w-120" : "lg:hidden")}`;
- main → `className={cn("relative flex min-h-0 flex-col gap-4 px-4 pt-20 pb-28", !phoneOnly && "lg:flex-1 lg:gap-6 lg:overflow-y-auto lg:px-8 lg:pt-8 lg:pb-8 lg:scroll-thin")}` with `<ContentEnter>{children}</ContentEnter>` inside;
- tab bar wrapper → `className={cn("fixed inset-x-0 bottom-0 z-30", phoneOnly ? "mx-auto max-w-120" : "lg:hidden")}`.
- top comment → `// App frame: grey rail and a white canvas that scrolls inside on desktop; white top bar and tab bar on phones (recorders always get the phone frame)`.

- [ ] **Step 6: Top bar, tab bar, page header, More sheet**

`top-bar.tsx`: header → `"flex h-14 items-center gap-2.5 border-b border-border bg-background pr-2 pl-3.5"`; back link → `"inline-flex size-11 items-center justify-center rounded-full text-foreground outline-none hover-fine:bg-muted focus-visible:ring-3 focus-visible:ring-ring/15"`; title → `"min-w-0 grow truncate font-sans text-label font-bold text-foreground"`; avatar button → `"flex size-11 cursor-pointer items-center justify-center rounded-full bg-secondary font-sans text-label font-medium text-foreground outline-none hover-fine:bg-surface-selected focus-visible:ring-3 focus-visible:ring-ring/15"`. Comment: `// Phone top bar: back or logo, page title, sync status, account`.

`tab-bar.tsx`:

```ts
const itemClasses =
  "flex h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-full border-0 bg-transparent text-caption font-medium text-fg-secondary no-underline outline-none focus-visible:ring-3 focus-visible:ring-ring/15 aria-[current=page]:bg-secondary aria-[current=page]:text-foreground";
```
nav → `"grid auto-cols-fr grid-flow-col items-center gap-1 border-t border-border bg-background px-2 pt-1.5 pb-safe-bottom-3"`; the primary span → `"flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft-lg"`. Comment: `// Phone tab bar: white with a hairline; a `primary` item shows as a round ink button; items without href are buttons`.

`page-header.tsx`:

```tsx
// Page title with an optional line above it and actions on the right
import type { ReactNode } from "react";

type PageHeaderProps = { title: ReactNode; eyebrow?: ReactNode; actions?: ReactNode };

export function PageHeader({ title, eyebrow, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow ? <span className="font-reading text-caption text-fg-secondary">{eyebrow}</span> : null}
        <h1 className="m-0 font-display text-page-title font-normal text-balance text-foreground">{title}</h1>
      </div>
      {/* Phones: two or more buttons stack full width, the main one (last) on top */}
      {actions ? <div className="flex flex-wrap items-center gap-3 max-sm:has-[>:nth-child(2)]:w-full max-sm:has-[>:nth-child(2)]:flex-col-reverse max-sm:has-[>:nth-child(2)]:items-stretch max-sm:has-[>:nth-child(2)]:gap-2 max-sm:has-[>:nth-child(2)]:*:w-full">{actions}</div> : null}
    </header>
  );
}
```

`more-sheet.tsx` row class → `"flex min-h-14 items-center gap-4 rounded-xl px-3 text-body font-medium text-foreground no-underline outline-none hover-fine:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/15"`; chevron class → `"ml-auto text-fg-disabled"`.

Delete `src/components/layout/phone-band.tsx` (`git rm`). In `src/app/globals.css` remove the `@utility glass { … }` block and add, next to `transition-height`:

```css
/* The rail's width follows its collapsed state */
@utility transition-width {
  transition-property: width;
}
```
and add `.transition-width` to the reduced-motion override list at the end of the file. Run `grep -rn "PhoneBand\|\"glass\"\| glass " src` and expect nothing (`bg-glass` as a colour alias may remain in screens; that is fine).

- [ ] **Step 7: Verify**

Run: `pnpm lint && pnpm typecheck && pnpm test && node scripts/audit-design.mjs src/components/layout src/hooks/use-rail-collapsed.ts src/utils/rail | head -3`
Expected: pass, `Errors: 0`.

If Docker is available: `docker compose up -d db && pnpm test:e2e e2e/shell.spec.ts e2e/a11y.spec.ts`. Expected: pass. Paste any failure.

Run `PORT=3100 pnpm dev` and check at 1280px: grey rail with no border, white active pill, ⌘B collapses it and the state survives a reload, the page itself does not scroll (only the content). At 390px: white top and bottom bars, no green band. Stop the server.

- [ ] **Step 8: Commit**

```bash
git add -A src/components/layout src/components/kotila/sync-status.tsx src/hooks/use-rail-collapsed.ts src/utils/rail src/app/globals.css
git commit -m "feat: grey collapsible rail, white canvas that scrolls inside, white phone bars

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 10: Showcase — sign-in, invite and offline pages

Read guide §5.7 (Showcase) first.

**Files:**
- Modify: `src/app/(auth)/layout.tsx`, `src/components/auth/brand-panel.tsx`, `sign-in-form.tsx`, `accept-invite-form.tsx`, `sign-in-screen.tsx`, `offline-sign-in.tsx`, `accept-invite.tsx`, `src/app/~offline/page.tsx`

- [ ] **Step 1: Layout and brand header**

`src/app/(auth)/layout.tsx`:

```tsx
// Signed-out pages: a soft ground, the brand header and one frosted card; signed-in people go straight to Today
import { redirect } from "next/navigation";
import { BrandPanel } from "@/components/auth/brand-panel";
import { getSessionUser } from "@/server/auth";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  if (await getSessionUser()) redirect("/today");
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-surface-page px-4 py-10">
      <BrandPanel />
      <main className="w-full max-w-md rounded-3xl border border-border bg-white/80 p-6 shadow-float backdrop-blur-card sm:p-8">{children}</main>
      <p className="m-0 flex items-center gap-2 font-reading text-caption text-fg-secondary">
        <span className="size-2 rounded-full bg-brand" aria-hidden />
        Kotila Farms Ltd · internal use
      </p>
    </div>
  );
}
```

`src/components/auth/brand-panel.tsx`:

```tsx
// Brand header above the sign-in card: the mark, the wordmark and one line about what this is
import { Wordmark } from "@/components/kotila/wordmark";
import { KotilaIcon } from "@/svgs/kotila-icon";

export function BrandPanel() {
  return (
    <header className="flex flex-col items-center gap-3 text-center">
      <KotilaIcon className="w-12" title="Kotila Farms" />
      <Wordmark />
      <p className="m-0 max-w-sm font-reading text-body-dense text-fg-secondary">The farm’s books, kept every day.</p>
    </header>
  );
}
```

- [ ] **Step 2: Form text**

`sign-in-form.tsx`: line 53 h2 → `"m-0 font-display text-page-title font-normal text-balance"`; line 54 → `"m-0 font-reading text-body-dense text-fg-secondary"`; line 76 button → `"cursor-pointer text-label font-medium text-brand-deep underline-offset-3 hover-fine:underline"`; line 86 → `"h-px bg-border-soft"`; line 87 → `"m-0 font-reading text-body-dense text-fg-secondary"`.

`accept-invite-form.tsx`: line 41 h2 → `"m-0 font-display text-page-title font-normal text-balance"`; line 44 → `"m-0 font-reading text-body-dense text-fg-secondary"`.

In `sign-in-screen.tsx`, `offline-sign-in.tsx` and `accept-invite.tsx`, apply the same substitutions wherever they appear: `text-ink` → `text-foreground`, `text-ink-muted|text-ink-2` → `text-fg-secondary`, `text-green-700|text-green-800` → `text-brand-deep`, `hover:` → `hover-fine:`, `font-semibold` → `font-medium`, `text-[…px]` → `text-label` (or `text-caption` under 14px), `rounded-[…]` → `rounded-xl`, `bg-green-50` → `bg-brand-soft`, `border-line` → `border-border`.

`src/app/~offline/page.tsx` main → `"flex min-h-dvh items-center justify-center bg-surface-page p-6"`.

- [ ] **Step 3: Verify and commit**

Run: `pnpm lint && pnpm typecheck && pnpm test && node scripts/audit-design.mjs "src/app/(auth)" src/components/auth "src/app/~offline" | head -3`
Expected: pass, `Errors: 0`.

Run `PORT=3100 pnpm dev`, open `/sign-in` at 390px and 1280px: a centred frosted card on an off-white ground, one ink pill button. Stop the server.

```bash
git add "src/app/(auth)" src/components/auth "src/app/~offline"
git commit -m "feat: sign-in, invite and offline pages as one frosted card on a soft ground

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 11: Charts on tokens

Read guide §8.6 (visual encodings) first.

**Files:**
- Modify: `src/components/kotila/charts/growth-chart-theme.ts`, `growth-legend.tsx`, `sparkline.tsx`, `bar-list.tsx`, `price-chart.tsx`

- [ ] **Step 1: Growth chart theme**

Replace `CHART_THEMES` in `growth-chart-theme.ts`:

```ts
// Ink for the Set's own line, a quiet grey for the standard, the warning tint for the late zone, red only for the gap
export const CHART_THEMES: Record<"deep" | "light", ChartTheme> = {
  deep: {
    grid: "stroke-white/10", axis: "stroke-white/30", label: "fill-white/70", text: "fill-white", ground: "fill-foreground",
    zone: "fill-white/5", actualStroke: "stroke-white", actualFill: "fill-white", gapStroke: "stroke-danger-on-dark",
    gapText: "fill-danger-on-dark", gapSub: "fill-white/70", band: "fill-white/10", standard: "stroke-white/50",
    today: "stroke-white/40", calloutBox: "fill-white", calloutTitle: "fill-foreground", calloutSub: "fill-fg-secondary",
  },
  light: {
    grid: "stroke-border-soft", axis: "stroke-border", label: "fill-fg-secondary", text: "fill-foreground", ground: "fill-white",
    zone: "fill-warning-bg", actualStroke: "stroke-foreground", actualFill: "fill-foreground", gapStroke: "stroke-danger",
    gapText: "fill-danger", gapSub: "fill-danger", band: "fill-chart-1/50", standard: "stroke-fg-disabled",
    today: "stroke-fg-disabled", calloutBox: "fill-foreground", calloutTitle: "fill-white", calloutSub: "fill-white/70",
  },
};
```

- [ ] **Step 2: Legend, sparkline, bars, price chart**

`growth-legend.tsx`: open it; every swatch that carries a hex (class or `style`) takes a class instead: the Set's line → `bg-foreground` (deep: `bg-white`), the standard → `bg-fg-disabled` (deep: `bg-white/50`), the band → `bg-chart-1`, the gap → `bg-danger`. Text → `font-reading text-caption text-fg-secondary` (deep: `text-white/70`).

`sparkline.tsx`: `fill-alert` → `fill-danger`, `fill-green-600` → `fill-foreground`, `stroke-green-600` → `stroke-foreground`. Comment: `// Small trend line in ink; the endpoint is the emphasis, red when the latest move is bad`.

`bar-list.tsx`: the bar's `style={{ width: … }}` becomes `style={{ "--bar": `${Math.round((it.value / max) * 100)}%` } as CSSProperties}` with class `w-(--bar)` (import `type CSSProperties` from react); `bg-green-600` → `bg-foreground`, `bg-bar-soft` → `bg-chart-1`, any `text-ink*` → `text-foreground` / `text-fg-secondary`, `font-semibold|font-extrabold` → `font-medium|font-bold`.

`price-chart.tsx`: green strokes and fills → `stroke-foreground` / `fill-foreground`; yellow or orange → `stroke-warning-mark` / `fill-warning-mark`; `alert` → `danger`; `line*` → `border*`; bracket text sizes → `text-caption`; `font-semibold` → `font-medium`.

- [ ] **Step 3: Verify and commit**

Run: `pnpm lint && pnpm typecheck && pnpm test && node scripts/audit-design.mjs src/components/kotila/charts | head -3`
Expected: pass, `Errors: 0`. Open `/dev/components` and check the growth chart in both panels still reads: ink line, grey standard, amber late zone.

```bash
git add src/components/kotila/charts
git commit -m "feat: greyscale charts with ink for the Set and red only for the gap

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 12: Sweep, screenshots, docs and the report

**Files:**
- Modify: anything left in `src/components/kotila`, `src/components/ui`, `src/components/layout` with an audit error; `src/components/ui/{input,textarea,checkbox,toggle,button}.tsx` (faded disabled states); `docs/08-design-system.md`; `AGENTS.md`
- Create: `e2e/screenshots.spec.ts`

- [ ] **Step 1: Zero errors in the shared folders**

Run: `node scripts/audit-design.mjs src/components/kotila src/components/ui src/components/layout --examples 50`
Fix every error it lists in those folders with the same substitutions as the tasks above (tokens for colours, type steps for bracket sizes, `font-medium`/`font-bold` for 600, `hover-fine:`). In shadcn files keep the structure and only change the offending classes: `ring-[3px]` → `ring-3`, `p-[3px]` → `p-0.75`, `rounded-[2px]` → `rounded-xs`, `text-[0.8rem]` → `text-caption`, `disabled:opacity-50` → `disabled:bg-surface-disabled disabled:text-fg-disabled`. Repeat until `Errors: 0`.

Then: `node scripts/audit-design.mjs src/components/kotila src/components/ui src/components/layout | sed -n '1,30p'` and list the remaining warnings. Fix `disabled-opacity`, `plain-hover` and `loading-text` warnings in these folders; explain any other warning left in the report.

- [ ] **Step 2: Screenshot spec**

`e2e/screenshots.spec.ts`:

```ts
// Screenshots of the key screens at phone and laptop widths; runs only with SCREENSHOTS=1
import { test } from "@playwright/test";
import { E2E } from "./e2e-env";
import { signIn } from "./helpers";

const OUT = process.env.SCREENSHOTS_DIR ?? "/private/tmp/claude-501/-Users-melvin-Developer-kotila-farm-record/ca2a49e4-9ef9-439b-beec-b37f9f8d3e27/scratchpad/screens";
const SIZES = [{ name: "phone", width: 375, height: 812 }, { name: "laptop", width: 1280, height: 800 }];
const PAGES = ["/sign-in", "/today", "/sets", "/expenses?add=1", "/sales"];

test.skip(process.env.SCREENSHOTS !== "1", "set SCREENSHOTS=1 to take screenshots");

for (const size of SIZES) {
  test(`screens at ${size.name}`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto("/sign-in");
    await page.screenshot({ path: `${OUT}/sign-in-${size.name}.png`, fullPage: true });
    await signIn(page, E2E.owner.email, E2E.owner.password);
    for (const path of PAGES.slice(1)) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await page.screenshot({ path: `${OUT}/${path.replace(/[/?=]/g, "-").replace(/^-/, "")}-${size.name}.png`, fullPage: true });
    }
  });
}
```

Run: `docker compose up -d db && SCREENSHOTS=1 pnpm test:e2e e2e/screenshots.spec.ts`
Then open each PNG with the Read tool and check against the spec: ink pills, hairline cards, grey rail, white phone bars, serif page titles, no green fills except status and the wordmark. Fix what is wrong in the shared components (not in screens) and re-run. If Docker is not available, say so in the report and skip this step.

- [ ] **Step 3: Full checks**

Run: `pnpm lint && pnpm typecheck && pnpm test && pnpm build 2>&1 | tail -3`
Expected: all pass. If the database is up: `pnpm test:e2e` (all specs). Paste failures.

Run: `pnpm design:audit | head -12` and compare with the baseline from Task 1.

- [ ] **Step 4: Docs and change log**

`docs/08-design-system.md`: add a first section after the title:

```md
## Monochrome system (December 2026)

The app now follows the `monochrome-ui-system` skill in Refine mode. The decisions (fonts, ink, accent, radius, modes) live in `DESIGN.md` at the repo root; the rules live in the skill's style guide. In short: tokens only, pills for controls, flat hairline cards, near-black primary, green only as the accent and for the growing status, weights 400/500/700, `hover-fine:` for hover, dialogs 200/150ms, step switches 16px + fade. Check with `pnpm design:audit`. The sections below describe the original 2026 port and stay for history; where they disagree (glass bars, green primary buttons, 14px+ radii), `DESIGN.md` wins.
```

`AGENTS.md`: add a change-log entry at the top in the usual format. Agent: Claude Code (Fable 5.1). Task: revamp project 1 (foundation). Summary in 1–3 lines. Files: the folders touched. Packages: `motion@<version> (added)`. Migrations: none. Follow-ups: screens still carry old aliases (counts per folder from the audit), strict audit mode is switched on at the end of project 4, `components/ui/tabs.tsx` is unused.

- [ ] **Step 5: Commit and report**

```bash
git add -A src e2e docs AGENTS.md
git commit -m "feat: finish the monochrome foundation sweep, screenshots spec and docs

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

Report to Melvin in plain English: what changed (tokens, components, shells, motion), the audit counts before → after (whole `src`, and the three shared folders), which checks ran and their results, what the screenshots showed, and what is left for projects 2 to 4. Do not push.

---

## Self-review notes

- **Spec coverage.** §1 values → Task 1 (DESIGN.md) and Task 2 (fonts, ink, accent, radius). §2 screen types → Tasks 6 (Console tables), 9 (Workspace shells), 10 (Showcase). §3 tokens → Task 2. §4 components → Tasks 3 to 7 and 11 (charts). §5 shells → Task 9. §6 motion → Task 2 (global 200ms transition, easings, keyframes), Task 7 (dialog 200/150, popover 150), Task 8 (step flow, view swap, route progress, sharpen-in), Task 9 (rail width 200ms). §7 states → Task 5 (skeleton gated), Task 8 (loading route), Task 12 (loading-text warnings). §9 checks → Tasks 1 and 12. Packages → Task 1.
- **Type consistency.** `StepFlow` takes `step: string` and `direction: Direction` from `step-state.ts`; `useStepFlow` returns `step`, `direction`, `isFirst`, `isLast`, `next`, `back`, `reset` and the demo uses exactly those. `Sheet` gains `onBack` in Task 7 before `StepFlow` uses it in Task 8. `SideRail`'s `action` prop and `SyncStatus`'s `compact` prop are both added in Task 9. `Button` gains `inverse` in Task 3 before the rail uses it in Task 9. `TYPE.pageTitle` is `font-normal` because Instrument Serif ships only a regular weight.
- **Known limits.** The audit script is regex-based; shadcn's `has-data-[…]` and `group-data-[…]` variants are false positives, so Task 1 adds them to the script's skip list. `components/ui/sidebar.tsx` is unused and only loses `transition-all`.
