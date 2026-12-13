# Auth and roles

## NextAuth setup

- **Version:** latest stable `next-auth` (at handoff: v4.24.x; v5 is beta — do not use unless it has become `latest`). Re-check per AGENTS.md.
- **Provider:** Credentials (email + password). No public sign-up; owners add people. The app makes a starting password (four groups of four, no look-alike characters), emails it with the sign-in link and the how-to video, and sets `users.mustChangePassword`. Owners can **Reset password** the same way. If the email can't be sent, the owner sees the password once.
- **First-password gate:** while `mustChangePassword` is set, the proxy sends every page to `/profile?first=1` and `requireSession` answers 403 `password_change_required`. `POST /api/me/password` (current, new, new again) lifts it; the page then signs in again with the new password, so the new token has no gate.
- **Profile:** `/profile` for every role (opened from your name): details, change password, sign out. Changing your password does not sign out other devices (phones must keep unsent entries).
- **Activity:** sign-ins, failed sign-ins (with the email tried and IP), sign-outs and password changes go to `auth_events`; owners read them with every record change in Settings › Activity.
- **Sessions:** JWT strategy. Put `id`, `name`, `role` in the token and session via the `jwt` and `session` callbacks. Refresh `role` and `active` from the DB at most every 5 minutes inside the `jwt` callback, so a deactivated person is logged out soon after.
- **Passwords:** hash with a maintained library (check latest stable; argon2 via a pure-JS/WASM or native build that works in the container, or bcrypt). Minimum 10 characters.
- **Rate-limit** sign-in attempts per email + IP (in-memory is fine for one instance; note it in the change log).
- **Pages:** custom `/sign-in`, `/profile` and `/invite/[token]` (invite links made before starting passwords still work until they expire) matching `design/screens/Main.dc.html`, `SignInPhone.dc.html`, `SetPassword.dc.html`.
- **Offline sign-in:** keep the session cookie long-lived on the device (30 days, sliding). If the app shell loads offline with a valid cached session, show the "Open offline as <name>" screen (SignInPhone design). Signing in as someone else needs a connection.
- **Middleware:** protect `(app)` routes; redirect unauthenticated users to `/sign-in`; send recorders who hit owner/manager routes to `/today`.

## Phone app tokens

- **Issued by** `POST /api/mobile/sign-in` (email, password, optional phone name). It runs the same checks as the web sign-in: the shared limit per email + IP, the password check and a `sign_in` / `sign_in_failed` row in the activity log. The answer is `{ token, user }`.
- **The token** is a NextAuth JWT made with `encode()` from `next-auth/jwt` and the same `NEXTAUTH_SECRET`. It lasts **30 days** and is not renewed: after that the app signs in again.
- **Using it:** the app sends `Authorization: Bearer <token>` on every call. `getSessionUser()` / `requireSession()` (`src/server/auth.ts`) read it, so every route accepts it with no change. A bad, expired or tampered token is a 401, and the cookie is then ignored. Other `Authorization` headers (such as Basic auth from a proxy) leave the cookie sign-in alone.
- **Checked every time:** on each bearer call the person's row is read again. Role, name and the first-password gate come from the row, not the token. A deactivated or missing person gets a 401 at once.
- **To revoke** a phone's access, deactivate the person in Settings › Users and roles. Changing or resetting the password does **not** end a token (web sessions work the same way). There is no per-phone sign-out on the server yet: signing out on the phone forgets the token there. Changing `NEXTAUTH_SECRET` ends every token and every web session.
- Code: `src/server/mobile-token.ts` (`issueMobileToken`, `readBearer`, `sessionFromBearer`, `signInForPhone`).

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
