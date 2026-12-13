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

Rules in short: tokens only (no raw colours, palette classes, bracket values or inline styles; a bracket value is allowed only for `calc()`/`clamp()` with viewport or container units, such as the chart tooltip's clamp, and for grid templates), weights 400/500/700, `hover-fine:` for hover fills, dialogs 200/150ms, step switches 16px + fade in 250ms, never `transition-all`. Check with `pnpm design:audit`. `pnpm design:audit:strict` fails on any error outside the legacy list in `scripts/design-audit-legacy.txt`: new or touched files must pass, and when you clean a listed file, remove its line (the list may only shrink). Charts: greys only, tooltips on hover and focus, unknown is "—" (see `docs/08-design-system.md` › Charts). Decisions and the five-project programme: `docs/superpowers/specs/2026-12-12-web-foundation-monochrome-design.md`.

Touch targets: inputs keep the repo's 56px (phones) / 44px (laptops) minimums rather than the guide's 48/40, per `AGENTS.md`'s accessibility rule. Relax this only by changing both this line and the components together.
