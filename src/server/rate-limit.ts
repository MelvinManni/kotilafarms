// Sign-in and password attempt limits, kept in memory (fine for one app instance)
import "server-only";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
// Guesses spread over many addresses still stop here
const MAX_PER_EMAIL = 20;
// Past this many keys we make room, but never by dropping a key that's mid-lockout (each key holds at most 20 numbers)
const MAX_KEYS = 50_000;
const attempts = new Map<string, number[]>();

function recent(key: string, now: number): number[] {
  return (attempts.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
}

// The most tries this key is ever allowed, read from its prefix (the three keys rate-limit.ts hands out)
function limitFor(key: string): number {
  return key.startsWith("sign-in-email|") ? MAX_PER_EMAIL : MAX_ATTEMPTS;
}

// A key with nothing left in the window is always "under its limit" too, so this one check covers both:
// keys whose window has passed go first, simply because being empty puts them straight under any limit;
// only once every one of those is gone does this start trimming the longest-unused keys that are merely
// under their limit. A key at its limit right now is a live lockout and is never touched by either case,
// nor is the key just written (if every other key is locked, the store grows past the cap instead).
function makeRoom(now: number, keep: string) {
  for (const [key] of attempts) {
    if (attempts.size <= MAX_KEYS) break;
    if (key !== keep && recent(key, now).length < limitFor(key)) attempts.delete(key);
  }
}

// Re-insert so the key becomes the newest, then make room past the cap
function save(key: string, times: number[], now: number) {
  attempts.delete(key);
  attempts.set(key, times);
  makeRoom(now, key);
}

// Record an attempt; false when this key has had too many recently (a refused try isn't recorded)
export function allowAttempt(key: string, now = Date.now(), max = MAX_ATTEMPTS): boolean {
  const times = recent(key, now);
  if (times.length >= max) return false;
  save(key, [...times, now], now);
  return true;
}

export function clearAttempts(key: string) {
  attempts.delete(key);
}

function signInKeys(email: string, ip: string) {
  const address = email.trim().toLowerCase();
  return { pair: `sign-in|${address}|${ip}`, perEmail: `sign-in-email|${address}` };
}

// A sign-in try: 5 per email + IP and 20 per email from anywhere, every 15 minutes
export function allowSignIn(email: string, ip: string, now = Date.now()): boolean {
  const { pair, perEmail } = signInKeys(email, ip);
  if (recent(pair, now).length >= MAX_ATTEMPTS || recent(perEmail, now).length >= MAX_PER_EMAIL) return false;
  allowAttempt(pair, now);
  allowAttempt(perEmail, now, MAX_PER_EMAIL);
  return true;
}

// After the right password: the email + IP count starts again, and this try stops counting against the email
export function clearSignIn(email: string, ip: string) {
  const { pair, perEmail } = signInKeys(email, ip);
  attempts.delete(pair);
  attempts.get(perEmail)?.pop();
}
