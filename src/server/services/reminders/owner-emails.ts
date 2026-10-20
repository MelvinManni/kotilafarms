// Email addresses of active owners, who get the farm's reminder emails
import "server-only";
import { and, eq } from "drizzle-orm";
import type { Executor } from "@/db";
import { users } from "@/db/schema";

export async function ownerEmails(db: Executor): Promise<string[]> {
  const owners = await db.select({ email: users.email }).from(users).where(and(eq(users.role, "owner"), eq(users.active, true)));
  return owners.map((o) => o.email);
}
