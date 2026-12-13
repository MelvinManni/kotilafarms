# Offline and sync

Signal on the farm is unreliable. The daily log, weight samples and quick expenses must work with no connection. The sync system has one job above all others: **every entry arrives exactly once, and nothing is lost or silently overwritten.**

## Pieces

1. **App shell caching** — a service worker (check the current stable choice for Next.js App Router, e.g. Serwist; do not use unmaintained next-pwa forks). Cache the app shell, fonts, logos and the routes used on the phone: `/today`, `/log/*`, `/weigh/*`.
2. **Read cache** — persisted React Query cache in IndexedDB (see client-data doc).
3. **Outbox** — `src/lib/offline/outbox/*` stores pending mutations in IndexedDB (Dexie or `idb` — check latest stable).
4. **Sync worker** — `src/lib/offline/sync-worker.ts` sends the outbox to `POST /api/sync`.
5. **Sync ledger** — `sync_mutations` table on the server records every mutation it has applied.

## Two ids, two jobs

| Id | Made when | Job |
| --- | --- | --- |
| `clientId` | The form opens (not on save) | Identity of the **record**. Unique on every table. Same record → same `clientId`, forever |
| `mutationId` | The mutation is put in the outbox | Identity of the **request**. Unique in `sync_mutations`. Retrying a request reuses it |

Both are `crypto.randomUUID()`. A double tap, a retry after a lost response, or a second tab all carry the same ids, so the server can tell a repeat from a new entry.

## Duplicate protection, layer by layer

No single layer is trusted alone.

| # | Layer | Stops |
| --- | --- | --- |
| 1 | Save button disabled while saving; `clientId` fixed per open form | Double taps |
| 2 | Outbox key is `mutationId`; an entry that has **never left the phone** is edited in place, not queued twice | Two queue rows for one entry |
| 3 | One sync runner at a time (Web Locks: `navigator.locks.request('kotila-sync')`) | Two tabs sending the same batch |
| 4 | `sync_mutations` ledger, written in the **same transaction** as the record | Replays after a lost response, a crash or a timeout |
| 5 | `UNIQUE(clientId)` on every table | Replays after the ledger row has been pruned |
| 6 | Natural keys: `daily_logs UNIQUE(setId, date)` | Two people logging the same Set and day |
| 7 | Likely-repeat check on expenses and weight samples | Two people entering the same real-world thing |

### Layer 4 — the ledger

`sync_mutations(mutationId pk, deviceId, userId, type, payloadHash, status, entityTable, entityId, result jsonb, receivedAt)`

For each mutation the server, inside one transaction:

1. Looks up `mutationId`. If found with the **same** `payloadHash` → return the stored result as `duplicate`. If found with a **different** hash → `rejected`, code `MUTATION_ID_REUSED` (a client bug; never apply).
2. Otherwise applies the change, then inserts the ledger row.
3. If two requests race, the second insert hits the primary key (Postgres `23505`). Catch it, roll back, re-read the ledger row, return `duplicate`.

`payloadHash` = SHA-256 of the payload as canonical JSON (sorted keys). Ledger rows are kept 180 days; layer 5 covers anything older.

### Layer 6 — one daily log per Set per day

`dailyLog.upsert` finds the live row for `(setId, date)`:

