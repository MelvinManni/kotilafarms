// PATCH /api/sets/:id/number — change a Set's number
import { OWNER_MANAGER } from "@/lib/auth/roles";
import { setNumberSchema } from "@/schemas/set";
import { requireRole, requireSession } from "@/server/auth";
import { getDb } from "@/server/db";
import { farmToday } from "@/server/farm-today";
import { route } from "@/server/http";
import { getSet } from "@/server/services/sets/detail";
import { renumberSet } from "@/server/services/sets/renumber";

export const PATCH = route<RouteContext<"/api/sets/[id]/number">>(async (req, ctx) => {
  const user = requireRole(await requireSession(), OWNER_MANAGER);
  const { id } = await ctx.params;
  const input = setNumberSchema.parse(await req.json());
  await renumberSet(getDb(), id, input, user);
  return Response.json(await getSet(getDb(), id, user.role, farmToday()));
});
