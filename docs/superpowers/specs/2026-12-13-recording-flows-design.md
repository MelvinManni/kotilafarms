# Recording flows — design spec (revamp project 3 of 5)

Date: 2026-12-13. Programme: `docs/superpowers/specs/2026-12-12-web-foundation-monochrome-design.md` (project 1, built). Melvin asked for the whole programme to be built without further approval gates ("build everything"), so the decisions below are mine, taken from his original request and recorded here.

## What Melvin asked for

- "When click on Expense they get to pick the type > Feed, Health, Others > Others shows default expense form with a cleaner design and the Feed show feed same as Health."
- Feed: recorded in its own section when bought. Medicine & Vet visits: recorded in their own section.
- "Others" categories: Birds, Transportation, Brooding, Litter, Labour, Equipment, Defeathering and gutting, Misc (decision from project 1: keep all eight).
- Vet visits are their own record type (decision from project 1).
- "Ensure only important form details is made required."
- Soft transitions, including modal step switches (the StepFlow shell from project 1).

## Decisions

1. **Adding an expense is a two-step flow.** Every "Add an expense" entry point (phone `+` tab, rail foot button, Today, `/expenses?add=1`) opens `AddExpenseFlow`, a `StepFlow`. Step 1 "What did you pay for?" shows three large tiles: **Feed** (bags of feed, raw ingredients), **Health** (medicine, vaccines, a vet visit), **Others** (birds, transport, brooding, litter, labour, equipment, defeathering and gutting, misc). Step 2 is the form for that pick. Back returns to the tiles. The title is the progress: "Add an expense" → "Feed purchase" / "Ingredients" / "Medicine or vaccine" / "Vet visit" / "Other expense".
2. **Feed and Health keep their own sections and forms.** The Feed step is a Segmented control "Feed bags | Ingredients" over the existing feed purchase and ingredient forms. The Health step is "Medicine or vaccine | Vet visit" over the treatment form and the new vet visit form. The Feed and Health pages open the same flow already on their step (no picker). The old standalone sheets go away; their field groups become reusable `*Fields` components.
3. **Sectioned categories are hidden from the manual form and refused by the server.** Keys `feed`, `drugs` and the new `vet` are "sectioned": `SECTIONED_CATEGORY_KEYS` in `src/constants/expense-categories.ts`. The Others form never lists them. `POST /api/expenses` and the `expense.create` sync type pass `manual: true` to `createExpense`, which answers 422 "Record feed under Feed." or "Record medicine and vet visits under Health." for those keys. Feed purchases, treatments and vet visits keep writing their expense rows through the services (unchanged), so P&L, cash and reports read one expenses table as before.
4. **Category names follow Melvin's list** (migration, by key, only where the name is still the old default so renamed ones are kept): `day_olds` → "Birds (day-olds)", `transport` → "Transportation", `brooding` → "Brooding", `litter` → "Litter", `labour` → "Labour", `processing` → "Defeathering and gutting", `equipment` → "Equipment", `other` → "Misc", `drugs` → "Medicine and vaccines", `feed` stays "Feed". New category `vet` "Vet visits" (not capital-eligible). `reference-data.ts` matches for fresh installs. Settings › Expense categories tags sectioned ones "Recorded under Feed" / "Recorded under Health" and does not let them be retired or renamed into something else... renaming stays allowed; retiring is refused.
5. **Vet visits are a record type.** Table `vet_visits`: common columns, `setId` (nullable) or `overhead` (exactly one), `date`, `vetName` (required), `reason` (why they came, optional), `findings` (what they found or advised, optional), `cost` (optional), `expenseId` (unique, nullable; set when cost > 0, category `vet`, description "Vet visit · {vetName}"). Owners and managers add; owners remove with a reason (soft delete of the visit and its expense, audited). Health page gets a "Vet visits" panel with "Record a vet visit". Activity log: `vet_visits` joins the Health kind, noun "a vet visit".
6. **Only important fields are required.** The rule: a field is required only when the record is meaningless or the money is wrong without it. Everything else is optional, labelled with the "Optional" chip, and the less-used optional fields sit under a "More details" disclosure so the first view of every form is short.

   | Form | Required | Optional (was required before) |
   | --- | --- | --- |
   | Other expense | amount, category, Set or farm overhead, date (defaults today) | what for (blank → saved as the category name), receipt, capital item |
   | Feed purchase | feed, bags, price per bag or total (the other is worked out), Set or farm store, date | supplier, weight per bag (blank → the feed type's), transport cost |
   | Ingredients | ingredient, quantity, unit, cost each or total, Set, date | supplier |
   | Medicine or vaccine | Set, date, what was given | dose, cost, why (was required) |
   | Vet visit | Set or farm, date, vet's name | why they came, what they found, cost |
   | New sale | Set, date, buyer, birds, price per bird or total | paid now (blank → 0), deposit, method (defaults cash), note |
   | Start a Set | day-olds, arrival date | pen, supplier (was required), price per day-old (was required; blank → no day-old expense) |
   | Daily log | deaths (defaults 0) | unchanged |

   Schemas enforce this on both sides. `sets.day_old_supplier` and `sets.day_old_unit_cost` become nullable (migration).
7. **Feed, medicine and vet entries save through the outbox too**, so the picker behaves the same offline for all three kinds. `MUTATION_TYPES` gains `feedPurchase.create`, `ingredientPurchase.create`, `healthRecord.create`, `vetVisit.create`; `applyMutation` dispatches them to the existing services (all idempotent by `clientId`). Sales stay online (balances need the server). `describe-item.ts` names the new kinds in the sync sheet.
8. **Cleaner forms** use what project 1 built: hairline inputs, `FieldLabel` with `*` or "Optional", `MoreDetails` (a Base UI Collapsible; content fades in, no height animation), `ChoiceTiles` for the three big picks (56px+ targets, icon, title, one-line hint, selected = ink fill). No new colours or sizes.

## Out of scope (later projects)

- Moving Feed/Health/Quick Access in the rail and tab bar (project 2).
- Charts and report layouts (project 4).
- The native app (project 5), which will reuse the new sync types.
- Editing a feed purchase, treatment or vet visit after saving (only expenses and sales are editable today; unchanged).

## Checks

- `pnpm lint && pnpm typecheck && pnpm vitest run --project unit` after every task; db tests (`pnpm test`) and e2e when Docker is up (Melvin starts it at the end).
- New db tests: category guard, vet visits (create, cost → expense, duplicate clientId, remove with reason, roles), sync for the four new types, trimmed required fields (blank description, blank supplier, blank reason, blank paid now, Set without supplier or price).
- e2e: the picker on phone (`+` tab → Others → save) and laptop (rail button → Feed → save), a vet visit from Health, a treatment with no reason.
- `pnpm design:audit` stays at 0 errors in `src/components/{kotila,ui,layout,dev}`; the touched screen folders (`expenses`, `feed`, `health`, `sales`, `sets`) end at 0 errors too.
- Docs: `docs/01-product-spec.md` §4.6 (categories, vet visits, required-field rule), `docs/03-data-model.md`, `docs/04-api.md`, `docs/07-offline-sync.md`, `docs/09-screens.md`; change-log entry in `AGENTS.md`; `CACHE_BUSTER` bumped.