| Found | Action | Result |
| --- | --- | --- |
| Nothing | Insert | `applied` |
| Row with the **same** `clientId`, `version = baseVersion` | Update, `version + 1`, audit (a fix of the person's own entry skips the edit rules, see [Corrections](#corrections)). The row is locked (`FOR UPDATE`) from the read to the write, and the update only matches `version = baseVersion`, so a change saved in between is never overwritten | `applied` |
| Row with the same `clientId`, `version ≠ baseVersion` | Save to `daily_log_conflicts` | `conflict` |
| Row with a **different** `clientId` | Save to `daily_log_conflicts` | `conflict` |

Conflicts are never merged. A manager picks one in a Sheet that shows both versions. `daily_log_conflicts.mutationId` is unique, so a replayed conflict does not make a second conflict row.

### Layer 7 — likely repeats

Some entries can be genuine twins (two bags of the same feed bought the same day), so the server **never drops** them. It saves the entry and sets `possibleDuplicateOf` when a live row matches:

- **Expense:** same `date`, `categoryId`, `amount`, and same Set (or both overhead), different `clientId`.
- **Weight sample:** same `setId`, `date`, and the same weights (sorted), different `clientId`.

The result is `applied` with `possibleDuplicateOf`. A manager sees *Looks like a repeat of Chinedu's ₦12,000 diesel* with **Keep both** or **Remove this one** (soft delete, audited). The same check runs on the phone before saving, against cached data: *This looks already recorded by Chinedu. Save anyway?*

## Outbox (IndexedDB)

```ts
type OutboxItem = {
  mutationId: string;          // primary key
  clientId: string;            // the record this mutation creates or edits
  type: 'dailyLog.upsert' | 'weightSample.create' | 'expense.create'
      | 'feedPurchase.create' | 'ingredientPurchase.create' | 'healthRecord.create' | 'vetVisit.create';
  payload: unknown;            // already valid against the shared zod schema
  baseVersion?: number;        // version the edit was based on (edits only)
  userId: string;              // who entered it
  createdAt: string;           // device time, ISO
  status: 'pending' | 'sending' | 'sent' | 'conflict' | 'rejected';
  attempts: number;
  nextAttemptAt: string;
  sendingSince?: string;
  handedOff?: boolean;         // has left the phone at least once (set by the claim, never cleared)
  follows?: string;            // a daily-log change made before this earlier one was confirmed: takes its baseVersion from it
  amends?: string;             // set when claimed: the person's earlier change this one fixes (sent to the server)
  serverId?: string;
  serverVersion?: number;      // version the server gave this change
  error?: { code: string; message: string };
};
```

Entries saved before `handedOff` existed count as handed off when they are past `pending` or have `attempts > 0` (`src/lib/offline/handed-off.ts`).

Rules:

- **One write path.** These seven types always go through the outbox, online or not. Online, the worker sends at once. There is no second "online" code path to drift out of step.
- **Validate before queueing** with the same zod schema the server uses, so rejections are rare.
- **One transaction for every read-then-write.** `enqueue` reads the record's entries and writes the change in one IndexedDB readwrite transaction. The worker takes a batch with `claimBatch`, which picks the due entries **and** marks them `sending` (and `handedOff`) in one readwrite transaction, then posts exactly the copies it claimed. IndexedDB runs the two one after the other, so an edit lands either before the claim (and is in the post) or after it (and becomes a new change). Nothing is ever marked `sent` with a payload the server didn't get.
- **Edit in place only what never left the phone.** If the entry is `pending` and not `handedOff`, change its payload (same `mutationId`; the server has never seen it). It keeps the `baseVersion` it had unless the form gives one. Once handed off, the server may already hold that `mutationId` (a timeout or a 5xx after it saved, a send reset after a crash), and the same id with a new payload would be refused as `MUTATION_ID_REUSED`. So a change to a handed-off entry is never written into it:
  - **Same payload again:** nothing new; the earlier entry is returned.
  - **Daily log, earlier change not confirmed yet** (`pending` after a send, or `sending`): a new mutation (new `mutationId`, same `clientId`) that `follows` the earlier one. It waits until the earlier one is `sent`, then is claimed with `baseVersion` = the version the server gave the earlier one and `amends` = the earlier one's `mutationId`, so the server applies it as a fix of the person's own entry (see [Corrections](#corrections)), or records a conflict if someone else changed the log meanwhile. Once claimed, the copy is frozen: a resend goes exactly as it went, `baseVersion` and `amends` included.
  - **Daily log, earlier change already confirmed** (`sent`): the phone knew it had arrived, so this is an ordinary edit, never a fix. It takes the form's `baseVersion` (from the server's copy), or else the version the server gave the earlier change (`serverVersion`), and has no `follows` and no `amends`. With neither version it is turned down on the phone at once (`ALREADY_SENT`).
    - **The earlier change was turned down** (`rejected`): it saved nothing. The later change stays behind it until the person removes it (the sync sheet says *Waiting: the earlier change was turned down*). `removeItem` then, in the same transaction, points the later change at whatever the turned-down one followed, or at nothing, so it goes as a plain entry. The claim also looks past a turned-down change.
    - **The earlier change clashed** (`conflict`, sheet: *Waiting: the earlier change clashed*), or it was sent but left no version: with no version the server would quietly keep the first copy, so a later change with no `baseVersion` of its own is turned down on the phone (`ALREADY_SENT`).
  - **Creates** (expense, weights, feed, ingredients, medicine, vet visit): the server keeps the first copy of a `clientId` and answers `duplicate` to any later one, so the change could never apply. The new entry is saved straight away as `rejected`, code `ALREADY_SENT`: *This entry is already on its way, so this change can't be added. Once it has arrived, open it and change it there.* The first copy still goes. The form shows the message; nothing is lost quietly.
  - **Same entry again** is judged on its values (`same-payload.ts` ignores `baseVersion`, `amends` and `follows`), unless the new copy is built on a newer server version than the earlier change: that newer copy holds someone else's change, so it is sent.
- **Order per record.** A mutation is not sent until earlier mutations for the same `clientId` are `sent`.
- **Keep the queue safe.** Call `navigator.storage.persist()` after sign-in. If IndexedDB is not available, say so plainly: *This browser can't keep entries offline.*
- **Keep sent items 7 days** so lists can show what came from this phone, then prune. A sent item that a change not yet sent `follows` or `amends` is kept until that change has gone (it takes its version from it).

## Sync worker

- **Runs** on `online`, when the app comes to the front, right after a save, every 60 s while online with work waiting, and on the service worker `sync` event where the browser supports Background Sync.
- **One runner** across tabs via Web Locks (`ifAvailable: true`; if the lock is taken, skip).
- **Stuck items:** any `sending` item older than 2 minutes goes back to `pending`, keeping `handedOff`. This runs on **every trigger**, before the check for work (`workWaiting`), and again when the worker starts, so an entry left `sending` by a closed tab goes even when nothing else is waiting. Safe, because the ledger makes resends harmless and a handed-off payload never changes.
- **Batches** of up to 25, oldest first. The server handles each mutation in its own transaction, in order, so one bad entry does not block the rest.
- **Outcomes:**

| Server says | Outbox does | Person sees |
| --- | --- | --- |
| `applied` / `duplicate` | `sent`, store `serverId`, refresh queries | Tag disappears |
| `conflict` | `conflict` | *1 entry needs a look* |
| `rejected` (validation, permission) | `rejected` with the message | The entry with the reason and **Fix** or **Remove** (remove asks first) |
| Network error, timeout (no answer within 60 s, `AbortSignal.timeout`), 5xx | stays `pending` and handed off; `attempts + 1`; `nextAttemptAt` = now + min(30 s × 2^attempts, 30 min) ± 20 % | *Offline · 3 waiting* |
| `200` with no result for an entry, or a reply that isn't JSON (a Wi-Fi sign-in page) | that entry backs off like a network error; never left `sending` | *Offline · 3 waiting* |
| 401 | pause the worker | *Sign in again to send 3 entries* (queue kept) |

- An item is **never deleted automatically** unless it is `sent` and older than 7 days.

## Corrections

A recorder logs at 7pm, the send fails, and they fix the deaths. Next morning both arrive. Judged as an ordinary edit, the fix would be refused: recorders may only change their own log on the same day, and managers must say why they change a count after the day. But the person was only fixing their own entry before it reached the farm records.

So a `dailyLog.upsert` that carries `amends` (the `mutationId` of the earlier change) is applied as a **correction** only when every one of these holds:

- **A real write.** The `sync_mutations` row for `amends` exists, is a `dailyLog.upsert`, and the outcome stored in its `result` is `status: "applied"`: that entry created this log or changed it. The ledger's own `status` column is not enough, because a resend answered `duplicate` is kept there as `applied` although it saved nothing. Anyone can resend a log's `clientId` (every Set's log list shows it), so a `duplicate` never counts.
- **This log.** Its `entityId` is the log, so the log's `clientId` is the fix's `clientId`.
- **Same person.** Its `userId` is the person sending the fix.
- **Same phone or browser.** Its `deviceId` is the `deviceId` of the request carrying the fix.
- **Recent.** It arrived (`receivedAt`) within the last 7 days (`CORRECTION_WINDOW_DAYS`, as long as a phone keeps a sent entry).
- **Their own, new log.** The log was started by the same person (`createdBy`) within the last 7 days, so a chain of fixes can't keep the window open and a manager's edit of someone else's log can't vouch for a later edit with no reason.
- **Nobody changed the log since.** The version it gave (`result.version`) is still the log's version, and, as for every edit, `baseVersion` equals the log's version. The log row stays locked from these checks to the write.

A correction skips who-may-edit and the late-reason rule. Its audit rows carry the reason *Corrected before it reached the farm records (entry 1a2b3c4d)*, naming the first 8 characters of the `amends` entry, with the person's own reason after it if they gave one. If any check fails, the usual rules apply: a recorder can't change someone else's log or a past day, a manager must say why after the day, and someone else's change in between makes a conflict.

Code: `src/server/services/daily-logs/own-correction.ts`, used by `upsert.ts`; `editDailyLog(..., { correctionOf })`. The phone's side: `src/lib/offline/outbox-enqueue.ts` (`follows` only while the earlier change is unconfirmed) and `outbox-claim.ts` (`amends`).

## People and devices

- `deviceId` is made once per browser and kept in IndexedDB. The server keeps `devices(id, userId, lastSeenAt, pendingCount, pendingSummary)`; every sync call (even an empty one) updates it. `/api/today` uses it to say *Friday's Set 4 log is on Chinedu's phone, waiting for signal*. This only covers entries the phone reported while it still had signal.
- The server acts as the **session user**. Outbox items carry `userId`; the worker only sends items for the signed-in user, and the server rejects a mismatch (`WRONG_USER`).
- **Switching person on a phone** needs the outbox to be empty: *Send Chinedu's 3 entries before signing in as someone else.* Signing out with items waiting asks first.

## Time

- The farm day is chosen in the form (default: today in `Africa/Lagos`), never worked out from when the entry syncs.
- `enteredOfflineAt` is device time, kept for the record only. The server stamps `receivedAt` itself.

## `POST /api/sync`

Request: `{ deviceId, pending: { count, summary }, mutations: [{ mutationId, clientId, type, payload, userId, enteredOfflineAt?, amends? }] }` (`baseVersion` travels inside `payload`; `amends` is part of the ledger's `payloadHash` when present)
Response: `{ results: [{ mutationId, status: 'applied' | 'duplicate' | 'conflict' | 'rejected' | 'retry', id?, version?, conflictId?, possibleDuplicateOf?, error? }] }` (`retry`: the server hit a problem it may not hit next time; the phone backs off and sends it again)

- Max 25 mutations per call (`413` above that).
- Always `200` with per-mutation results; `401`/`403` only for the whole call.

## Other writes

Online-only creates (sales, payments, …) still send a `clientId` made when the form opens, so a double submit or a retry returns the existing row. Sales stay online because balances need the server. Money-sensitive writes (capital, loans, reconciliations) are never queued; those screens show "Needs a connection".

## UI states (design: `SyncStatus` component)

| State | Text | Where |
| --- | --- | --- |
| synced | All synced · 2 min ago | rail foot (desktop); hidden or pill on phone |
| offline | Offline · 3 waiting | phone top bar, always |
| syncing | Sending 3 entries… | same |
| conflict | 1 entry needs a look | same + notice on the record; manager resolves in a Sheet showing both versions |
| rejected | 1 entry couldn't be saved | same + the entry shows why and how to fix it |

- Save confirmation never waits for the network: "Saved on this phone · will send when signal returns".
- Items still queued show an "On this phone" tag in lists.
- Missed days: `/api/sets/:id/missing-days` → "Set 5 has no log for Friday" with a **Fill in Friday** action.

## As built (P1.8)

- Service worker: Serwist (`@serwist/turbopack`), `src/app/sw.ts`, served at `/serwist/sw.js`; pages are cached as they are opened, `/~offline` when a page isn't on the phone yet. Off in development. It never reloads the page when signal returns (that would lose a half-typed log).
- Screens read the signed-in person from the page (`useCurrentUser`), not a session fetch, so they open offline.
- Results also include `"retry"`: the server hit a problem it may not hit next time; the phone backs off and tries again.
- The sync sheet (tap the sync status) lists what is on the phone, entries turned down (with why, and Remove), clashes, and **Send now**, which ignores the backoff. An entry held behind a turned-down or clashing entry for the same record says so under its name.
- Saving with no signal confirms in place ("Saved on this phone") instead of loading another page. If the send right after a save throws, the save still answers "on this phone"; the entry is already in the outbox.
- Managers settle clashes from the sync sheet: both versions side by side, keep one; the choice is audited.
- The React Query cache is kept in IndexedDB for 7 days and refreshed as soon as the app opens; signing out clears it and the cached pages.
- Weight samples (P2.1) use the same path: `weightSample.create`, payload carries `setId`; the phone warns before saving the same weights twice on one day, and the server flags a match with `possibleDuplicateOf`.
- Every form in Add an expense saves through the outbox (revamp project 3), so Feed, Health and Others behave the same with no signal. Four types joined `expense.create`:

  | Type | Server service | What it writes |
  | --- | --- | --- |
  | `feedPurchase.create` | feed purchases | the purchase, its Feed expense, and a Transportation expense when transport was entered |
  | `ingredientPurchase.create` | ingredient purchases | the purchase and its Feed expense |
  | `healthRecord.create` | treatments | the treatment, and a Medicine and vaccines expense when it has a cost |
  | `vetVisit.create` | vet visits | the visit, and a Vet visits expense when it has a cost |

  Each service is once per `clientId`, so a resend returns the same rows. `expense.create` refuses the three sectioned categories (Feed, Medicine and vaccines, Vet visits) the same way `POST /api/expenses` does. The sync sheet names them "Feed purchase · Fri 25 Sep", "Ingredients · Fri 25 Sep", "Medicine · Glucose" and "Vet visit · Fri 25 Sep" (`src/lib/offline/describe-item.ts`), and the Feed and Health pages list their own unsent entries ("On this phone"). The Expenses page lists unsent entries of all five money-out kinds (`expense.create` and the four above) in the same shared list (`src/components/offline/on-this-phone.tsx`), named the same way.
- Code: `src/lib/offline/*` (outbox, worker, submit), `src/server/services/sync/*`, `src/app/api/sync`, `src/app/api/conflicts`, `src/components/offline/*`.

## Tests that must exist

Unit (Vitest, server service against a test database, and the outbox with `fake-indexeddb`):

1. Same mutation sent twice → one row, second result `duplicate` with the same id.
2. Response lost (server applied, client retries) → one row.
3. Two concurrent requests with one `mutationId` → one row, one `applied`, one `duplicate`.
4. Same `mutationId`, different payload → `rejected` `MUTATION_ID_REUSED`, nothing written.
5. Two devices log the same Set and day → one row + one conflict; replaying the conflict makes no second conflict.
6. Stale `baseVersion` → conflict, row unchanged.
7. Editing a pending create changes the one outbox item; no second item.
8. `sending` item older than 2 minutes is resent; still one row.
9. Rejected item stays in the outbox until the person removes it.
10. Matching expense from another device → saved with `possibleDuplicateOf`.
11. An edit saved between the claim and the post is either in the post or a new change; what is marked `sent` is always what was posted (`outbox-claim.test.ts`, `sync-worker.test.ts`).
12. An entry stuck in `sending` on its own is freed by the next trigger (`outbox.test.ts`).
13. A change to a handed-off entry: a daily log becomes a new mutation with the right `baseVersion`; a create is turned down with `ALREADY_SENT` and the first copy still goes (`outbox-enqueue.test.ts`); the server's side of both (`sync.db.test.ts`).
14. A change behind a turned-down log goes as a plain entry once that one is removed, or on from the change before it; never `ALREADY_SENT` (`outbox-enqueue.test.ts`).
15. Corrections: a recorder's and a manager's next-morning fix applies with the correction reason naming the entry; a manager's change in between makes a conflict, also when it lands between the checks and the write; `amends` naming someone else's entry, a resend that only got `duplicate` (a recorder can't use it to change a manager's log), an entry from another device, one older than 7 days, a log started more than 7 days ago, or a log the fixer didn't start follows the usual rules (`sync.db.test.ts`). An edit whose version changed between its check and its write is refused, not saved over the other change (`sync.db.test.ts`). A change made after the phone knew the earlier one arrived goes as an ordinary edit with no `amends` (`outbox-enqueue.test.ts`).
16. A sent entry that a waiting change follows is not pruned (`outbox.test.ts`); a send with no answer in 60 s backs off and keeps the entry handed off (`sync-worker.test.ts`).

Playwright (P3.5): log offline, reload, go online → one row; kill the network mid-sync → one row.
