# Data model (Drizzle, PostgreSQL)

Money: integer naira (`bigint` mode `number`). Weights: integer grams. Feed quantities: numeric(10,2) bags or kg. All tables get the **common columns**:

```ts
id uuid pk default gen_random_uuid()
clientId uuid unique not null        // generated on the device when the form opens; record identity for sync
version int not null default 1        // + 1 on every update; offline edits send baseVersion (see offline doc)
createdBy uuid -> users.id not null
createdAt timestamptz default now()
updatedAt timestamptz default now()
deletedAt timestamptz null           // soft delete (owner only); audit keeps the tombstone
```

Put these in a helper (`src/db/schema/_common.ts`) and spread into each table.

## Tables

```text
users            id, name, email (unique, lowercased), passwordHash, role enum(owner|manager|recorder),
                 active bool, mustChangePassword bool (app-made password), lastActiveAt,
                 tokensValidAfter timestamptz null (sessions issued before it are refused), invitedBy
invites          id, email, role, tokenHash, expiresAt, acceptedAt, createdBy

stock_types      id, key ('broiler'), name                      -- only broiler seeded in v1
breed_curves     id, name, points jsonb [{day, grams}]           -- editable in Settings
sets             id, number (unique, sequential), name?, stockTypeId, pen?, status enum(brooding|growing|selling|closed),
                 startDate date, intake int, dayOldSupplier?, dayOldUnitCost int?, breedCurveId, closedOn date?
                 -- supplier and price are optional (0006); no price → no day-old expense

daily_logs       id, setId, date, deaths int, deathCause enum?(unknown|disease|heat|culled|predator|crush),
                 feedTypeId?, feedQty numeric, feedUnit enum(bags|kg), waterLevel enum?(low|normal|high), waterLitres int?,
                 tempC numeric?, tags text[] (coughing|green_stool|lethargy|panting|wet_litter|poor_appetite), note text?,
                 enteredOfflineAt timestamptz?, UNIQUE(setId, date) WHERE deletedAt IS NULL
daily_log_conflicts id, setId, date, incoming jsonb, existingId, mutationId uuid unique, raisedBy, resolvedBy?, resolvedAt?,
                 resolution enum?

weight_samples   id, setId, date, ageDays int, weightsGrams int[], possibleDuplicateOf uuid?   -- avg, cv, uniformity computed
feed_types       id, kind enum(starter|grower|finisher), brand, kgPerBag numeric default 25, active
feed_purchases   id, date, feedTypeId, bags numeric, kgPerBag numeric, pricePerBag int, total int,
                 transportCost int default 0, supplier?, setId? , overhead bool   -- CHECK bags*pricePerBag ≈ total (±1); supplier optional (0007)
ingredient_purchases id, date, setId, ingredient, quantity numeric, unit, unitCost int, total int

vaccine_schedule_defaults id, item, doseNo, dueAgeDays, method
set_vaccines     id, setId, item, doseNo, dueAgeDays, givenOn date?, givenBy?, note?
health_records   id, setId, date, item, dose text?, cost int?, reason text?, setVaccineId?   -- reason optional (0007)
vet_visits       id, setId uuid?, overhead bool, date, vetName, reason text?, findings text?, cost int?, expenseId uuid? (unique),
                 CHECK ((setId IS NOT NULL) <> overhead), CHECK (cost IS NULL OR cost >= 0)   -- cost > 0 → a Vet visits expense (0006)

buyers           id, name, phone?, note?
sales            id, setId, date, buyerId, birds int, pricePerBird int, total int, paidAtSale int, deposit int default 0,
                 method enum(cash|transfer|pos), note?          -- balance = total − deposit − paidAtSale − Σ payments
sale_payments    id, saleId, date, amount int, method
other_sales      id, setId, date, kind enum(manure), amount int

expense_categories id, key, name, isCapitalEligible bool       -- the 11 categories from the spec (see below)
expenses         id, date, categoryId, description, amount int, setId uuid?, overhead bool, paidByUserId?,
                 receiptKey?, capitalItem bool default false, spreadOverSets int?, possibleDuplicateOf uuid?, splitGroupId uuid?,
                 CHECK ((setId IS NOT NULL) <> overhead)   -- receiptKey = S3 object key, never a public URL

shareholders     id, name, shares int, removedAt timestamptz?     -- 633,858 / …; removed: money stays, shares stop counting
capital_entries  id, shareholderId, date, amount int (+ contributed, − withdrawn), note
loans            id, lenderShareholderId, amount int, advancedOn date, repaidOn date?, rate numeric default 0.16,
                 whtRate numeric default 0.10
settings         key text pk, value jsonb                         -- borrowingCapPct (0.5), farm timezone, bulk rate

cash_reconciliations id, date, countedCash int, bankBalance int, expected int, difference int, note, by

devices          id uuid (made on the device), userId, userAgent, lastSeenAt, pendingCount int, pendingSummary jsonb
sync_mutations   mutationId uuid pk, deviceId, userId, type, payloadHash text, status enum(applied|conflict|rejected),
                 entityTable text?, entityId uuid?, result jsonb, receivedAt timestamptz  -- sync ledger, kept 180 days

audit_events     id, table, rowId, action enum(create|update|delete|resolve), field?, oldValue jsonb?, newValue jsonb?,
                 reason text?, userId, deviceId?, at timestamptz, enteredOfflineAt?
auth_events      id, kind text(sign_in|sign_in_failed|sign_out|password_changed), userId? (null for an unknown email),
                 email, ip?, at timestamptz                        -- for the activity log
reminder_runs    id, kind text, day date, claimedAt, sentAt?, sets jsonb, recipients jsonb   -- unique (kind, day): one 6pm email a day
                 -- missed loan repayments use kind "loan_missed:<loanId>:<repayment no>", day = its due day: one email per missed repayment
farm_loans       id, lender text, amount int, receivedOn date, annualRate numeric(6,4), frequency text (weekly|monthly|quarterly),
                 installment int, installments int, firstDueOn date, note   -- loans the farm took from outside the register
farm_loan_payments id, loanId, date, amount int, note   -- each repayment made; they settle the schedule oldest first
```

