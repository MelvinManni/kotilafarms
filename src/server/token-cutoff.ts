// Whether a token began before the person's cut-off (set when they are deactivated or their password changes)
export function issuedBeforeCutoff(issuedAt: unknown, cutoff: Date | null | undefined): boolean {
  if (!cutoff) return false;
  const seconds = typeof issuedAt === "number" ? issuedAt : 0;
  // Whole seconds, like a token's iat: a sign-in straight after a password change keeps its new token
  return seconds < Math.floor(cutoff.getTime() / 1000);
}
