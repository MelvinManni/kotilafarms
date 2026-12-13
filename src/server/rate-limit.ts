// Sign-in and password attempt limits, kept in memory (fine for one app instance)
import "server-only";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
// Guesses spread over many addresses still stop here
const MAX_PER_EMAIL = 20;
// Past this many keys the least recently used go first, so the map can't grow without end
const MAX_KEYS = 10_000;
const attempts = new Map<string, number[]>();

function recent(key: string, now: number): number[] {
  return (attempts.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
}

// Re-insert so the key becomes the newest, then drop the oldest keys past the cap
function save(key: string, times: number[]) {
  attempts.delete(key);
  attempts.set(key, times);
  for (const oldest of attempts.keys()) {
    if (attempts.size <= MAX_KEYS) break;
    attempts.delete(oldest);
  }
}

// Record an attempt; false when this key has had too many recently (a refused try isn't recorded)
export function allowAttempt(key: string, now = Date.now(), max = MAX_ATTEMPTS): boolean {
  const times = recent(key, now);
  if (times.length >= max) return false;
  save(key, [...times, now]);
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
