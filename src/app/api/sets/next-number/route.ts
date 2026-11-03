// GET /api/sets/next-number — the number the next new Set gets; PATCH — change it
import { OWNER_MANAGER } from "@/lib/auth/roles";
import { setNumberSchema } from "@/schemas/set";
import { requireRole, requireSession } from "@/server/auth";
import { getDb } from "@/server/db";
import { route } from "@/server/http";
import { getNextSetNumber, setNextSetNumber } from "@/server/services/sets/next-number";

export const GET = route(async () => {
  requireRole(await requireSession(), OWNER_MANAGER);
  return Response.json(await getNextSetNumber(getDb()));
});

export const PATCH = route(async (req) => {
  const user = requireRole(await requireSession(), OWNER_MANAGER);
  const input = setNumberSchema.parse(await req.json());
  return Response.json(await setNextSetNumber(getDb(), input, user));
});
