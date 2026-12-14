# Native phone app — design spec (revamp project 5 of 5)

Date: 2026-12-13. Melvin: "A separate native app… only handles the used sections, with a much more native mobile friendly design and a floating Quick Actions button." On 2026-12-13 he added: "Create mobile in a separate folder in ../". Decisions below are mine.

## Where it lives
A new git repository at `/Users/melvin/Developer/kotila/farm-record-mobile` (sibling of `farm-record`). Expo (latest stable SDK, `pnpm dlx create-expo-app@latest`), expo-router, TypeScript strict, pnpm. It talks only to the web app's REST API. It keeps its own copies of the small zod/mini schemas and response types it needs (header comment names the source file and date); no cross-repo imports. Commits on `main`, no remote, nothing pushed.

## What the web app adds for it (one task in `farm-record`)
- **Bearer sign-in.** `POST /api/mobile/sign-in` `{ email, password, deviceName }` → same password check and rate limit as the web sign-in → `{ token, user: { id, name, email, role, mustChangePassword } }`. The token is a NextAuth JWT made with `encode()` from `next-auth/jwt` (same secret, 30-day `maxAge`). `requireSession` / `getSessionUser` accept `Authorization: Bearer <token>`: decode, re-read the user row (active, role, mustChangePassword) on every bearer request, then the usual password gate. Cookie sessions are untouched. Documented in `docs/04-api.md` and `docs/05-auth-and-roles.md`.
- Nothing else: `/api/sync`, `/api/today`, the record routes and the receipt upload already exist, and project 3 added the four new sync types.

## What the app does (only the frequently used parts)
- **Sign in** (email, password; "Open offline as <name>" when a token is stored and the phone is offline; `mustChangePassword` → "Change your password on the website first").
- **Today**: per role, from `/api/today`: missed logs, "Log today" per running Set, tasks, Sets at a glance; owners/managers also see the owed line.
- **Daily log**: Set picker → day form (deaths stepper with the live count updating, cause, feed used, water, tags, temperature, note) → saves through the outbox; last 14 days per Set with missed days; works fully offline.
- **Expenses**: list grouped by month with search; **Add** = the same Feed / Health / Others step flow as the web (feed bags, ingredients, medicine, vet visit, other expense), through the outbox; receipt photo (camera or library) uploaded when online.
- **Health**: per running Set the vaccine schedule with "Mark as given"; medicine list; vet visits list; the two forms.
- **Sales** (owners/managers): outstanding balances first, every sale, sale detail with payments, New sale and Record a payment (online only; offline shows "Needs a connection").
- **Quick actions**: a floating ink button on every tab that fans out to Log today · Add an expense · Medicine or vaccine · Vet visit · New sale · Weigh birds (website) (recorders: Log today and Weigh birds (website)). Same list as the web (`QUICK_ACTIONS`), copied; weighing opens the website because weights aren't in the app.
- Tabs: Today · Log · Expenses · Health · Sales (recorders: Today · Log). Settings is one small screen: who is signed in, farm website link, pending entries, sign out (refuses while entries are unsent, like the web).

Not in v1: weights, Sets management, finance, reports, settings edits, editing saved records. Those stay on the website; the app links to it.

## Offline and sync
Same protocol as the web (`docs/07-offline-sync.md`): outbox rows in SQLite (expo-sqlite) with the same fields as `OutboxItem`; `deviceId` made once and kept in SecureStore; `POST /api/sync` in batches of 25; `applied`/`duplicate`/`conflict`/`rejected`/`retry` handled the same way; backoff 30s → 30min; one runner (a module-level lock); triggers: app comes to the foreground, network returns, after every save, every 60s while open. Reads use React Query with an AsyncStorage persister, "Updating" while refetching, old rows kept.

## Design
The monochrome system translated to native: ink `#1f1f1f` on white, greys for structure, green only for the wordmark, status colours only on chips. Plus Jakarta Sans (labels, numbers), IBM Plex Mono (helper text), Instrument Serif (screen titles) via `expo-font`. Tokens in `src/theme/tokens.ts`; `StyleSheet` only (no utility-class library). Pills everywhere; hairline cards; 56px rows and controls; bottom sheets for forms; the step flow slides 16px with a fade (reanimated), 250ms; the FAB fan-out 200ms; respects "reduce motion". Every control has an accessibility label.

## Checks
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (jest-expo: outbox, sync worker with mocked fetch, API client auth header, schema copies, quick actions by role, back/title helpers), `pnpm dlx expo export --platform ios` bundles without error.
- If `xcodebuild -version` works, a simulator smoke run (`expo run:ios` on "iPhone 16 Pro"): sign-in screen renders, a mocked sign-in reaches Today. If it cannot run inside the time box, say so in the report.
- Web side: db tests for `/api/mobile/sign-in` (ok, wrong password, rate limit) and bearer on `/api/today` (ok, deactivated user → 401, recorder shape), `pnpm test`.
- Docs: mobile repo `README.md` (run, point at the API with `EXPO_PUBLIC_API_URL`, build with EAS later), `AGENTS.md` with the rules and a change log; `farm-record` change-log entry for the API addition; `docs/13-deploy.md` note.
