# Auth and roles

## NextAuth setup

- **Version:** latest stable `next-auth` (at handoff: v4.24.x; v5 is beta — do not use unless it has become `latest`). Re-check per AGENTS.md.
- **Provider:** Credentials (email + password). No public sign-up; owners add people. The app makes a starting password (four groups of four, no look-alike characters), emails it with the sign-in link and the how-to video, and sets `users.mustChangePassword`. Owners can **Reset password** the same way. If the email can't be sent, the owner sees the password once.
- **First-password gate:** while `mustChangePassword` is set, the proxy sends every page to `/profile?first=1` and `requireSession` answers 403 `password_change_required`. `POST /api/me/password` (current, new, new again) lifts it; the page then signs in again with the new password, so the new token has no gate.
- **Profile:** `/profile` for every role (opened from your name): details, change password, sign out. Changing your password signs you out everywhere else (see Ending sessions); the browser you changed it on signs in again with the new password, so it stays in. Entries waiting on a signed-out phone stay there and send after the next sign-in.
- **Activity:** sign-ins, failed sign-ins (with the email tried and IP), sign-outs and password changes go to `auth_events`; owners read them with every record change in Settings › Activity.
- **Sessions:** JWT strategy. Put `id`, `name`, `role` in the token and session via the `jwt` and `session` callbacks. Refresh `role` and `active` from the DB at most every 5 minutes inside the `jwt` callback, so a deactivated person is logged out soon after. The token also keeps `signedInAt` (seconds), fixed at sign-in, because NextAuth renews `iat` each time it rewrites the cookie.
- **Passwords:** hash with a maintained library (check latest stable; argon2 via a pure-JS/WASM or native build that works in the container, or bcrypt). Minimum 10 characters.
- **Rate-limit** sign-in attempts, shared by the web and the phone app (in memory, fine for one instance): 5 tries per email + IP and 20 per email from any IP, every 15 minutes. A right password starts the email + IP count again and doesn't count against the email. The IP is the **last** `x-forwarded-for` hop (the address the nearest proxy saw; earlier hops are whatever the caller sent), then `x-real-ip`, then `local` (`src/server/client-ip.ts`) — this only works because exactly one proxy sits in front of the app and appends that hop; Deckhand must do this. The store keeps at most 50,000 keys; past that it drops keys whose window has passed, then the longest-unused keys that are under their limit, but it never drops a key that's locked right now, however many fresh keys pile up around it.
- **A lockout can't be lifted early.** Anyone who knows a person's email can keep them locked out by sending 20 wrong tries from different addresses every 15 minutes. An owner resetting that person's password doesn't clear it — the count lives in memory, not on the user row. The lock lifts on its own 15 minutes after the oldest try still counted, or at once if the app restarts.
- **Unknown emails:** a sign-in for an unknown or deactivated email still runs one Argon2 check against a fixed hash, so the answer time doesn't say which emails have accounts. Every miss gets the same answer.
- **Pages:** custom `/sign-in`, `/profile` and `/invite/[token]` (invite links made before starting passwords still work until they expire) matching `design/screens/Main.dc.html`, `SignInPhone.dc.html`, `SetPassword.dc.html`.
- **Offline sign-in:** keep the session cookie long-lived on the device (30 days, sliding). If the app shell loads offline with a valid cached session, show the "Open offline as <name>" screen (SignInPhone design). Signing in as someone else needs a connection.
- **Middleware:** protect `(app)` routes; redirect unauthenticated users to `/sign-in`; send recorders who hit owner/manager routes to `/today`.

## Phone app tokens

- **Issued by** `POST /api/mobile/sign-in` (email, password, optional phone name). It runs the same sign-in try as the web (`attemptSignIn` in `src/server/services/sign-in-attempt.ts`): the shared limits, the password check and a `sign_in` / `sign_in_failed` row in the activity log. The answer is `{ token, user }`.
- **The token** is a NextAuth JWT made with `encode()` from `next-auth/jwt` and the same `NEXTAUTH_SECRET`, marked `kind: "phone"`. It lasts **30 days** and is not renewed: after that the app signs in again. A bearer token without `kind: "phone"` (a browser cookie) is a 401, and a phone token put in a browser cookie signs nobody in.
- **Using it:** the app sends `Authorization: Bearer <token>` on every call. `getSessionUser()` / `requireSession()` (`src/server/auth.ts`) read it, so every route accepts it with no change. A bad, expired or tampered token is a 401, and the cookie is then ignored. Other `Authorization` headers (such as Basic auth from a proxy) leave the cookie sign-in alone.
- **Checked every time:** on each bearer call the person's row is read again. Role, name and the first-password gate come from the row, not the token. A deactivated or missing person, or a token from before their cut-off (below), gets a 401 at once.
- **To revoke** a phone's access, deactivate the person in Settings › Users and roles, or reset their password. There is no per-phone sign-out on the server yet: signing out on the phone forgets the token there. Changing `NEXTAUTH_SECRET` ends every token and every web session.
- **After a password change on the phone** (`POST /api/me/password` with the bearer token), that phone's own token ends too: the app signs in again with the new password.
- Code: `src/server/mobile-token.ts` (`issueMobileToken`, `readBearer`, `sessionFromBearer`) and `src/server/services/sign-in-attempt.ts` (`signInForPhone`).

## Ending sessions

- **Deactivating** a person, **a password change** and **a reset** (by an owner, or from an older reset link) set `users.tokensValidAfter` to now. Every phone token and browser session issued before it ends, and reactivating the person doesn't bring them back.
- **Phone tokens** end at once: each bearer call compares the token's `iat` with the cut-off.
- **Browser sessions** end at the next 5-minute check in the `jwt` callback, which compares `signedInAt` with the cut-off and empties the token. Sessions from before this check existed have no `signedInAt` and end the first time a cut-off is set.
- Times are compared in whole seconds, so a sign-in in the same second as the change keeps its new session (a token made in that same second just before the change also survives).
- Code: `issuedBeforeCutoff` in `src/server/token-cutoff.ts`.

## Role helpers

`src/lib/auth/roles.ts` (isomorphic):

```ts
export type Role = 'owner' | 'manager' | 'recorder';
export const can = {
  seeMoney: (r: Role) => r !== 'recorder',
  manageOperations: (r: Role) => r === 'owner' || r === 'manager',
  seeCapitalAndLoans: (r: Role) => r === 'owner',
  manageUsers: (r: Role) => r === 'owner',
  logDaily: (_: Role) => true,
};
```

`src/server/auth.ts`: `requireSession()`, `requireRole(session, roles)`. Use them in every route handler. The UI uses `can.*` to hide (not disable) navigation and actions.

## Access matrix

| Area | Owner | Manager | Recorder |
| --- | --- | --- | --- |
| Today | Full with money | Full (no capital/loans) | Sets, logs, what's due — no money |
| Daily log, weights | ✓ | ✓ | ✓ (edit same day; later edits need a manager) |
| Sets list and detail | ✓ | ✓ | Read counts, no money |
| Feed, health, sales, buyers, expenses | ✓ | ✓ | — |
| Cash position, Set P&L | ✓ | ✓ | — |
| Partner capital, loans, settlement | ✓ | — | — |
| Reports | ✓ | ✓ | — |
| Users and roles | ✓ | — | — |
| Feed types, categories, buyers, schedule, breed curve | ✓ | ✓ | — |

Recorders use the phone layout only (tab bar: Today, Log, Weigh, History).