## Expense categories

`key` is fixed; `name` can be renamed in Settings. Migration `0006` renamed the defaults (only where the old default name was still there) and added `vet`.

| key | name | capital item allowed |
| --- | --- | --- |
| `feed` | Feed | no |
| `day_olds` | Birds (day-olds) | no |
| `drugs` | Medicine and vaccines | no |
| `vet` | Vet visits | no |
| `transport` | Transportation | no |
| `brooding` | Brooding | no |
| `litter` | Litter | no |
| `labour` | Labour | no |
| `processing` | Defeathering and gutting | no |
| `equipment` | Equipment | yes |
| `other` | Misc | no |

`feed`, `drugs` and `vet` are **sectioned** (`SECTIONED_CATEGORY_KEYS` in `src/constants/expense-categories.ts`): only feed purchases, treatments and vet visits write them. The plain expense form never lists them. `POST /api/expenses` (and the `expense.create` sync type) refuses them with 422, and so does a `PATCH` that moves an expense into one of them.

## Decisions made while building (P0.6)

- **A bill shared by several Sets is one row per Set.** `POST /api/expenses` with `setIds` splits the amount evenly in whole naira (the lowest-numbered Sets carry any naira left over), one row per Set with the same `splitGroupId` (the clientId the form sent) and a per-row `clientId` derived from it, so a resend returns the same rows. P&L, cash and reports keep reading plain rows. Changing a row's Set takes it out of the group.
- **Every naira out is an `expenses` row.** Feed purchases, ingredient purchases, health records and vet visits with a cost each point at their expense (`expenseId`, unique), and a feed purchase's transport is a second expense (`transportExpenseId`). Set-or-overhead lives on the expense. P&L and cash read only `expenses`, so nothing is counted twice.
- **Amounts agree, allowing for a worked-out value.** `sales`: `|total − birds × price| × 2 ≤ max(birds, 2)` (price rounded to the naira from the total). `feed_purchases`: `|total − bags × price| ≤ max(1, bags ÷ 2, price × 0.005)`. A flat ±1 would refuse real entries (465 birds for ₦3,563,550 → ₦7,664 each).
- `daily_log_conflicts`, `devices`, `sync_mutations`, `audit_events`, `settings`, `users`, `invites` do not use the common columns.
- Every unique constraint has an explicit snake_case name (`<table>_client_id_unique` …), so errors name it plainly.
- Columns are camelCase in code and snake_case in Postgres (`casing: "snake_case"`).

## Rules enforced in the database

- `expenses`: exactly one of `setId` / `overhead` (CHECK). This is the core rule of the product.
- `vet_visits`: exactly one of `setId` / `overhead` (CHECK); `cost` is null or 0 and up.
- `sales`: `total = birds × pricePerBird` (CHECK, tolerance ±1 for rounding if price was derived).
- `feed_purchases`: bags, pricePerBag, total all NOT NULL.
- `daily_logs`: one live row per Set per day (partial unique index).
- Sequential `sets.number` (use a sequence).
- `clientId` unique on every table; `sync_mutations.mutationId` primary key; `daily_log_conflicts.mutationId` unique. These are the duplicate backstops (see `docs/07-offline-sync.md`).
- `devices`, `sync_mutations` do not use the common columns.

## Audit

`server/audit.ts` exposes `recordChange(tx, { table, rowId, before, after, reason, user, deviceId })` which diffs `before`/`after` and writes one `audit_events` row per changed field. Changing `deaths`, any amount, or `birds` on a record older than its own day **requires** `reason` (service throws 422 without it).

## Indexes

`daily_logs(setId, date)`, `sales(setId)`, `sales(buyerId)`, `expenses(date)`, `expenses(setId)`, `audit_events(table, rowId)`, `feed_purchases(feedTypeId, date)`.
