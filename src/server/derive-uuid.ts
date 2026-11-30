// A fixed UUID from a parent id and a key, so a resend derives the same ids (SHA-1, shaped like a version-5 UUID)
import "server-only";
import { createHash } from "node:crypto";

export function deriveUuid(parent: string, key: string): string {
  const h = createHash("sha1").update(`${parent}:${key}`).digest("hex");
  const variant = ((parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16).padStart(2, "0");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variant}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}
