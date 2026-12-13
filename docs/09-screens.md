# Screens

Each screen has a design in `design/screens/<File>.dc.html`. Those files are design-canvas sources: read the markup for layout, copy and component use, and the `renderVals()` block at the bottom for the exact example data. They are not app code — rebuild them with the real components and live data.

| Route | Design file | Roles | Data (API) |
| --- | --- | --- | --- |
| `/sign-in` | Main (desktop), SignInPhone (phone, offline state) | public | NextAuth |
| `/invite/[token]` | SetPassword | public | `POST /api/invites/accept` |
| `/today` (owner/manager) | Dashboard | O M | `/api/today` |
| `/today` (recorder, phone) | DashboardPhone | R | `/api/today` (no money) |
| `/log/[setId]/[date]` | DailyLog | O M R | `/api/sets/:id/logs` |
| `/weigh/[setId]` | WeightSample | O M R | `/api/sets/:id/weights` |
| Add an expense (step flow, opened by `/expenses?add=1[&type=][&set=]`, Quick actions, Today, Feed and Health) | ExpenseQuickAdd (form step only; the Feed / Health / Others picker comes first) | O M | `POST /api/sync` (`expense.create`, `feedPurchase.create`, `ingredientPurchase.create`, `healthRecord.create`, `vetVisit.create`) |
| `/sets` | SetsList | O M | `/api/sets` |
| `/sets/[id]` | SetDetail | O M | `/api/sets/:id` + tabs |
| Edit history sheet (any record) | RecordHistory | O M | `/api/audit` |
| `/feed` (`?view=` stock, purchases, prices) | Feed | O M | `/api/feed/*` |
| Feed purchase (a step of Add an expense) | FeedPurchase | O M | `POST /api/sync` (`feedPurchase.create`) |
| `/health` (`?view=` schedule, medicine, vet-visits) | Health | O M | `/api/sets/:id/vaccines`, `/api/health`, `/api/health/vet-visits` |
| `/sales` (`?view=` all, owed, or a Set such as `set4`) | Sales | O M | `/api/sales`, `/api/sales/outstanding` |
| New sale sheet (also `/sales?new=1`) | NewSale | O M | `POST /api/sales` |
| `/sales/buyers/[id]` | Buyer | O M | `/api/buyers/:id` |
| `/expenses` | Expenses | O M | `/api/expenses` |
| `/finance` (cash + P&L) | Finance | O (M: cash, P&L) | `/api/finance/cash`, `/api/finance/pnl` |
| `/finance/capital` | Capital | O | `/api/finance/capital`, `/api/finance/loans` |
| `/reports` (Overview) | none (built from the reports spec: summary line, Sets at a glance, Deaths by week, Money in and out by month, growth, feed price) | O M | `/api/reports/overview` |
| `/reports/set?ids=` | SetReport | O M | `/api/reports/set` (+ PDF) |
| `/reports/weekly` | WeeklyReview | O M | `/api/reports/weekly` |
| `/reports/compare` | CompareSets | O M | `/api/reports/compare` |
| `/settings/*` | Settings | O (M partial) | `/api/users`, `/api/settings/*` |

## Navigation

The lists live in `src/constants/nav.ts` (rail groups and tab bars) and `src/constants/quick-actions.ts` (Quick actions). Roles filter both; `route-access.ts` still decides what a role may open.

| Piece | Laptop (rail) | Phone |
| --- | --- | --- |
| Sections | Grouped rail: Today; **Quick access** (Daily log, Expenses, Health, Sales); **Farm** (Sets, Feed, Weights); **Money** (Finance, Reports). Group names are small captions, or hairlines when the rail is collapsed. All ten fit at 1280×800 with no scrolling. | Tab bar. Owners and managers: Today, Log, Quick actions, Sales, More. Recorders: Today, Log, Quick actions, Weigh, History. |
| Quick actions | "Quick actions" button at the foot of the rail opens a small menu. | The raised ink button in the middle of the tab bar opens a bottom sheet with 56px rows. |
| What Quick actions holds | Log today, Add an expense, Medicine or vaccine, Vet visit, New sale (`/sales?new=1`), Weigh birds. Recorders get Log today and Weigh birds. | Same list. |
| Everything else | Settings and your profile at the rail foot, under the sync status. | **More** sheet: the sections not in the tab bar, in the rail's groups, then Settings and your profile. |
| Where you are | The current section is highlighted in the rail. | The top bar shows the section's name. A nested page shows a back chevron to its parent (for example `/sales/buyers` → "Back to Sales", `/log/[setId]/[date]` → the Set's log list, `/profile` → Today). Top-level pages and Settings tabs show the logo instead. Rules: `src/utils/nav/back-href.ts`, `section-title.ts`. |

