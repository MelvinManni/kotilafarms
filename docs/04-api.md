# API (Next.js Route Handlers under `/api`)

All JSON. All require a session except `auth/*`, `invites/accept` and `mobile/sign-in`. A session is the web's cookie or, for the phone app, `Authorization: Bearer <token>` from `POST /api/mobile/sign-in` (see `docs/05-auth-and-roles.md` › Phone app tokens). Roles: **O** owner, **M** manager, **R** recorder. Recorder responses never include money fields (strip in the service, not the client).

| Method & path | Roles | Purpose |
| --- | --- | --- |
| `GET/POST /api/auth/[...nextauth]` | — | NextAuth |
| `POST /api/invites` | O | Invite by email + role (older flow; the app now adds people directly) |
| `POST /api/invites/accept` | public (token) | Set name + password |
| `POST /api/mobile/sign-in` | public | Phone app sign-in: `{ email, password, deviceName? }` → `{ token, user: { id, name, email, role, mustChangePassword } }`. Same password check, limits (5 tries per email + IP and 20 per email, every 15 minutes, shared with the web) and activity log as the web sign-in. 401 "Email or password is wrong." for any miss, 422 for a bad body (password over 200 characters, phone name over 80), 503 `db_unavailable`, 429 "Too many tries. Wait 15 minutes, then try again." |
| `GET /api/users`, `PATCH /api/users/:id` | O | List, change role, deactivate |
| `POST /api/users` | O | Add a person: the app makes a starting password and emails it; returns it only if the email didn't go |
| `POST /api/users/:id/password` | O | Reset someone's password the same way (not your own) |
| `POST /api/me/password` | anyone signed in | Change your own password (current, new, new again); allowed while the first-password gate is on |
| `GET /api/activity?person=&kind=&from=&to=&before=` | O | Record changes and sign-ins, newest first, 50 a page; `before` is the `nextBefore` of the last page |
| `GET /api/today` | O M R | Dashboard payload (role-shaped): active Sets summary, tasks, owed (O M), cash (O M) |
| `GET /api/sets`, `POST /api/sets` | O M (R read) | List (with headline metrics) / start a Set (creates vaccine schedule from defaults) |
| `GET/PATCH /api/sets/:id` | O M (R read) | Detail with metrics; status changes |
| `PATCH /api/sets/:id/number` | O M | Change the Set number: whole, 1 or more, not used by another Set (409); audited |
| `GET`, `PATCH /api/sets/next-number` | O M | The number the next new Set gets, and the lowest allowed (one above the highest in use, removed Sets included). PATCH moves it: whole, not onto or below a number in use (409); audited |
| `GET /api/sets/:id/logs`, `POST /api/sets/:id/logs` | O M R | Daily logs; POST upserts by (setId, date); returns 409 + conflict id if another device already logged that day |
| `PATCH /api/logs/:id` | O M (R same day, own) | Edit with `reason` when after the day |
| `GET /api/sets/:id/missing-days` | O M R | Days with no log since start |
| `GET/POST /api/sets/:id/weights` | O M R | Weight samples (server computes stats) |
| `GET/POST /api/feed/purchases` | O M | Feed purchases |
| `GET/POST /api/feed/ingredients` | O M | Raw ingredient purchases |
| `GET /api/feed/stock` | O M | Stock per feed type + run-out estimate |
| `GET /api/feed/prices?feedTypeId=` | O M | Price-per-bag history |
| `GET/POST /api/feed/types`, `PATCH /api/feed/types/:id` | GET all; O M to add, change or retire | Feed types (`?all=1` includes retired) |
| `GET/PATCH /api/sets/:id/vaccines` | O M | Schedule; mark given |
| `GET/POST /api/health` | O M | Medicine and supplement records; only Set, date and item are required (dose, cost and reason are optional). A cost becomes a Medicine and vaccines expense |
| `GET/POST /api/health/vet-visits` | O M | Vet visits to one Set or the whole farm (`?setId=` filters); a cost becomes a Vet visits expense on the same Set or overhead. Once per clientId |
| `DELETE /api/health/vet-visits/:id` | O | Remove a vet visit and its expense; needs `{ reason }`; audited |
| `GET/POST /api/buyers`, `GET /api/buyers/:id` | O M | Buyers; buyer page with analytics |
| `GET/POST /api/sales`, `GET/PATCH /api/sales/:id` | O M | Sales (any two of birds/price/total → third). PATCH checks the Set, its live birds and the buyer again; changes after the day need a reason |
| `POST /api/sales/:id/payments` | O M | Record a payment |
| `GET /api/sales/outstanding` | O M | Balances owed |
| `POST /api/other-sales` | O M | Manure |
| `GET/POST /api/expenses`, `PATCH /api/expenses/:id` | O M | Filters: `setId`, `overhead`, `categoryId`, `from`, `to`. POST with `setIds` (two or more) shares one bill evenly, one row per Set. POST (and PATCH moving the category) refuses Feed, Medicine and vaccines, and Vet visits with 422: those are recorded under Feed or Health |
| `POST /api/uploads/receipt` | O M | Receipt photo. Server checks role, type and size, puts it in the private S3 bucket, returns the object key |
| `GET /api/uploads/receipt/:key` | O M | Redirects to a short-lived signed S3 URL for the photo |
| `GET /api/finance/cash` , `POST /api/finance/reconciliations` | O (M read cash) | Cash position |
| `GET /api/finance/pnl?setIds=` | O M | P&L for one or more Sets |
| `GET/POST /api/finance/capital` | O | Shareholders, entries |
| `GET/POST /api/finance/loans`, `PATCH /api/finance/loans/:id` | O | Loans with gross / WHT / net interest |
| `GET/POST /api/finance/farm-loans`, `DELETE /api/finance/farm-loans/:id` | O | Loans the farm took: terms, repayment schedule with each repayment's status, payments. Delete needs `{ reason }` |
| `POST /api/finance/farm-loans/:id/payments`, `DELETE /api/finance/farm-loan-payments/:id` | O | Record a repayment (never more than is left; once per clientId); remove one with `{ reason }` |
| `GET /api/reports/overview` | O M R | Reports Overview: a summary sentence, every Set at a glance (running first), deaths by week of age for up to three running Sets, money in and out for the last six months (sale totals and manure in; every expense out, capital items at their full amount), growth of the running Set furthest under its standard, and price per bag for the feed bought most. Recorders get no money: `moneyByMonth` and `feedPrice` are null and Set rows have no spend, revenue, profit or margin. Each row's `trend` has deaths this week and last week and `logsThisWeek` / `logsLastWeek` (days with a log), so a week-on-week change is shown only when both weeks have one; `growth.dayOfAge` is that Set's age today |
| `GET /api/reports/set?setIds=` , `GET /api/reports/set/pdf?setIds=` | O M | Set report data / PDF. Adds `deathsByWeek` (one Set only), `spendByMonth` (at most the last 12 months) and `spendCapped` (true when the period ran longer, so the chart says "The last 12 months") |
| `GET /api/reports/weekly?week=` | O M | Weekly review per active Set |
| `GET /api/reports/compare?setIds=` | O M | Comparison (≥2 ids); each row has `mortalityByDay` for the cumulative mortality chart |
| `GET /api/audit?table=&rowId=` | O M | Edit history |
| `POST /api/sync` | O M R | Up to 25 queued mutations; per-item result `applied` / `duplicate` / `conflict` / `rejected` / `retry`; also the device heartbeat (see offline doc). A `dailyLog.upsert` may carry `amends` (the `mutationId` of the person's own earlier change): when that change saved the log and nobody changed it since, the edit is a correction and skips who-may-edit and the late-reason rule (offline doc › Corrections) |
| `GET /api/settings/*` , `PATCH` | O (M for feed types, categories, buyers, schedule, curve) | Settings |

## Conventions

- Request and response types come from `z.infer` of the shared schemas in `src/schemas`.
- Every create accepts a client-generated `clientId`; repeating a request with the same `clientId` returns the existing row (idempotent).
- List endpoints: `?cursor=&limit=` pagination, default 50.
- Dates as `YYYY-MM-DD` strings for farm days; ISO timestamps for events.
- **Sectioned categories.** Feed, Medicine and vaccines and Vet visits (keys `feed`, `drugs`, `vet`) are written only by feed purchases, treatments and vet visits. `POST /api/expenses`, the `expense.create` sync type and a `PATCH` that moves an expense into one of them answer 422 with "Record feed under Feed." or "Record medicine and vet visits under Health.". Moving a saved feed expense out to another category is still allowed (a follow-up for Melvin).
- **Optional fields** can be left out or sent blank. On feed purchases, treatments, vet visits and Sets, blank text is saved as null. A blank expense description is saved as the category name. A Set started with no day-old price gets no day-old expense. A sale with no paid-now amount counts as 0 paid.
- `POST /api/sync` applies the same services, so the rules above hold offline too (see `docs/07-offline-sync.md` for the types).