**Section views.** Health (Schedule, Medicine, Vet visits), Feed (Stock, Purchases, Prices) and Sales (All sales, Owed, one per Set) show their views as one pill tab strip (`SectionTabs`). The view is kept in the URL as `?view=`, so a link opens the right view; the first view leaves the URL bare. Switching views doesn't load the page again and works with no signal. Each view has its own loading, empty and error state, and one primary action in the page header. Reports, Finance and Settings use the same tab strip, but their tabs are separate pages.

**Reports Overview.** `/reports` opens on the Overview (tabs: Overview, Weekly review, Set report, Compare Sets). From the top: one summary sentence; **Sets at a glance** (a ledger table on laptops, tappable rows on phones; mortality carries a "4 more than last week" chip only when both weeks have a log); then **Deaths by week** beside **Money in and out by month**, and **Growth against the standard** beside **Price per bag**, two to a row on laptops and stacked on phones. A panel with nothing to show is left out. Loading shows the same panels with placeholders; an error shows a notice with Try again; a farm with no Sets shows "No Sets yet" and, for owners and managers, Start a new Set. Recorders are sent to Today.

## Acceptance criteria that matter most

- **Daily log:** deaths stepper is first; live bird count updates as it changes; cause optional; saving works offline and confirms instantly; a skipped day shows "Set N has no log for <day>" with a fill-in action; completing a normal day takes under 60 seconds on a phone.
- **Weight sample:** average, uniformity (±10%), gap to breed standard and bird count update as each weight is typed; below 10 birds shows a warning, never blocks.
- **Add an expense:** opens on three tiles, Feed, Health and Others; the title shows where you are ("Add an expense" → "Feed purchase", "Ingredients", "Medicine or vaccine", "Vet visit" or "Other expense"); Back returns to the tiles. Feed has "Feed bags | Ingredients" on top, Health has "Medicine or vaccine | Vet visit". The Feed and Health pages open it straight on their form, with no tiles. Every form saves with no signal.
- **Expenses (Others):** cannot save without a Set or "Farm overhead"; never lists Feed, Medicine and vaccines or Vet visits; "what for" is optional (blank saves the category name); capital item and receipt sit under More details.
- **Required fields:** only what the record or the money needs; everything else says "Optional", and the less-used fields sit under More details.
- **Feed purchase:** bags, price per bag and total — any two calculate the third; none can be blank; supplier, bag weight and transport (its own line) are optional, under More details.
- **Health:** a vet visit needs who it was for (a Set or the whole farm), the day and the vet's name; why they came, what they found and the cost are optional. A treatment saves with no reason.
- **Sales:** birds × price = total (any two → third); paid and balance always both shown; outstanding balances banner is the first thing an owner sees when anything is unpaid; buyer page shows average price per bird vs the bulk rate.
- **Set detail:** growth chart with ±5% standard band, today marker, "hard to recover" zone from day 28, projection to day 35 stating the gap.
- **Feed:** run-out warning from stock ÷ recent daily use; price-per-bag trend with the latest change called out.
- **Finance:** cash position = money in − money out since the last reconciliation; loans show gross interest, withholding tax and net as three lines; borrowing capacity against the cap in Settings.
- **Compare Sets:** dropdown per Set, minimum two; a Set picked in one list is removed from the others; "Add a Set" adds another dropdown until all are used; lists after the second can be removed; table columns, "Best" column and findings follow the picks; running Sets compare mortality "so far" and show "—" for sale-dependent metrics.
- **Weekly review:** 3–6 short points per active Set, each ending in an action; one line when nothing is wrong; every number comes from `utils/metrics`.
- **Edit history:** every record's history sheet shows who, when, field, old (struck) → new, and the reason.
- **Roles:** navigation and actions a role can't use are hidden; the API refuses them anyway.
